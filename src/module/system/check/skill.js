import { SKILL_DIE_SIZE, SKILL_RANK_BONUS, skillRank, skillRankBonus } from "../../skills/config.js";
import { sluggify } from "../../../util/misc.js";
import { PTUDiceModifier, PTUModifier, StatisticDiceModifier, StatisticModifier } from "../../actor/modifiers.js";
import { PTUDiceCheck, eventToRollParams } from "./check.js";
import { CheckDialog } from "./dialogs/dialog.js";
import { DiceCheckDialog } from "./dialogs/diceDialog.js";
import { CheckRoll } from "./rolls/roll.js";
import { clampRollCount, multiPool } from "./roll-count.js";
import { localize } from "../../i18n.js";

class PTUSkillCheck extends PTUDiceCheck {

    /** @override */
    /**
     * @param {object} params
     * @param {string} [params.rollMode]  Fixed roll mode; otherwise "secret" or public
     * @param {boolean} [params.lockRollMode] The dialogs cannot change the roll mode
     * @param {PTUModifier[]} [params.extraModifiers] Added to the roll (a Compass, say)
     * @param {string} [params.title] Dialog and message title instead of the skill's
     * @param {boolean} [params.skipDialog] Roll without the dialogs (a repeat roll)
     * @param {number} [params.rollCount] How many rolls to start at, the best kept (the
     *                                    Navigator's Slow pace starts at 2)
     */
    constructor({ source, targets, selectors, event, action, dc, rollMode = null, lockRollMode = false, extraModifiers = [], title = null, skipDialog = null, rollCount = 1 }) {
        super({ source, targets, selectors, event });
        this.action = action;
        this.dc = dc;
        this.rollModeOverride = rollMode;
        this.lockRollMode = lockRollMode === true;
        this.extraModifiers = extraModifiers;
        this.titleOverride = title;
        this.skipDialogOverride = skipDialog;
        this.rollCount = clampRollCount(rollCount);
    }

    get rollCls() {
        return CheckRoll;
    }

    get skill() {
        return this.action.skill;
    }

    get skillLabel() {
        return game.i18n.localize(`PTU.Skills.${this.skill}`);
    }

    /**
     * @override
     */
    prepareModifiers() {
        super.prepareModifiers();

        // Clamped once and reused for both the pool and the bonus. Deriving them
        // separately is how a Rank 8 skill ends up rolling 6d20+80.
        const rank = skillRank(this.actor.system.skills[this.skill]);

        /** @type {PTUDiceModifier[]} */
        const diceModifiers = [
            new PTUDiceModifier({
                diceNumber: rank,
                dieSize: SKILL_DIE_SIZE,
                label: game.i18n.format("PTU.Check.SkillDice", { skill: this.skillLabel })
            })
        ]

        const modifiers = [
            // Epopee: a skill die is worth d20 + 10, so the flat part scales with rank.
            // Kept as its own modifier rather than folded into the skill mod below, so
            // the roll dialog shows where the number came from.
            new PTUModifier({
                label: game.i18n.format("PTU.Epopee.SkillRankBonus", {
                    skill: this.skillLabel,
                    rank,
                    bonus: SKILL_RANK_BONUS
                }),
                modifier: skillRankBonus(rank)
            }),
            new PTUModifier({
                label: game.i18n.format("PTU.Check.SkillMod", { skill: this.skillLabel }),
                modifier: this.actor.system.skills[this.skill]?.modifier?.total ?? 0
            }),
            ...this.modifiers,
            // From the caller: the Navigator's Compass or Recon Report.
            ...this.extraModifiers
        ]

        const diceInjectables = {injectables: {move: this.item, item: this.item, actor: this.actor}, test: this.targetOptions};
        // Epopee: a flat modifier on "all" is a bonus to the total (it is already among the
        // modifiers). Read here as a number of dice, a +20 also added 20d20. From "all",
        // only real dice modifiers count.
        diceModifiers.push(
            ...extractModifiers(this.actor.synthetics, ["all"], diceInjectables).filter((mod) => mod instanceof PTUDiceModifier)
        );
        diceModifiers.push(
            ...extractModifiers(this.actor.synthetics, ["skill-check-dice", `skill-${this.skill}-dice`], diceInjectables).reduce((arr, mod) => {
                if(mod instanceof PTUDiceModifier) {
                    arr.push(mod);
                }
                else if(mod instanceof PTUModifier) {
                    if(typeof mod.value === "string") {
                        const diceNumber = Number(mod.value.match(/^-?\d+/)?.[0]);
                        const dieSize = Number(mod.value.match(/d\d+/)?.[0]?.replace("d", ""));
                        if(!isNaN(diceNumber) && !isNaN(dieSize)) {
                            arr.push(new PTUDiceModifier({
                                ...mod.toObject(),
                                diceNumber,
                                dieSize,
                            }))
                        }
                    }
                    else if(!isNaN(Number(mod.value))) {
                        arr.push(new PTUDiceModifier({
                            ...mod.toObject(),
                            diceNumber: Number(mod.value),
                            dieSize: SKILL_DIE_SIZE
                        }));
                    }
                }
                return arr;
            }, [])
        )

        this.modifiers = modifiers;
        this.diceModifiers = diceModifiers;

        return this;
    }

    /**
     * @override
     * @returns {PTUAttackCheck}
     */
    prepareStatistic() {
        const slug = sluggify(this.action.label)
        super.prepareStatistic(slug);
        this.diceStatistic = new StatisticDiceModifier(
            slug,
            this.diceModifiers,
            this.targetOptions,
        )
        return this;
    }

    /* -------------------------------------------- */
    /* Execution                                    */
    /* -------------------------------------------- */

    /**
     * @override 
     * @param {CheckCallback?} callback
    */
    async execute(callback, isReroll = false) {
        const title = this.titleOverride ?? this.action.label;
        const skipDialog = this.skipDialogOverride ?? eventToRollParams(this.event).skipDialog;

        const rollMode = this.rollModeOverride
            ?? (this.options.has("secret") ? (game.user.isGM ? "gmroll" : "blindroll") : "roll");
        const rollModeLocked = this.lockRollMode;

        const dialogContext = await (async () => {
            if (skipDialog) return {
                rollMode,
                fortuneType: null,
                statistic: this.statistic,
                rollCount: this.rollCount
            };

            return await CheckDialog.DisplayDialog({
                title,
                rollMode,
                statistic: this.statistic,
                type: "skill",
                rollModeLocked,
                rollCount: this.rollCount
            });
        })();
        if (!dialogContext) return null;
        // Epopee: "Nombre de jets" - the whole pool rolled that many times, the best total kept.
        const rollCount = isReroll ? 1 : clampRollCount(dialogContext.rollCount);

        const diceDialogContext = await (async () => {
            if (skipDialog) return {
                rollMode,
                fortuneType: null,
                statistic: this.diceStatistic
            };

            return await DiceCheckDialog.DisplayDialog({
                title,
                rollMode,
                statistic: this.diceStatistic,
                type: "check",
                rollModeLocked
            });
        })();
        if (!diceDialogContext) return null;

        const dice = multiPool(this.diceModifiers.map(mod => `${mod.diceNumber}d${mod.dieSize}`).join(" + "), rollCount);

        const options = {
            origin: {
                actor: this.actor.uuid,
                item: this.item?.uuid,
                token: this.token?.document?.uuid,
            },
            rollerId: game.userId,
            isReroll,
            totalModifiers: this.statistic.totalModifier,
            domains: this.selectors,
            targets: this.contexts.map(context => ({
                actor: context.actor.uuid,
                token: context.token.uuid,
                dc: this.dc ? {
                    value: this.dc.value,
                    slug: this.dc.slug
                } : null
            })),
            type: "skill-check",
            skill: this.skill,
            dc: this.dc,
            outcomes: {}
        }

        const isInfinity = this.statistic.totalModifier === Infinity;
        const total = this.statistic.totalModifier ?? 0;
        const totalModifiersPart = (total === Infinity) ? "" : (total >= 0 ? `+${total}` : `${total}`);
        options.modifierPart = totalModifiersPart;

        // Fix for +0 modifier concatenation issue
        let rollFormula;
        if (isInfinity) {
            rollFormula = dice;
        } else if (total === 0) {
            rollFormula = dice;
        } else {
            rollFormula = `${dice}${totalModifiersPart}`;
        }
        const roll = new this.rollCls(rollFormula, {}, options);
        const rollResult = await roll.evaluate();

        const targets = []
        if (options.dc) {
            const degree = rollResult.total >= options.dc.value ? "hit" : "miss"
            targets.push({
                actor: options.dc.uuids.actor,
                token: options.dc.uuids.token,
                dc: options.dc.value,
                outcome: degree
            })
            options.outcomes[options.dc.uuids.actor] = degree;
        }
        else {
            for (const context of this.contexts) {
                const target = {
                    actor: context.actor.uuid,
                    token: context.token.uuid,
                }
                targets.push(target);
            }
        }

        const flags = {
            core: {
                canPopout: true
            },
            pe: {
                context: {
                    actor: this.actor?.id ?? null,
                    token: this.token?.id ?? null,
                    domains: this.selectors ?? [],
                    targets,
                    options: Array.from(this.options).sort(),
                    rollMode: dialogContext.rollMode,
                    rollTwice: !!dialogContext.fortuneType ?? false,
                    title,
                    type: "skill-check",
                    skipDialog,
                    isReroll,
                    skill: this.skill
                },
                modifierName: this.statistic.slug,
                modifiers: this.statistic.modifiers.map(m => m.toObject()),
                origin: options.origin,
                title
            }
        }

        // The mode picked in the dialog - it used to be read and then dropped, so every
        // skill roll went out in the starting mode. A locked mode stays as given.
        const messageRollMode = rollModeLocked ? rollMode : (dialogContext.rollMode ?? rollMode);
        const countTags = rollCount > 1 ? [localize("PTU.Epopee.Dialog.RollCountTag", { n: rollCount })] : [];
        const message = await this.createMessage({roll, rollMode: messageRollMode, flags, extraTags: [...countTags, ...diceDialogContext.statistic.tags], inverse: true});

        if (callback) {
            const msg = message instanceof ChatMessage ? message : new ChatMessage(message);
            const evt = !!this.event && this.event instanceof Event ? this.event : this.event?.originalEvent ?? null;
            await callback([roll], targets, msg, evt);
        }

        this.rolls = [roll];

        // Each roll's total, the kept one included, for callers that report them all.
        const pool = rollResult.terms.find(t => t instanceof CONFIG.Dice.termTypes.PoolTerm);
        const flat = isInfinity ? 0 : total;
        const totals = pool ? pool.rolls.map(r => r.total + flat) : [rollResult.total];

        return {
            rolls: this.rolls,
            targets,
            totals,
        }
    }

    /**
     * Fully Executes the attack, including all checks and preparations
     * @param {StatisticModifier?} skillStatistic
     * @param {CheckCallback?} callback
     * @returns {Promise<AttackRoll>}
     */
    async executeCheck(callback = null, skillStatistic = null) {
        await this.prepareContexts(skillStatistic);

        this.prepareModifiers();
        this.prepareStatistic();

        await this.beforeRoll();
        const roll = await this.execute(callback);
        await this.afterRoll();

        return roll;
    }
}

/**
 * @callback CheckCallback
 * @param {Object} rolls
 * @param {TargetObjects[]} targets
 * @param {Object} msg
 * @param {Event} event
 */

export { PTUSkillCheck }
