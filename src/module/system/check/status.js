/**
 * Epopee: the jet de statut - 1d100 + Fragment de Vitesse against the status' result
 * bands (Aucune .. Complète).
 *
 * The same roll dialog as skills, accuracy, damage and training: any modifier can be
 * added. Its lines:
 *  - Fragment de Vitesse (25 % of the Speed, halved while Paralysé), always;
 *  - Sommeil: -10 per level of intensity;
 *  - one optional line per Action the character may sacrifice, +25 each - ticked or not
 *    by the pop-up that opened the turn's status rolls (engine.js), and still free to
 *    change here;
 *  - the rules' modifiers: a FlatModifier on "status-check" reaches every status roll,
 *    on "status-<slug>-check" a single status (e.g. "status-sleep-check"). The roll
 *    options are `status:<slug>` and `status:kind:<status|trap|coat>`, and
 *    `status:sacrifice:<action>` for each Action sacrificed.
 * The MdS of Vitesse are dice added to the d100, as on the accuracy roll.
 *
 * The outcome is worked out by the caller (statuses/engine.js), which hands back the
 * lines the chat card shows under the roll.
 */

import { PTUModifier } from "../../actor/modifiers.js";
import { PTUDiceCheck, eventToRollParams } from "./check.js";
import { CheckDialog } from "./dialogs/dialog.js";
import { CheckRoll } from "./rolls/roll.js";
import { clampRollCount, multiDie } from "./roll-count.js";
import { localize } from "../../i18n.js";
import { STATUS_DIE, SACRIFICE_BONUS } from "../../statuses/config.js";
import { sleepPenalty } from "../../statuses/roll.js";

const K = "PTU.Epopee.Status";

/** "1d100 + 25", with the sign written by hand (see withFlatModifier in check.js). */
function withFlatModifier(dice, modifier) {
    const value = Number(modifier);
    if (!Number.isFinite(value) || value === 0) return dice;
    return `${dice} ${value > 0 ? "+" : "-"} ${Math.abs(value)}`;
}

/** "1d100 + 2d6" for a signed term "+2d6"; the dice alone when there is none. */
function withExtraDice(dice, term) {
    const match = /^([+-])\s*(\d+d\d+)$/.exec(String(term ?? "").trim());
    return match ? `${dice} ${match[1]} ${match[2]}` : dice;
}

/** The roll option of a status: "status:sleep". */
function statusRollOption(slug) {
    return `status:${slug}`;
}

/** The selector of a single status, beside "status-check": "status-sleep-check". */
function statusSelector(slug) {
    return `status-${slug}-check`;
}

class PTUStatusCheck extends PTUDiceCheck {
    /**
     * @param {object} params
     * @param {Actor} params.actor
     * @param {Item} params.condition the status being resisted
     * @param {object} params.definition its definition (statuses/definitions.js)
     * @param {string} params.label the status' name
     * @param {number} params.speedFragment the Fragment de Vitesse
     * @param {boolean} params.paralysed whether the Fragment was read on a halved Speed (system.stats.spd.halved)
     * @param {string} params.speedDice the MdS of Vitesse, as a signed term ("+2d6") or ""
     * @param {string[]} params.actions the Actions this character may sacrifice
     * @param {string[]} params.sacrificed those sacrificed in the pop-up
     * @param {(total: number, roll: Roll) => Promise<string>} params.resolve works out the
     *        outcome once rolled, returns the card's result HTML
     * @param {Event?} [params.event]
     */
    constructor({ actor, condition, definition, label, speedFragment, paralysed, speedDice, actions, sacrificed, resolve, event = null }) {
        const options = new Set([statusRollOption(definition.slug), `status:kind:${definition.kind}`]);
        for (const action of sacrificed) options.add(`status:sacrifice:${action}`);
        super({
            source: { actor, options },
            targets: [],
            selectors: ["status-check", statusSelector(definition.slug)],
            event,
            rollCls: CheckRoll
        });
        this.condition = condition;
        this.definition = definition;
        this.label = label;
        this.speedFragment = speedFragment;
        this.paralysed = paralysed;
        this.extraDice = speedDice;
        this.actions = actions;
        this.sacrificed = sacrificed;
        this.resolve = resolve;
    }

    get title() {
        return localize(`${K}.Chat.Title`, { status: this.label });
    }

    /** @override the rules' modifiers, then the Fragment, Sommeil and the sacrifices. */
    prepareModifiers() {
        super.prepareModifiers();
        const own = [];

        if (this.speedFragment) {
            own.push(new PTUModifier({
                slug: "status-speed-fragment",
                label: localize(this.paralysed ? `${K}.Modifier.SpeedFragmentParalysed` : `${K}.Modifier.SpeedFragment`),
                modifier: this.speedFragment
            }));
        }

        if (this.definition.sleepPenalty) {
            // The stored value: the prepared one turns a 0 into 1 (PTUCondition#prepareBaseData).
            const stored = this.condition._source?.system?.value?.value ?? this.condition.system?.value?.value;
            const intensity = Number(stored ?? this.definition.intensity?.start ?? 0) || 0;
            const penalty = sleepPenalty(intensity);
            if (penalty) {
                own.push(new PTUModifier({
                    slug: "status-sleep-intensity",
                    label: localize(`${K}.Modifier.SleepIntensity`, { n: intensity }),
                    modifier: penalty
                }));
            }
        }

        for (const action of this.actions) {
            const modifier = new PTUModifier({
                slug: `status-sacrifice-${action}`,
                label: localize(`${K}.Modifier.Sacrifice`, { action: localize(`${K}.Action.${action}`) }),
                modifier: SACRIFICE_BONUS,
                manual: true
            });
            // Ticked or not by the pop-up; the player's choice wins over the predicate.
            modifier.setUserChoice(this.sacrificed.includes(action));
            own.push(modifier);
        }

        this.modifiers = [...this.modifiers, ...own];
        return this;
    }

    /** @override */
    prepareStatistic() {
        return super.prepareStatistic("status-check");
    }

    /** @override */
    async execute(callback = null) {
        const title = this.title;
        const params = eventToRollParams(this.event);
        const skipDialog = params.skipDialog;
        const rollMode = params.rollMode ?? "roll";

        const toggles = this.collectToggles();
        const dialogContext = skipDialog
            ? { rollMode, statistic: this.statistic, rollCount: 1, toggles: toggles.filter(t => t.checked).map(t => t.option) }
            : await CheckDialog.DisplayDialog({
                title,
                rollMode,
                statistic: this.statistic,
                type: "check",
                rollCount: 1,
                toggles,
                rollOptions: this.targetOptions
            });
        if (!dialogContext) return null;

        const toggled = dialogContext.toggles ?? [];
        this.applyToggles(toggled);
        const toggleTags = toggles.filter(t => toggled.includes(t.option)).map(t => t.label);

        const rollCount = clampRollCount(dialogContext.rollCount);
        const total = this.statistic.totalModifier ?? 0;
        const formula = withFlatModifier(withExtraDice(multiDie(STATUS_DIE, rollCount), this.extraDice), total);

        const options = {
            origin: { actor: this.actor.uuid, item: this.condition.uuid },
            rollerId: game.userId,
            isReroll: false,
            totalModifiers: total,
            extraDice: this.extraDice ?? "",
            domains: this.selectors,
            type: "status-check",
            targets: [],
            outcomes: {}
        };
        const roll = new CheckRoll(formula, {}, options);
        await roll.evaluate();

        this.resultHtml = await this.resolve(roll.total, roll);

        const flags = {
            core: { canPopout: true },
            pe: {
                context: {
                    actor: this.actor?.id ?? null,
                    token: this.token?.id ?? null,
                    domains: this.selectors,
                    targets: [],
                    options: Array.from(this.options).sort(),
                    rollMode: dialogContext.rollMode,
                    title,
                    type: "status-check",
                    skipDialog,
                    isReroll: false
                },
                modifierName: this.statistic.slug,
                modifiers: this.statistic.modifiers.map(m => m.toObject()),
                origin: options.origin,
                title,
                status: { slug: this.definition.slug, kind: this.definition.kind, total: roll.total }
            }
        };

        const countTags = rollCount > 1 ? [localize("PTU.Epopee.Dialog.RollCountTag", { n: rollCount })] : [];
        const kindTag = localize(`${K}.Kind.${this.definition.kind}`);
        const message = await this.createMessage({
            roll,
            rollMode: dialogContext.rollMode ?? rollMode,
            flags,
            type: "status-check",
            extraTags: [kindTag, ...countTags, ...toggleTags],
            inverse: true
        });

        if (callback) {
            const msg = message instanceof ChatMessage ? message : new ChatMessage(message);
            await callback([roll], [], msg, this.event ?? null);
        }

        this.rolls = [roll];
        return { rolls: this.rolls, total: roll.total };
    }

    /** @override the check's header and tags, then the outcome. */
    createFlavor(context) {
        return [...super.createFlavor(context), this.resultHtml ?? ""];
    }

    /** Prepare, open the dialog, roll, post. */
    async executeCheck(callback = null) {
        await this.prepareContexts();
        this.prepareModifiers();
        this.prepareStatistic();

        await this.beforeRoll();
        const result = await this.execute(callback);
        await this.afterRoll();
        return result;
    }
}

export { PTUStatusCheck, statusRollOption, statusSelector };
