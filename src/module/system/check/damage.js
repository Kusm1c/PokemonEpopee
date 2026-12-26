import { sluggify } from "../../../util/misc.js";
import { combatStages, stageDiceModifier, statForFormula } from "../../combat-math/actor.js";
import { attackTerm, isModerate, stabValue } from "../../combat-math/formula.js";
import { PTUModifier, StatisticModifier } from "../../actor/modifiers.js";
import { PTUMove } from "../../item/index.js";
import { DamageRoll } from "../damage/roll.js";
import { PTUDiceCheck, eventToRollParams } from "./check.js";
import { CheckDialog } from "./dialogs/dialog.js";
import { localize } from "../../i18n.js";
import { rollDamageBase } from "../../moves/damage-base.js";

/** "ATQ — Fragment de 25 (Modéré)" or "ATQ 25 (Puissant)". */
function attackStatLabel(stat, value, moderate) {
    return localize(moderate ? "PTU.Epopee.Modifiers.AttackFragment" : "PTU.Epopee.Modifiers.AttackFull",
        { stat: localize(`PTU.Epopee.StatShort.${stat}`), value });
}

/**
 * Splice a dice term into a formula. Terms may already carry their own sign (a negative
 * MdS yields "-2d6"), so "+" is only prepended when they don't - "3d8+-2d6" is not a
 * valid roll formula.
 */
function appendDiceTerm(formula, term) {
    const trimmed = String(term ?? "").trim();
    if (!trimmed) return formula;
    return formula + (trimmed.startsWith("+") || trimmed.startsWith("-") ? trimmed : `+${trimmed}`);
}

class PTUDamageCheck extends PTUDiceCheck {

    /**
     * @param {object} params
     * @param {{actors: Set<string>, outcomes: object, rollResult: number}[]} [params.hits]
     *        the hits of a multi-strike move: one damage roll and card each
     * @param {{index: number, max: number}} [params.hit] a single hit of such a move,
     *        rolled from its own attack card
     */
    constructor({ source, targets, selectors, event, outcomes, accuracyRollResult, hits, hit }) {
        super({ source, targets, selectors, event });

        this.outcomes = outcomes;
        this.accuracyRollResult = accuracyRollResult;
        this.hits = hits ?? null;
        this.hit = hit ?? null;
    }

    get isSelfAttack() {
        return this._isSelfAttack ??= this.selectors.includes("self-damage");
    }
    get isRangedAttack() {
        return this._isRangedAttack ??= this.selectors.includes("ranged-damage");
    }

    /**
     * @type {PTUMove}
     */
    get item() {
        return this._source.item;
    }

    get rollCls() {
        return DamageRoll;
    }

    /* -------------------------------------------- */
    /* Preperation                                  */
    /* -------------------------------------------- */

    /** @override */
    async prepareContexts(attackStatistic = null) {
        if (this.isSelfAttack) {
            this._contexts = new Collection();
            this.targetOptions = new Set(this.options);

            // Off the scene there is no token to read a context from; the roll still happens.
            if (!this.token) return;

            const context = await this.actor.getContext({
                selfToken: this.token,
                targetToken: this.token,
                selfItem: this.item,
                domains: this.selectors,
                statistic: attackStatistic
            });
            this._contexts.set(context.actor.uuid, context);
            this.targetOptions = new Set([...this.targetOptions, ...context.targetOptions]);
        }
        else await super.prepareContexts(attackStatistic);
    }

    /**
     * @override
     * @returns {PTUDamageCheck}
     */
    prepareModifiers() {
        const damageBaseModifiers = [
            new PTUModifier({
                slug: "damage-base",
                label: localize("PTU.Epopee.Modifiers.DamageBase"),
                modifier: this.computedBase?.value ?? this.item.damageBase.preStab,
            })
        ]
        // Stock PTR's STAB bumped the *damage base* when the move's type matched the
        // actor's. Epopee replaces that bump with a flat STAB stat (5 + level/5) added to
        // Puissance - see the epopee-stab modifier below. Keeping both would double-count,
        // so the damage-base bump is intentionally not applied.

        const modifiers = []
        const diceModifiers = []

        // --- Epopee damage formula, Step 1: PUISSANCE = [Jet] + STAB + Attaques + MdS offensifs
        // See CHECKLIST.md 11.1 and src/module/combat-math/formula.js
        const epopeeLevel = this.actor.system.level?.current ?? 1;
        const epopeeModerate = isModerate(this.item.system.keywords ?? [], this.item.isDamaging);
        // MdS of damage (Climats, Champs: "Capacités Feu +2 MdS de dégâts"): FlatModifier on
        // `damage-stages`, `<type>-damage-stages`..., added to the user's own MdS.
        const extraStages = extractModifiers(this.actor.synthetics, [
            "damage-stages",
            `${this.item.id}-damage-stages`,
            `${this.item.slug}-damage-stages`,
            `${sluggify(this.item.system.category)}-damage-stages`,
            `${sluggify(this.item.system.type)}-damage-stages`
        ], { injectables: { move: this.item, item: this.item, actor: this.actor }, test: this.targetOptions })
            .filter((m) => !m.ignored)
            .reduce((total, m) => total + (Number(m.modifier) || 0), 0);

        // Inconscient (Unaware): against its bearer, or by it, the MdS of the other side do not count.
        // What the weather adds is not a MdS of the attacker, and stays.
        const ignoredStages = this.targetOptions.has("target:ignores:stages");
        const ownStages = (owner, stat) => stageDiceModifier(owner, stat, epopeeLevel, ignoredStages ? extraStages - combatStages(owner, stat) : extraStages);

        // Same Type Attack Bonus: only a move sharing one of the user's types gets it.
        // `damageBase.isStab` is PTR's own type match (move type among the actor's
        // types). Struggle is the exception - "STAB + 1d20" is its whole formula, and
        // PTR never marks a Struggle as same-type, so it keeps its STAB here.
        if (this.item.system.isStruggle || this.item.damageBase?.isStab) {
            modifiers.push(new PTUModifier({
                slug: "epopee-stab",
                label: localize("PTU.Epopee.Modifiers.Stab"),
                modifier: this.actor.system.stab ?? stabValue(epopeeLevel),
            }));
        }

        const damageBonus = isNaN(Number(this.item.system.damageBonus)) ? 0 : Number(this.item.system.damageBonus);
        if (damageBonus != 0) {
            modifiers.push(new PTUModifier({
                slug: "damage-bonus",
                label: localize("PTU.Epopee.Modifiers.SheetDamageBonus"),
                modifier: damageBonus,
            }));
        }

        // Epopee: a move that hits with another stat (MoveVariant rule, `attackStat`): Photo-Geyser,
        // Big Splash, Tricherie. Same reckoning as its own: the Fragment, or all of it if Puissant.
        const borrowed = this.borrowedStat();
        const option = this.targetOptions.find(o => o.startsWith("item:overwrite:attack"));
        if (borrowed) {
            const { owner, stat } = borrowed;
            modifiers.push(new PTUModifier({
                slug: "attack-overwrite",
                label: attackStatLabel(stat, statForFormula(owner, stat), epopeeModerate),
                modifier: attackTerm(statForFormula(owner, stat), epopeeModerate),
            }));
            diceModifiers.push(ownStages(owner, stat));
        }
        else if (option) {
            const stat = option.replace(/(item:overwrite:attack:)/, "");
            const value = this.actor.system.stats[stat]?.total ?? 0;
            modifiers.push(new PTUModifier({
                slug: "attack-overwrite",
                label: localize("PTU.Epopee.Modifiers.AttackOverwrite", { stat }),
                modifier: value,
            }));
        }
        else if (this.item.system.isStruggle) {
            // Struggle is STAB + 1d20 only: no attack stat, no MdS. It also "ignore les
            // defenses du lanceur et de la cible" - that half is handled in applyDamage.
        }
        else {
            if (this.selectors.includes("physical-damage")) {
                modifiers.push(new PTUModifier({
                    slug: "physical-damage",
                    label: attackStatLabel("atk", statForFormula(this.actor, "atk"), epopeeModerate),
                    modifier: attackTerm(statForFormula(this.actor, "atk"), epopeeModerate),
                }));
                diceModifiers.push(ownStages(this.actor, "atk"));
                if (this.actor.system.modifiers.damageBonus.physical?.total != 0) {
                    modifiers.push(new PTUModifier({
                        slug: "physical-damage-bonus",
                        label: localize("PTU.Epopee.Modifiers.DamageBonus"),
                        modifier: this.actor.system.modifiers.damageBonus.physical.total,
                    }));
                }
            }
            if (this.selectors.includes("special-damage")) {
                modifiers.push(new PTUModifier({
                    slug: "special-damage",
                    label: attackStatLabel("spatk", statForFormula(this.actor, "spatk"), epopeeModerate),
                    modifier: attackTerm(statForFormula(this.actor, "spatk"), epopeeModerate),
                }));
                diceModifiers.push(ownStages(this.actor, "spatk"));
                if (this.actor.system.modifiers.damageBonus.special?.total != 0) {
                    modifiers.push(new PTUModifier({
                        slug: "special-damage-bonus",
                        label: localize("PTU.Epopee.Modifiers.DamageBonus"),
                        modifier: this.actor.system.modifiers.damageBonus.special.total,
                    }));
                }
            }
        }

        modifiers.push(
            ...extractModifiers(this.actor.synthetics, this.selectors, { injectables: { move: this.item, item: this.item, actor: this.actor }, test: this.targetOptions })
        )
        damageBaseModifiers.push(
            ...extractModifiers(this.actor.synthetics, [
                "damage-base",
                `${this.item.id}-damage-base`,
                `${this.item.slug}-damage-base`,
                `${sluggify(this.item.system.category)}-damage-base`,
                `${sluggify(this.item.system.type)}-damage-base`,
                `${sluggify(this.item.system.frequency)}-damage-base`
            ], { injectables: { move: this.item, item: this.item, actor: this.actor }, test: this.targetOptions })
        )
        diceModifiers.push(
            ...extractModifiers(this.actor.synthetics, [
                "damage-dice",
                `${this.item.id}-damage-dice`,
                `${this.item.slug}-damage-dice`,
                `${sluggify(this.item.system.category)}-damage-dice`,
                `${sluggify(this.item.system.type)}-damage-dice`,
                `${sluggify(this.item.system.frequency)}-damage-dice`
            ], { injectables: { move: this.item, item: this.item, actor: this.actor }, test: this.targetOptions })
        )

        // Epopee: dice a critical hit alone adds (Sniper, "+3d10"): FlatModifier on `crit-damage-dice`.
        this.critDiceModifiers = extractModifiers(this.actor.synthetics, [
            "crit-damage-dice",
            `${this.item.id}-crit-damage-dice`,
            `${sluggify(this.item.system.category)}-crit-damage-dice`,
            `${sluggify(this.item.system.type)}-crit-damage-dice`
        ], { injectables: { move: this.item, item: this.item, actor: this.actor }, test: this.targetOptions });

        this.modifiers = modifiers;
        this.damageBaseModifiers = damageBaseModifiers;
        this.diceModifiers = diceModifiers;

        return this;
    }

    /**
     * @override
     * @returns {PTUDamageCheck}
     */
    prepareStatistic() {
        super.prepareStatistic(sluggify(game.i18n.format("PTU.Action.DamageRoll", { move: this.item.name })));

        // Epopee: one value per stack key, as in StatisticModifier - a modifier without an
        // explicit slug is its item's own, so two copies of an Effect add up (two Compteurs
        // d'Atout give +4); two with the same explicit slug still count once.
        this.damageBase = Math.max(
            Object.values(this.damageBaseModifiers.reduce((a, b) => {
                const key = b.stackKey ?? b.slug;
                // Same key (same explicit slug): the best one counts - the Damage Bases a
                // player picks between (Poursuite, 4 or 8).
                if (!b.ignored) a[key] = Math.max(a[key] ?? -Infinity, b.modifier);
                return a;
            }, {})).reduce((a, b) => a + b, 0),
            1
        );
        this.targetOptions.add(`damage-base:${this.damageBase}`)

        return this;
    }

    /** The stat a variant of the move hits with: {owner, stat}, or null for that of its category. */
    borrowedStat() {
        const wanted = this.item?.variantStat;
        if (!wanted || this.item.system.isStruggle) return null;
        const target = String(wanted).startsWith("target:") ? this.contexts[0]?.actor ?? null : null;
        const owner = target ?? this.actor;
        const key = String(wanted).replace(/^target:/, "");
        const best = (stats) => stats.reduce((a, b) => statForFormula(owner, b) > statForFormula(owner, a) ? b : a);
        const stat = key === "highest" ? best(["atk", "spatk"]) : key;
        return ["atk", "def", "spatk", "spdef", "spd"].includes(stat) ? { owner, stat } : null;
    }

    /** What the MoveEffect rules of the move need to know of this roll (PTUMove#resolveUse). */
    get resolution() {
        return {
            hit: true, rollResult: this.accuracyRollResult ?? null, rollOptions: [...this.options],
            targets: this.contexts.map(c => ({ actor: c.token?.actor ?? c.actor }))
        };
    }

    /** The dice added to the Damage Base dice, one per slug: MdS, abilities... */
    diceModifierParts(modifiers = this.diceModifiers) {
        return modifiers.reduce((a, b) => {
            if (!b.ignored && !a[b.slug]) a[b.slug] = b.value;
            return a;
        }, {});
    }

    /* -------------------------------------------- */
    /* Execution                                    */
    /* -------------------------------------------- */

    /**
     * @param {Object} context
     * @param {boolean} context.isReroll
     * @param {string} context.title
     * @param {CheckCallback} callback
     * @returns 
     */
    async execute(context = { isReroll: false, title, type: "damage" }, callback) {
        const { isReroll, title, type } = context;
        // Epopee Lutte/Struggle: "Inflige STAB + 1d20 de degats" - a flat die, not a
        // Damage Base. The STAB half is the epopee-stab modifier added in
        // prepareModifiers; the attack stat and MdS dice are skipped there too.
        const dice = this.item.system.isStruggle ? "1d20" : CONFIG.PTU.data.dbData[this.damageBase] ?? null;
        if (!dice) {
            ui.notifications.error(localize("PTU.Epopee.Notify.InvalidDamageBase"));
            return null;
        }

        const skipDialog = eventToRollParams(this.event).skipDialog;
        const rollMode = this.options.has("secret") ? (game.user.isGM ? "gmroll" : "blindroll") : "roll";

        const dialogContext = await (async () => {
            if (skipDialog) return {
                rollMode,
                fortuneType: null,
                statistic: this.statistic
            };

            return await CheckDialog.DisplayDialog({
                title,
                rollMode,
                statistic: this.statistic,
                type
            });
        })();
        if (!dialogContext) return null;

        const parts = /(\d+d\d+)(.*)/.exec(dice);
        const diceString = parts[1];
        const diceModifier = parts[2].split(/(?=[+-])/).map(m => m.replaceAll(' ', '').trim()).filter(m => m.length > 0).map(m => Number(m)).reduce((a, b) => a + b, 0);

        this.statistic.push(new PTUModifier({
            slug: "damage-base-modifier",
            label: localize("PTU.Epopee.Modifiers.DamageBaseModifier"),
            modifier: diceModifier,
        }))

        const attack = (() => {
            if (!this.item || !this.actor) return null;

            const attack = this.actor.system.attacks.get(this.item.realId);
            if (!attack) return null;

            return {
                actor: this.actor.uuid,
                id: attack.item.realId ?? attack.item._id,
                name: attack.item.name,
                targets: (() => {
                    const targets = this.contexts;
                    if (!targets) return null;

                    return targets.map(target => ({
                        actor: target.actor?.uuid,
                        token: target.token?.uuid ?? target.token?.id
                    }));
                })(),
            }
        })();

        const rolls = [];
        let targets = [];
        const hits = this.hits ?? [null];
        for (const [position, hit] of hits.entries()) {
            const contexts = hit ? this.contexts.filter(c => hit.actors.has(c.actor.uuid)) : this.contexts;
            const outcomes = (hit ? hit.outcomes : this.outcomes) ?? {};
            const accuracyRollResult = hit ? hit.rollResult : this.accuracyRollResult;
            const number = hit ? { index: position + 1, max: hits.length } : this.hit;

            const options = {
                origin: {
                    actor: this.actor.uuid,
                    item: this.item?.uuid,
                    uuid: this.item?.uuid,
                    type: 'move'
                },
                rollerId: game.userId,
                isReroll,
                totalModifiers: this.statistic.totalModifier,
                domains: this.selectors,
                targets: contexts.map(context => ({
                    actor: context.actor.uuid,
                    token: context.token.uuid,
                    outcome: outcomes[context.token?.id ?? ""] ?? outcomes[context.actor.id] ?? null,
                })),
                outcomes
            }
            if (attack) options.attack = attack;

            const totalModifiersPart = this.statistic.totalModifier?.signedString() ?? "";
            options.modifierPart = totalModifiersPart;

            // Add the dice modifier to the total modifier
            const diceModifierParts = this.diceModifierParts();

            // Build dice string with all dice modifiers properly concatenated.
            let fullDiceString = diceString;
            for (const diceValue of Object.values(diceModifierParts)) {
                fullDiceString = appendDiceTerm(fullDiceString, diceValue);
            }

            // Fix for +0 modifier concatenation issue
            let rollFormula;
            const totalModifier = this.statistic.totalModifier ?? 0;
            if (totalModifier === 0) {
                rollFormula = fullDiceString;
            } else {
                const signedModifier = totalModifier > 0 ? `+${totalModifier}` : `${totalModifier}`;
                rollFormula = `${fullDiceString}${signedModifier}`;
            }
            const roll = await new DamageRoll(rollFormula, {}, options).evaluate();

            // For critical hits, double the base dice but not the ability dice modifiers
            const critDice = `${diceString}+${diceString}`;
        
            // Add dice modifiers once (not doubled) to crit formula
            let critFullDiceString = critDice;
            for (const diceValue of Object.values(diceModifierParts)) {
                critFullDiceString = appendDiceTerm(critFullDiceString, diceValue);
            }
            for (const diceValue of Object.values(this.diceModifierParts(this.critDiceModifiers ?? []))) {
                critFullDiceString = appendDiceTerm(critFullDiceString, diceValue);
            }
        
            // Use the original damageBaseModifier value for critical hit calculation
            // This represents the damage base modifier that should be doubled
            const otherModifiersTotal = (this.statistic.totalModifier ?? 0) - diceModifier;
        
            // For critical hits, double the damage base modifier
            const totalModifiersPartCrit = (otherModifiersTotal + (diceModifier * 2))?.signedString() ?? "";
        
            // Fix for +0 modifier concatenation issue in crit roll
            let critRollFormula;
            if (totalModifiersPartCrit === "+0" || totalModifiersPartCrit === "0") {
                critRollFormula = critFullDiceString;
            } else {
                critRollFormula = `${critFullDiceString}${totalModifiersPartCrit}`;
            }

            const diceResult = roll.terms.find(t => t instanceof foundry.dice.terms.DiceTerm);
            const fudges = {
                [`${diceResult.number}d${diceResult.faces}`]: diceResult.results,
            }

            const hasCrit = Object.values(outcomes).some(o => o == "crit-hit")
            const critRoll = await new DamageRoll(critRollFormula, {}, { ...options, crit: { hit: true, show: hasCrit, nonCritValue: roll.total }, fudges }).evaluate();

            const flags = {
                core: {
                    canPopout: true
                },
                pe: {
                    context: {
                        actor: this.actor?.id ?? null,
                        token: this.token?.id ?? null,
                        domains: this.selectors ?? [],
                        targets: options.targets,
                        options: Array.from(this.options).sort(),
                        rollMode: dialogContext.rollMode,
                        rollTwice: !!dialogContext.fortuneType ?? false,
                        title,
                        type,
                        skipDialog,
                        isReroll,
                        outcomes,
                        accuracyRollResult
                    },
                    modifierName: this.statistic.slug,
                    modifiers: this.statistic.modifiers.map(m => m.toObject()),
                    origin: options.origin,
                    attack
                }
            }

            const extraTags = number ? [localize("PTU.Epopee.MultiStrike.Hit", number)] : [];
            if (this.computedBase) extraTags.push(localize("PTU.Epopee.MoveRules.ComputedBase", { value: this.computedBase.value, detail: this.computedBase.detail ? ` (${this.computedBase.detail})` : "" }));
            extraTags.push(...(this.item.variantLabels ?? []));
            extraTags.push(...Object.entries(diceModifierParts).flatMap(([slug, mod]) => `${Handlebars.helpers.formatSlug(slug)} +${mod}`))

            const message = await this.createMessage({ roll, rollMode, flags, inverse: false, critRoll, type, extraTags });

            if (callback) {
                const msg = message instanceof ChatMessage ? message : new ChatMessage(message);
                const evt = !!this.event && this.event instanceof Event ? this.event : this.event?.originalEvent ?? null;
                await callback([roll, critRoll].filter(r => r), options.targets, msg, evt);
            }

            rolls.push(roll);
            targets = options.targets;
        }

        this.rolls = rolls;

        return {
            rolls: this.rolls,
            targets,
        }
    }

    /**
     * @override Epopee: once its damage is rolled, the move's attack is resolved (Atout
     * gains its Compteur): PTUMove#resolveUse. No roll (dialog closed): nothing happens.
     */
    async afterRoll() {
        await super.afterRoll();
        // A multi-strike move is resolved once, whatever the number of its hits.
        if ((this.hit?.index ?? 1) > 1) return;
        if (this.rolls?.length && typeof this.item?.resolveUse === "function") await this.item.resolveUse(this.resolution);
    }

    /**
     * Fully Executes the attack, including all checks and preparations
     * @param {StatisticModifier?} attackStatistic
     * @param {CheckCallback?} callback
     * @returns {Promise<DamageRoll>}
     */
    async executeDamage(callback = null, attackStatistic = null) {
        if (!Number.isNumeric(this.item?.damageBase?.preStab) || this.item.damageBase.preStab < 1) return;

        await this.prepareContexts(attackStatistic);

        // Epopee: a Damage Base worked out from the user, the target or a die (MoveDamageBase rule).
        this.computedBase = await rollDamageBase(this.item, { user: this.actor, target: this.contexts[0]?.actor ?? null, options: this.targetOptions });

        this.prepareModifiers();
        this.prepareStatistic();

        await this.beforeRoll();

        const roll = await this.execute({
            isReroll: false,
            title: game.i18n.format("PTU.Action.DamageRoll", { move: this.item.name }),
            type: "damage-roll"
        }, callback);

        await this.afterRoll();
        return roll;
    }
}

export { PTUDamageCheck, appendDiceTerm }