import { CheckModifier, PTUModifier, StatisticModifier } from "../../actor/modifiers.js";
import { PTUPartySheet } from "../../apps/party/sheet.js";
import { extractModifiers, extractRollSubstitutions } from "../../rules/helpers.js";
import { PTUCheck } from "../../system/check/check.js";
import { PTUItemItem } from "./document.js";
import { localize } from "../../i18n.js";
import { esquiveValue, precisionBonus, secondaryStages } from "../../stats/secondary.js";
import { mdsTerm } from "../../combat-math/formula.js";
import { CAPTURE_BASE_DC, captureHpDifficulty } from "../../system/capture.js";
import { ballBonusLines, ballBonuses, conditionText } from "../../system/ball-bonus.js";
import { activeWeatherKeys } from "../../environment/global-effects.js";
import { slugName } from "../sheet/ball-tab.js";

/** PTR's AC 4 for a throw, on the d100 (5t - 5, like the moves' AC since schema 0.116). */
const POKEBALL_THROW_AC = 15;

class PokeballItem extends PTUItemItem {
    get rollable() {
        return true;
    }

    get range() {
        if (!this.actor) return -1;
        return this.actor.system.capabilities["Throwing Range"];
    }

    get ac() {
        // TODO: Allow AC manipulation
        return POKEBALL_THROW_AC;
    }

    /**
     * Epopee: the difficulty of a throw, as for a move: its AC + the target's Évasion (ÉVA)
     * and the dice of its MdS, rolled now at the target's level (system/check/attack.js).
     * A Vulnerable target does not dodge; a flanked one is easier to hit.
     * @param {object} context the throw's check context (PTUActor#getCheckContext)
     * @returns {Promise<{slug: string, value: number}>}
     */
    async throwDifficulty(context) {
        const target = context.target?.actor ?? null;
        const options = context.options ?? new Set();
        let value = this.ac;

        if (target && !options.has("target:condition:vulnerable")) {
            value += esquiveValue(target);

            const evasion = mdsTerm(target.system?.level?.current ?? 1, secondaryStages(target, "esquive"));
            if (evasion.sign !== 0) value += (await new Roll(evasion.dice).evaluate()).total * evasion.sign;
        }
        if (target?.synthetics) {
            // Same stacking as the other modifiers: one of a slug counts (StatisticModifier).
            value += new StatisticModifier("evasion", extractModifiers(target.synthetics, ["evasion"], { test: options }), options).totalModifier;
        }
        // -2 on the d20 of PTR, in d100 points.
        if (options.has("target:flanked")) value -= 10;

        return { slug: "PTU.Epopee.Esquive", value };
    }

    get modifier() {
        return this.system.modifier ?? 0;
    }

    /**
     * Epopee: what the Balls' rules test on the target and the table (predicates).
     * @param {PTUActor} target
     * @returns {string[]}
     */
    captureRollOptions(target) {
        const options = [];
        for (const condition of target.conditions?.contents ?? []) options.push(`target:condition:${condition.slug}`);

        const isUnderdog = (target.species?.system?.capabilities?.other ?? []).some(c => c.slug === "underdog")
            || target.items.some(i => i.type === "capability" && ["underdog", "aspirant"].includes(i.slug));
        if (isUnderdog) options.push("target:capability:underdog");

        // Same species already in the party (not the box) of a player character.
        const species = target.species?.slug;
        const inParty = !!species && game.actors.some(a => {
            if (a.type !== "pokemon" || a.uuid === target.uuid || a.species?.slug !== species) return false;
            const trainer = a.partyTrainer;
            return !!trainer && (trainer === this.actor || trainer.hasPlayerOwner);
        });
        if (inParty) options.push("capture:species-in-party");

        return options;
    }

    /**
     * Epopee: what the Ball's bonuses look at (system/ball-bonus.js).
     * @param {Token} token the target's token
     * @param {PTUActor} target
     * @param {Set<string>} options the capture's roll options
     */
    captureFacts(token, target, options) {
        const tokenId = token?.document?.id ?? token?.id;
        const combat = game.combat?.started && game.combat.combatants.some(c => c.tokenId === tokenId)
            ? game.combat
            : null;
        // "On the field": the combatants in combat, else the tokens of the scene.
        const field = combat
            ? combat.combatants.map(c => c.actor)
            : (canvas.tokens?.placeables ?? []).map(t => t.actor);
        const allyLevels = field
            .filter(a => a?.type === "pokemon" && a !== target && a.alliance === this.actor.alliance)
            .map(a => Number(a.system.level?.current) || 0);

        const capabilities = target.system.capabilities ?? {};
        const aptitudes = [
            ...(target.species?.system?.capabilities?.other ?? []).map(c => c.slug),
            ...target.items.filter(i => i.type === "capability").map(i => i.slug)
        ];

        return {
            types: target.types ?? [],
            conditions: (target.conditions?.contents ?? []).map(c => c.slug),
            capabilities: aptitudes.filter(Boolean),
            speciesInParty: options.has("capture:species-in-party"),
            round: combat?.round ?? 0,
            weightClass: Number(capabilities["Weight Class"] ?? target.species?.system?.size?.weightClass) || 0,
            targetLevel: Number(target.system.level?.current) || 0,
            allyLevel: Math.max(0, ...allyLevels),
            movement: Math.max(0, ...["Overland", "Swim", "Sky", "Burrow", "Levitate"].map(k => Number(capabilities[k]) || 0)),
            weather: activeWeatherKeys(),
            options
        };
    }

    /** @override */
    prepareDerivedData() {
        this.action = this._createAction();
    }

    _createAction() {
        if (!this.actor) return null;

        const attackRollOptions = this.getRollOptions("item");
        const modifiers = [];

        const selectors = [
            `${this.id}-attack-roll`,
            "attack-roll",
            "pokeball-throw",
            "all"
        ]

        const rollOptions = [...this.getRollOptions(selectors), ...attackRollOptions];

        const modifier = new StatisticModifier(this.slug, modifiers);
        const action = foundry.utils.mergeObject(modifier, {
            label: this.name,
            img: this.img,
            domains: selectors,
            item: this,
            type: "pokeball",
            options: this.system.options?.value ?? [],
        });

        action.breakdown = action.modifiers
            .filter(m => m.enabled)
            .map(m => `${m.label}: ${m.signedValue}`)
            .join(", ");

        action.roll = async (params = {}) => {
            params.options ??= [];

            const target = params.target ?? game.user.targets.first();
            if (!target?.actor) return ui.notifications.warn("PTU.Action.CaptureNoTarget", { localize: true })
            if (target.actor.type === "character") return ui.notifications.warn("PTU.Action.CaptureWrongTarget", { localize: true })

            const context = await this.actor.getCheckContext({
                item: this,
                domains: selectors,
                statistic: action,
                target: { token: target },
                options: new Set([...rollOptions, ...params.options, ...action.options]),
                viewOnly: params.getFormula ?? false,
                category: "Status"
            });

            if (game.settings.get("pe", "automation.failAttackIfOutOfRange") && typeof context.target?.distance === "number") {
                if (context.target.distance > this.range) {
                    ui.notifications.warn("PTU.Action.AttackOutOfRange", { localize: true });
                    return null;
                }
            }

            // Epopee: the throw is an accuracy roll like a move's - 1d100 + the thrower's
            // Précision (PRE) and the dice of its MdS, against the AC + the target's Évasion
            // (ÉVA) (throwDifficulty). It read PTR's acBonus against PTR's Speed Evasion.
            const modifiers = [];
            if (this.actor.system.modifiers.acBonus.total != 0) {
                modifiers.push(new PTUModifier({
                    slug: "accuracy-bonus",
                    label: localize("PTU.Epopee.Modifiers.AccuracyBonus"),
                    modifier: this.actor.system.modifiers.acBonus.total
                }));
            }

            const precision = precisionBonus(this.actor);
            if (precision !== 0) {
                modifiers.push(new PTUModifier({
                    slug: "precision",
                    label: game.i18n.localize("PTU.Epopee.Precision"),
                    modifier: precision
                }));
            }

            modifiers.push(
                ...extractModifiers(this.actor.synthetics, selectors, { injectables: this, test: context.options })
            )

            const rollContext = {
                type: "capture-throw",
                actor: context.self.actor,
                token: context.self.token,
                targets: [{ ...context.target, dc: params.dc ?? await this.throwDifficulty(context), options: context.options ?? [] }],
                item: context.self.item,
                domains: selectors,
                options: context.options,
                extraDice: mdsTerm(this.actor.system?.level?.current ?? 1, secondaryStages(this.actor, "precision")).formula,
            }
            if (params.getFormula) rollContext.skipDialog = true;

            for (const rule of this.actor.rules.filter(r => !r.ignored)) {
                rule.beforeRoll?.(selectors, rollContext);
            }

            rollContext.substitutions = extractRollSubstitutions(this.actor.synthetics.rollSubstitutions, selectors, rollContext.options);


            const roll = await PTUCheck.roll(
                new CheckModifier(
                    game.i18n.localize("PTU.Action.CaptureRoll"),
                    action,
                    modifiers,
                    rollContext.options
                ),
                rollContext,
                params.event,
                params.callback
            )?.[0];

            for (const rule of this.actor.rules.filter(r => !r.ignored))
                await rule.afterRoll?.(selectors, rollContext.options, roll);

            return roll;
        }
        action.capture = async (params = {}) => {
            const selectors = [
                `${this.id}-capture-roll`,
                "capture-roll",
                "capture-check",
                "all"
            ]
            params.options ??= [];

            const target = params.target ?? game.user.targets.first();
            if (!target?.actor) return ui.notifications.warn("PTU.Action.CaptureNoTarget", { localize: true })
            if (target.actor.type === "character") return ui.notifications.warn("PTU.Action.CaptureWrongTarget", { localize: true })

            const context = await this.actor.getCheckContext({
                item: this,
                domains: selectors,
                statistic: action,
                target: { token: target },
                options: new Set([...rollOptions, ...params.options, ...action.options]),
                viewOnly: params.getFormula ?? false,
            });

            for (const option of this.captureRollOptions(target.actor)) context.options.add(option);

            // Epopee: the difficulty of the capture: a positive modifier makes it harder
            // (system/capture.js).
            const DCModifiers = [];
            {
                DCModifiers.push(new PTUModifier({
                    slug: "base",
                    label: localize("PTU.Epopee.Modifiers.Base"),
                    modifier: CAPTURE_BASE_DC
                }));

                // Level mods
                DCModifiers.push(new PTUModifier({
                    slug: "level-modifier",
                    label: localize("PTU.Epopee.Modifiers.Level"),
                    modifier: (target.actor.system?.level?.current ?? 0) * 2
                }));

                // HP mods
                const health = target.actor.system?.health;
                DCModifiers.push(new PTUModifier({
                    slug: "hp-modifier",
                    label: localize("PTU.Epopee.Modifiers.Hp"),
                    modifier: health ? captureHpDifficulty(health.value, health.totalPercent) : 0
                }));

                // Evo stage mods
                // If 2 remaining subtract 10
                // If 1 remaining subtract 5
                // If 0 remaining add 0
                const species = target.actor.species;
                const evolutions = species?.system?.evolutions ?? [];
                // Some forms are not in their own list at all, and get no evolution modifier.
                const currentEvolution = evolutions.find(e => e.slug === species?.slug);
                if (currentEvolution && evolutions.length > 1) {
                    const remaining = new Set(evolutions.filter(e => e.level > currentEvolution.level).map(x => x.level)).size;
                    const stage = (() => {
                        const stage = new Set(evolutions.map(x => x.level)).size - remaining;
                        switch (stage) {
                            case 1: return "1st Stage";
                            case 2: return "2nd Stage";
                            case 3: return "3rd Stage";
                            default: return `${stage}th Stage`
                        }
                    })();
                    if (remaining > 0) {
                        DCModifiers.push(new PTUModifier({
                            slug: "evolution-stage-modifier",
                            label: stage,
                            modifier: remaining * -5
                        }));
                    }
                }

                // Rarity mods
                // If shiny add 10
                if (target.actor.system?.shiny) {
                    DCModifiers.push(new PTUModifier({
                        slug: "shiny-modifier",
                        label: localize("PTU.Epopee.Modifiers.Shiny"),
                        modifier: 10
                    }));
                }

                // If legendary add 30
                // TODO: Add legendary property on pokemon actors
                if (target.actor.legendary) {
                    DCModifiers.push(new PTUModifier({
                        slug: "legendary-modifier",
                        label: localize("PTU.Epopee.Modifiers.Legendary"),
                        modifier: 30
                    }));
                }

                // Status mods
                // For each persistent condition subtract 15
                // For each other condition subtract 8
                const conditions = target.actor.conditions;
                for (const condition of conditions?.contents) {
                    if (condition.persistent) {
                        DCModifiers.push(new PTUModifier({
                            slug: condition.slug,
                            label: localize("PTU.Epopee.Modifiers.PersistentCondition", { name: condition.name }),
                            modifier: -15
                        }));
                    }
                    else {
                        DCModifiers.push(new PTUModifier({
                            slug: condition.slug,
                            label: localize("PTU.Epopee.Modifiers.Condition", { name: condition.name }),
                            modifier: -8
                        }));
                    }
                }

                // Epopee drops Injuries; PTR made a capture easier for each of them.

                // Stage mods
                // For each combat stage in a stat below 0 subtract 2
                // For each combat stage in a stat above 0 add 2
                for (const stat of Object.values(target.actor.system.stats)) {
                    const stage = Number(stat.stage?.total) || 0;
                    if (stage !== 0) {
                        DCModifiers.push(new PTUModifier({
                            slug: stat.slug,
                            label: localize("PTU.Epopee.Modifiers.Stage", { stat: stat.label }),
                            modifier: stage * 2
                        }));
                    }
                }
            }

            // Only "capture-dc" on the target: its "all" and "capture-roll" modifiers are
            // bonuses to its own rolls, not to the difficulty of catching it.
            DCModifiers.push(
                ...extractModifiers(target.actor.synthetics, ["capture-dc"], { injectables: this, test: context.options })
            )

            const DCCheck = new CheckModifier(
                game.i18n.localize("PTU.Action.CaptureDC"),
                action,
                DCModifiers,
                context.options
            );

            const rollModifiers = [];
            {
                // Level mods
                rollModifiers.push(new PTUModifier({
                    slug: "level-modifier",
                    label: localize("PTU.Epopee.Modifiers.Level"),
                    modifier: (["data-revamp", "short-track"].includes(game.settings.get("pe", "variant.trainerAdvancement")) ? 2 : ["long-track"].includes(game.settings.get("pe", "variant.trainerAdvancement")) ? 0.5 : 1) * this.actor.system.level.current
                }));

                // Item mods
                rollModifiers.push(new PTUModifier({
                    slug: "ball-modifier",
                    label: localize("PTU.Epopee.Modifiers.Pokeball"),
                    modifier: this.modifier
                }));

                // The Ball's own bonuses. Same slug as the base modifier: a written bonus
                // replaces it, never adds to it.
                const facts = this.captureFacts(target, target.actor, context.options);
                for (const line of ballBonusLines(ballBonuses(this.system, this.slug), facts)) {
                    // A line to tick by hand must say what it asks.
                    const text = line.bonus.text?.trim()
                        || (line.manual && line.bonus.type !== "manual" ? conditionText(line.bonus, slugName) : "");
                    rollModifiers.push(new PTUModifier({
                        slug: "ball-modifier",
                        label: text ? `${this.name} — ${text}` : this.name,
                        modifier: line.value,
                        manual: line.manual,
                        predicate: line.manual ? ["manual"] : []
                    }));
                }
            }

            rollModifiers.push(
                ...extractModifiers(this.actor.synthetics, selectors, { injectables: this, test: context.options })
            )

            const rollContext = {
                type: "capture-calculation",
                actor: context.self.actor,
                token: context.self.token,
                targets: [{ ...context.target, dc: { slug: 'capture-dc', value: DCCheck.totalModifier }, options: context.options ?? [] }],
                item: context.self.item,
                domains: selectors,
                options: context.options,
                captureModifier: DCCheck
            }
            if (params.getFormula) rollContext.skipDialog = true;

            for (const rule of this.actor.rules.filter(r => !r.ignored)) {
                rule.beforeRoll?.(selectors, rollContext);
            }

            rollContext.substitutions = extractRollSubstitutions(this.actor.synthetics.rollSubstitutions, selectors, rollContext.options);

            const roll = await PTUCheck.roll(
                new CheckModifier(
                    game.i18n.localize("PTU.Action.CaptureRoll"),
                    action,
                    rollModifiers,
                    rollContext.options
                ),
                rollContext,
                params.event,
                params.callback
            )?.[0];

            for (const rule of this.actor.rules.filter(r => !r.ignored))
                await rule.afterRoll?.(selectors, rollContext.options, roll);

            return roll;
        }

        return action;
    }


    async roll(event) {
        //TODO: Request GM throw roll

        // Step 1: Roll to-hit
        return this.action.roll({ event, callback: (...args) => this.requestGmRoll(event, args) });
    }

    async requestGmRoll(event, args) {
        //TODO

        // A throw that misses never reaches the capture check.
        const outcome = args[1]?.[0]?.outcome;
        if (outcome === "miss" || outcome === "crit-miss") {
            return ui.notifications.info("PTU.Action.CaptureThrowMissed", { localize: true });
        }

        return this.rollCapture(event, args);
    }

    async rollCapture(event, args) {
        const target = (await fromUuid(args[1]?.[0]?.token ?? ""))?.object;
        return this.action.capture({ event, target, /*callback: (...args) => this.applyCapture(args)*/ });
    }

    /**
     * Epopee: what the Ball does to the Pokémon it catches (`system.ball.capture`), and the
     * sheet background it gives it (`system.ball.theme`).
     * @param {PTUActor} pokemon
     * @returns {object} update data for the caught Pokémon
     */
    captureUpdates(pokemon) {
        const { capture = {}, theme = "" } = this.system.ball ?? {};
        const updates = {};

        if (theme) updates["flags.pe.ballTheme"] = { ball: this.name, theme };
        else updates["flags.pe.-=ballTheme"] = null;

        let { checked = 0, unlocked = 10 } = pokemon.system.loyalty ?? {};
        if (capture.moment) {
            updates["system.narrative.momentsOfBrilliance"] = [...(pokemon.system.narrative?.momentsOfBrilliance ?? []), this.name];
            unlocked = Math.min(20, unlocked + 1);
            updates["system.loyalty.unlocked"] = unlocked;
        }
        const loyalty = Number(capture.loyalty) || 0;
        if (loyalty) updates["system.loyalty.checked"] = Math.clamp(checked + loyalty, 0, unlocked);

        if (capture.heal) updates["system.health.value"] = pokemon.system.health.max;

        return updates;
    }

    async applyCapture(args) {
        const trainers = game.users.contents.map(c => c.character).filter(c => c?.type === "character");
        // If the trainer is not in the list, add them to the front
        if (!trainers.includes(this.actor)) trainers.unshift(this.actor);
        // If the current trainer is in the list, add them to the front
        else trainers.unshift(trainers.splice(trainers.indexOf(this.actor), 1)[0]);

        const dialog = new Dialog({
            title: game.i18n.localize("PTU.Dialog.CaptureSuccess.Title"),
                            content: await foundry.applications.handlebars.renderTemplate("systems/pe/static/templates/apps/capture-success.hbs", {
                trainers,
                locationOptions: CONFIG.PTU.data.capture.locationOptions,
                location: game.settings.get("pe", "captureDefaultPartyState") || "party"
            }),
            buttons: {
                submit: {
                    icon: '<i class="fas fa-check"></i>',
                    label: game.i18n.localize("PTU.Dialog.CaptureSuccess.Submit"),
                    callback: async ($html, event) => {
                        const formData = $html.find("select").map((_, select) => ({ name: select.name, value: select.value })).get().reduce((obj, { name, value }) => {
                            obj[name] = value;
                            return obj;
                        }, {});

                        const trainer = game.actors.get(formData.trainer);
                        if (!trainer) return ui.notifications.error("PTU.Dialog.CaptureSuccess.TrainerNotFound", { localize: true });

                        const user = game.users.find(u => u.character?.id === trainer.id);
                        if (!user) return ui.notifications.error("PTU.Dialog.CaptureSuccess.UserNotFound", { localize: true });

                        const party = new PTUPartySheet({ actor: trainer });

                        const location = formData.location;
                        if (!["party", "box", "available"].includes(location)) return ui.notifications.error("PTU.Dialog.CaptureSuccess.LocationNotFound", { localize: true });

                        const pokemon = await fromUuid(args.targets[0].actor);
                        if (!pokemon) return ui.notifications.error("PTU.Dialog.CaptureSuccess.PokemonNotFound", { localize: true });

                        const pokemonUpdateData = {
                            "_id": pokemon.id,
                            "ownership": {
                                default: game.settings.get("pe", "transferOwnershipDefaultValue") || CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE,
                                [user.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
                            },
                            "system.pokeball": this.name,
                            ...this.captureUpdates(pokemon)
                        }
                        if (location !== "available") {
                            pokemonUpdateData["flags.pe.party"] = {
                                trainer: trainer.id,
                                boxed: location === "box",
                            }
                            pokemonUpdateData["folder"] = party.folders?.[location]?.id ?? trainer.folder.id;
                        }
                        else {
                            pokemonUpdateData["folder"] = party.folders?.root?.id ?? trainer.folder.id;
                        }

                        const trainerUpdateData = {
                            "_id": trainer.id,
                            "system.dex": {
                                "seen": trainer.system.dex.seen.filter(s => s !== pokemon.species.dexSlug),
                                "owned": [...trainer.system.dex.owned.filter(s => s !== pokemon.species.dexSlug), pokemon.species.dexSlug]
                            }
                        }

                        await Actor.updateDocuments([pokemonUpdateData, trainerUpdateData]);
                        await ChatMessage.create({
                            content: `<span class="statements">${await foundry.applications.ux.TextEditor.implementation.enrichHTML(game.i18n.format("PTU.Dialog.CaptureSuccess.ChatMessage", { pokemon: pokemon.link, trainer: trainer.link, location: (party.folders?.[location === "available" ? "root" : location]?.link ?? location) }), { async: true })}</span>`,
                            speaker: ChatMessage.getSpeaker({ actor: trainer }),
                        })
                    }
                },
                cancel: {
                    icon: '<i class="fas fa-times"></i>',
                    label: game.i18n.localize("PTU.Dialog.CaptureSuccess.Cancel"),
                }
            },
            render: html => {
                const trainerSelect = $(html).find("select[name='trainer']");
                trainerSelect.on("change", (event) => {
                    const styleValue = event.target.options[event.target.selectedIndex].dataset.style;
                    event.target.style.setProperty('--trainer-img', styleValue);
                });
                trainerSelect.trigger("change");
            },
            default: "submit",
        });
        dialog.render(true);
    }
}

export { PokeballItem }