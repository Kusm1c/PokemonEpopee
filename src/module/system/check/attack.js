import { localizedTypeImage } from "../../types/images.js";
import { sluggify } from "../../../util/misc.js";
import { CheckModifier, PTUModifier, StatisticModifier } from "../../actor/modifiers.js";
import { PTUCondition } from "../../item/index.js";
import { ALL_STATUS_DEFINITIONS } from "../../statuses/definitions.js";
import { esquiveValue, precisionBonus, secondaryStages } from "../../stats/secondary.js";
import { mdsTerm } from "../../combat-math/formula.js";
import { ACCURACY_DIE, critFaces } from "../../combat-math/config.js";
import { hasKeyword } from "../../keywords/index.js";
import { PTUDiceCheck } from "./check.js";
import { moveAc } from "../../item/move/accuracy.js";
import { PRECISION_ABBR } from "../../item/move/labels.js";
import { localize } from "../../i18n.js";
import { AttackRoll } from "./rolls/attack-roll.js";

class PTUAttackCheck extends PTUDiceCheck {

    get isSelfAttack() {
        return this._isSelfAttack ??= this.selectors.includes("self-attack");
    }
    /**
     * A support move (keyword "Soutien" / "Ally") aimed at someone who is not the user's
     * enemy: they do not try to dodge it.
     * @param {object} targetActor
     */
    isSupportFor(targetActor) {
        if (this.isSelfAttack || !targetActor) return false;
        if (!hasKeyword(this.item?.system?.keywords ?? [], "ally")) return false;
        return !this.actor?.isEnemyOf?.(targetActor);
    }
    get isRangedAttack() {
        return this._isRangedAttack ??= this.selectors.includes("ranged-attack");
    }

    get rollCls() {
        return AttackRoll;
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
     * @returns {PTUAttackCheck}
     */
    prepareModifiers() {
        super.prepareModifiers();

        // Epopee: the AC is no longer a penalty on the roll - it is part of the number to
        // beat, with the target's Esquive (see execute). A move with no AC still cannot
        // miss, which is what the Infinity modifier means to the outcome check.
        if (moveAc(this.item.system.ac) === null) {
            this.modifiers.unshift(new PTUModifier({
                slug: "accuracy-check",
                label: localize("PTU.Epopee.Modifiers.AccuracyCheck"),
                modifier: Infinity
            }));
        }

        // Add accuracy bonus modifier if it exists
        if (this.actor.system.modifiers.acBonus.total != 0) {
            this.modifiers.push(new PTUModifier({
                slug: "accuracy-bonus",
                label: localize("PTU.Epopee.Modifiers.AccuracyBonus"),
                modifier: this.actor.system.modifiers.acBonus.total
            }));
        }

        // Epopee: Precision raises the attacker's own accuracy rolls. Kept separate from
        // acBonus above, which is PTR's modifier that abilities and effects write into -
        // folding PRE in would make the two indistinguishable in the roll breakdown.
        const precision = precisionBonus(this.actor);
        if (precision !== 0) {
            this.modifiers.push(new PTUModifier({
                slug: "precision",
                label: game.i18n.localize("PTU.Epopee.Precision"),
                modifier: precision
            }));
        }

        // Epopee: each MdS of Précision (PRE) is a die on the roll - 1d4 per MdS up to
        // level 20, 1d6 to 40... (mdsTerm), by the attacker's level. PTUDiceCheck#execute
        // writes them into the formula ("1d100 + 2d4 + 15"), so they show on the card.
        const precisionStages = secondaryStages(this.actor, "precision");
        this.extraDice = mdsTerm(this.actor.system?.level?.current ?? 1, precisionStages).formula;

        const critRangeModifiers = [
            new PTUModifier({
                slug: "crit-range",
                label: localize("PTU.Epopee.Modifiers.CritRange"),
                modifier: this.actor.system.modifiers.critRange.total ?? 0
            }),
        ];

        critRangeModifiers.push(...extractModifiers(this.actor.synthetics, [
            "crit-range",
            `${this.item.id}-crit-range`,
            `${this.item.slug}-crit-range`,
            `${sluggify(this.item.system.category)}-crit-range`,
            `${sluggify(this.item.system.type)}-crit-range`,
            `${sluggify(this.item.system.frequency)}-crit-range`
        ], { test: this.options }));

        this.critRangeModifiers = critRangeModifiers;

        return this;
    }

    /**
     * @override
     * @returns {PTUAttackCheck}
     */
    prepareStatistic() {
        super.prepareStatistic(sluggify(game.i18n.format("PTU.Action.AttackRoll", { move: this.item.name })));

        this.critMod = this.computeCritMod();
        return this;
    }

    /** The faces of the d100 that crit ; every even one too with the option "move:crit:even" (Aéroblast). */
    get critRange() {
        const faces = critFaces(this.critMod);
        if (!this.options.has("move:crit:even")) return faces;
        return [...new Set([...faces, ...Array.from({ length: 50 }, (_, i) => (i + 1) * 2)])];
    }

    /** The crit range of the roll: the crit range modifiers that apply, summed. */
    computeCritMod() {
        return Math.max(
            0,
            Object.values(
                this.critRangeModifiers.reduce((acc, mod) => {
                    const key = mod.stackKey ?? mod.slug;
                    // Same stack key: the best counts (see pickStackingModifiers).
                    if(!mod.ignored && !(acc[key] >= mod.modifier)) acc[key] = mod.modifier;
                    return acc;
                }, {})
            ).reduce((acc, mod) => acc + mod, 0)
        )
    }

    /**
     * @override
     * Epopee: an option ticked in the dialog can change the crit range ("If used as a Pass
     * Move, Frost Slash is a Critical Hit on 85+"): it is worked out again, for every target.
     */
    applyToggles(options, dcs) {
        super.applyToggles(options, dcs);
        if (!options?.length) return;

        for (const modifier of this.critRangeModifiers ?? []) modifier.test(this.options);
        this.critMod = this.computeCritMod();
        const critRange = this.critRange;
        for (const target of dcs?.targets?.values?.() ?? []) target.critRange = critRange;
    }

    /* -------------------------------------------- */
    /* Execution                                    */
    /* -------------------------------------------- */

    /**
     * @override 
     * @param {boolean} isReroll
     * @param {CheckCallback} callback
     * @param {object} [extra] `dialogContext` and `hit`, see PTUDiceCheck#execute
    */
    async execute(callback, isReroll = false, extra = {}) {
        const title = game.i18n.format("PTU.Action.AttackRoll", { move: this.item.name });
        // Epopee: accuracy is rolled on a d100.
        const diceSize = ACCURACY_DIE;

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

        /** @type {DcCollection} */
        const dcs = await (async () => {
            const targets = new Map();
            // Accuracy results (on the d100) that crit: 95+, minus 5 per point of crit range.
            const critRange = this.critRange;

            /** @type {TargetContext[]} */
            const contexts = this._contexts.size > 0 ? this._contexts : [{ actor: this.actor, options: this.options, token: this.token }]

            for (const context of contexts) {
                const target = {
                    uuid: context.actor.uuid,
                    critRange,
                    // Shown as "<target>'s <slug>": one Esquive, no evasion type any more.
                    slug: "PTU.Epopee.Esquive",
                    statistic: CheckModifier.create({
                        slug: "evasion",
                        modifiers: [],
                        rollOptions: context.options,
                    }),
                    get value() {
                        return target.statistic.totalModifier;
                    }
                }

                // Epopee: "le check de difficulte = AC + Esquive de l'adversaire", where
                // Esquive is the target's base + mod + combat stages (stats/secondary.js).
                // It replaces PTR's Physical / Special / Speed Evasion, which scaled on its
                // own from the defence stats and was picked by the move's category.
                const ac = moveAc(this.item?.system.ac);
                if (ac !== null) {
                    target.statistic.push(new PTUModifier({
                        slug: "ac",
                        label: PRECISION_ABBR,
                        modifier: ac
                    }));
                }

                // A Vulnerable target cannot dodge: only the AC remains.
                if (context.options.has("target:condition:vulnerable")) {
                    target.statistic.push(new PTUModifier({
                        slug: "vulnerable",
                        label: localize("PTU.Epopee.Modifiers.Vulnerable"),
                        modifier: 0
                    }));
                }
                // Nobody dodges their own move, nor a support move ("Soutien" keyword) from
                // someone who is not their enemy: an AC 0 order cannot miss its ally.
                else if (this.isSupportFor(context.actor)) {
                    target.statistic.push(new PTUModifier({
                        slug: "esquive",
                        label: localize("PTU.Epopee.Modifiers.SupportNoEvasion"),
                        modifier: 0
                    }));
                }
                else if (!this.isSelfAttack) {
                    target.statistic.push(new PTUModifier({
                        slug: "esquive",
                        label: game.i18n.localize("PTU.Epopee.Esquive"),
                        modifier: esquiveValue(context.actor)
                    }));

                    // Epopee: each MdS of Évasion (ÉVA) is a die on the difficulty, by the
                    // target's own level - like the defensive MdS dice on damage. Rolled now,
                    // once per target; the line shows the dice and what they rolled.
                    const evasion = mdsTerm(context.actor.system?.level?.current ?? 1, secondaryStages(context.actor, "esquive"));
                    // Regard Vif, Inconscient on the attacker: the target's MdS of Esquive do not count.
                    if (evasion.sign !== 0 && !this.options.has("self:ignores:stages") && !this.options.has("self:ignores:stages:esquive")) {
                        const roll = await new Roll(evasion.dice).evaluate();
                        target.statistic.push(new PTUModifier({
                            slug: "esquive-mds",
                            label: localize("PTU.Epopee.Modifiers.EsquiveStages", { dice: evasion.formula, total: roll.total }),
                            modifier: roll.total * evasion.sign
                        }));
                    }
                }

                for (const modifier of extractModifiers(context.actor.synthetics, ["evasion"], { test: context.options })) {
                    target.statistic.push(modifier);
                }

                if (context.options.has("target:flanked")) {
                    target.statistic.push(new PTUModifier({
                        slug: "flanked",
                        label: localize("PTU.Epopee.Modifiers.Flanked"),
                        // -2 on the d20 of PTR, in d100 points.
                        modifier: -10
                    }));
                }

                targets.set(context.actor.uuid, target);
            }

            return {
                base: null,
                baseCritRange: null,
                targets
            }
        })();

        return await super.execute({
            diceSize,
            isReroll,
            attack,
            title,
            dcs,
            type: "attack-roll",
            ...extra
        },
            callback
        );
    }

    /**
     * Epopee: a multi-strike move (Double, Five, Ten Strike) rolls its accuracy hit after
     * hit, until one misses or the move's maximum is reached, each target on its own. The
     * roll dialog opens once. Each hit is its own card; the hits that landed are then
     * handed to `onHits` together, for their damage.
     * @param {((hits: {message: ChatMessage, targets: object[], rollResult: number}[]) => Promise<void>)?} onHits
     */
    async executeHits(onHits = null) {
        const max = this.item.maxHits;
        const contexts = this._contexts;
        const hits = [];
        let first = null;
        for (let index = 1; index <= max; index++) {
            const result = await this.execute(null, false, {
                hit: { index, max },
                dialogContext: index > 1 ? this.dialogContext : undefined
            });
            if (!result) break;
            first ??= result;

            const landed = result.targets.filter((target) => target.outcome === "hit" || target.outcome === "crit-hit");
            if (!landed.length) break;
            hits.push({ message: result.message, targets: landed, rollResult: result.rollResult });

            // Only the targets hit are rolled against again.
            this._contexts = new Collection([...this._contexts.entries()].filter(([uuid]) => landed.some((t) => t.actor === uuid)));
        }
        this._contexts = contexts;
        // What the move's resolution reads: the first roll says whether anyone was hit.
        this.rolls = first?.rolls;

        if (hits.length && onHits) await onHits(hits);
        return first;
    }

    /** @override */
    async afterRoll() {
        if (this.conditionOptions.has("condition:confused") && !ALL_STATUS_DEFINITIONS.confused) await PTUCondition.HandleConfusion(this.item, this.actor);
        await super.afterRoll();

        // Epopee: an attack that hit no one, or a move that deals no damage, is resolved
        // now; one that hit is resolved by its damage roll (PTUDamageCheck#afterRoll). No
        // roll (dialog closed): nothing was used.
        if (this.rolls?.length && typeof this.item?.resolveUse === "function") {
            const byActor = this.rolls[0]?.options?.outcomes ?? {};
            const outcomes = Object.values(byActor);
            const hit = outcomes.some((o) => o === "hit" || o === "crit-hit");
            if (!hit || !this.item.isDamaging) await this.item.resolveUse({
                hit, rollResult: this.rollResult ?? null, rollOptions: [...this.options],
                targets: this.contexts.filter((c) => ["hit", "crit-hit"].includes(byActor[c.actor?.uuid])).map((c) => ({ actor: c.token?.actor ?? c.actor }))
            });
        }
    }

    /** @override */
    createFlavor({ extraTags = [], inverse = false, title }) {
        const base = super.createFlavor({ extraTags, inverse, title, type: "attack-roll" });

        const typeAndCategoryHeader = (() => {
            const header = document.createElement("div");
            header.classList.add("header-bar");
            header.classList.add("type-category");

            const type = document.createElement("div");
            type.classList.add("type-img");

            const typeImg = document.createElement("img");
            typeImg.src = localizedTypeImage(CONFIG.PTU.data.typeEffectiveness[this.item.system.type].images.bar);
            type.append(typeImg);

            const category = document.createElement("div");
            category.classList.add("type-img");

            const categoryImg = document.createElement("img");
            categoryImg.src = `/systems/pe/static/css/images/categories/${this.item.system.category}.png`;
            category.append(categoryImg);

            header.append(category, type);
            return header
        })();

        return [base.at(0), typeAndCategoryHeader, base.at(1)]
    }

    /**
     * Fully Executes the attack, including all checks and preparations
     * @param {StatisticModifier?} attackStatistic
     * @param {CheckCallback?} callback
     * @returns {Promise<AttackRoll>}
     */
    async executeAttack(callback = null, attackStatistic = null, onHits = null) {
        await this.prepareContexts(attackStatistic);
        if (!this.attackNoTargets()) return null;
        if (!this.attackOutOfRange()) return null;
        if (!this.attackDisabled()) return null;

        this.prepareModifiers();
        this.prepareStatistic();

        await this.beforeRoll();
        // Without a target nothing says whether a hit landed: one roll, as any other move.
        const multiStrike = (this.item?.maxHits ?? 1) > 1 && (this.isSelfAttack || this._contexts.size > 0);
        const roll = multiStrike ? await this.executeHits(onHits) : await this.execute(callback);
        await this.afterRoll();

        return roll;
    }

    /* -------------------------------------------- */
    /* Fail Checks                                  */
    /* -------------------------------------------- */

    /**
     * Checks whether evaluation should be halted due to the attack lacking the required range.
     * @returns {boolean}
     */
    attackOutOfRange() {
        if (!this.isSelfAttack && game.settings.get("pe", "automation.failAttackIfOutOfRange")) {
            for (const context of this.contexts) {
                if (typeof context.distance !== "number") continue;

                const range = (() => {
                    if (this.isRangedAttack) return this.item.system.range.match(/\d+/)?.[0] ?? 1;
                    return 1;
                })();

                if (context.distance > range) {
                    ui.notifications.warn("PTU.Action.AttackOutOfRange", { localize: true });
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * Checks whether evaluation should be halted due to the attack lacking the required targets.
     * @returns {boolean}
     */
    attackNoTargets() {
        if (!this.isSelfAttack && game.settings.get("pe", "automation.failAttackIfNoTarget")) {
            if (this._contexts.size === 0) {
                ui.notifications.warn("PTU.Action.NoTarget", { localize: true });
                return false;
            }
        }
        return true;
    }

    /**
     * Checks whether evaluation should be halted due to the attack being disabled through some condition
     * @returns {boolean}
     */
    attackDisabled() {
        if (this.options.has("condition:cannot-attack")) {
            ui.notifications.warn("PTU.Action.CannotAttack", { localize: true });
            return false;
        }
        if (this.conditionOptions.has("condition:frozen")) {
            ui.notifications.warn("PTU.Action.MoveWhileFrozen", { localize: true });
            return false;
        }
        if (this.conditionOptions.has("condition:sleep") && !this.options.has("self:ignore:sleep")) {
            ui.notifications.warn("PTU.Action.MoveWhileSleeping", { localize: true });
            return false;
        }
        if (this.conditionOptions.has("condition:rage") && this.selectors.includes("status-attack")) {
            ui.notifications.warn("PTU.Action.StatusAttackWhileRaging", { localize: true });
            return false;
        }
        if (this.conditionOptions.has("condition:disabled") && this.options.has(`condition:disabled:${this.item.slug}`)) {
            ui.notifications.warn("PTU.Action.DisabledMove", { localize: true });
            return false;
        }
        if (this.conditionOptions.has("condition:suppressed") && !this.selectors.includes(`at-will-attack`)) {
            ui.notifications.warn("PTU.Action.SuppressedMove", { localize: true });
            return false;
        }
        return true;
    }


}

export { PTUAttackCheck }