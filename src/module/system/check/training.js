/**
 * Epopee: the Jet d'Entraînement - 1d100 against the Pokémon's Training Difficulty.
 *
 * 1. The player picks the training type first ([NIVEAU], [QUÊTE], [CAPACITÉ],
 *    [RÉAPPRENDRE], [CLASSE]):
 *    it decides which modifiers apply. It joins the check as the roll option
 *    `training:<type>` and the selector `training-<type>-check`, beside "training-check".
 *    A Trait that boosts only quest trainings: a FlatModifier on "training-check" with the
 *    predicate ["training:quest"], or on "training-quest-check" ("scope": "party" for a
 *    Trainer Trait that reaches their Pokémon).
 * 2. The same roll dialog as skills, accuracy and damage: any modifier can be added, and the
 *    spontaneous bonuses of the rules are listed, unticked, with a value that can be changed.
 * 3. On a success the DD goes up by 25 and the card states the gain - [NIVEAU] with a button
 *    that applies it; on a failure the DD goes down by 15. With Motivation Solaire, the card
 *    also reminds the extra Training roll the Trainer may make.
 *
 * Rules: actor/pokemon/training.js.
 */

import { PTUModifier } from "../../actor/modifiers.js";
import { PTUDiceCheck, eventToRollParams } from "./check.js";
import { CheckDialog } from "./dialogs/dialog.js";
import { CheckRoll } from "./rolls/roll.js";
import { clampRollCount, multiDie } from "./roll-count.js";
import { localize } from "../../i18n.js";
import {
    SPONTANEOUS_BONUSES,
    TRAINING_TYPES,
    applyLevelGain,
    controlWarningHtml,
    hasExtraTrainingRoll,
    levelGainPreview,
    nextDifficulty,
    trainingDifficulty,
    trainingRollOption,
    trainingSelector
} from "../../actor/pokemon/training.js";

const K = "PTU.Epopee.Training";
const TRAINING_DIE = 100;

/** "1d100 + 25", with the sign written by hand (see withFlatModifier in check.js). */
function withFlatModifier(dice, modifier) {
    const value = Number(modifier);
    if (!Number.isFinite(value) || value === 0) return dice;
    return `${dice} ${value > 0 ? "+" : "-"} ${Math.abs(value)}`;
}

/** An optional bonus: listed in the dialog, unticked, its value editable. */
function optionalModifier({ slug, label, value }) {
    const modifier = new PTUModifier({ slug, label, modifier: value, manual: true, editable: true });
    // The player's choice wins over the predicate, so the roll options cannot tick it.
    modifier.setUserChoice(false);
    return modifier;
}

/**
 * Step 1: the training type, before anything is rolled.
 * @returns {Promise<string|null>} one of TRAINING_TYPES, or null when closed
 */
async function askTrainingType(actor) {
    // [NIVEAU] that would take the Pokémon above its Trainer's Contrôle max: a red line under
    // the option, shown while it is the one picked.
    const warning = controlWarningHtml(actor, trainerOf(actor));
    const choices = TRAINING_TYPES.map((type, i) => `
        <label class="d-flex flex-row align-items-start" style="gap:6px;margin:4px 0;cursor:pointer;">
            <input type="radio" name="training-type" value="${type}" ${i === 0 ? "checked" : ""} style="margin-top:2px;"/>
            <span>${localize(`${K}.Gains.${type}`)}</span>
        </label>${type === "level" ? warning : ""}`).join("");
    return Dialog.prompt({
        title: localize(`${K}.Title`, { name: actor.name }),
        content: `<form class="pe-training-type">
            <p style="margin:2px 0 6px;">${localize(`${K}.ChooseType`)}</p>
            ${choices}
        </form>`,
        label: localize(`${K}.Continue`),
        callback: (html) => {
            const type = $(html).find("input[name=training-type]:checked").val();
            return TRAINING_TYPES.includes(type) ? type : null;
        },
        render: (html) => {
            const $html = $(html);
            const sync = () => $html.find(".pe-training-control-warning")
                .toggle($html.find("input[name=training-type]:checked").val() === "level");
            $html.find("input[name=training-type]").on("change", sync);
            sync();
        },
        rejectClose: false,
        options: { width: 420 }
    }).catch(() => null);
}

/** The Pokémon's Trainer: its party's (folder, flags, owner), else the one it is flagged to. */
function trainerOf(actor) {
    return actor.partyTrainer ?? actor.trainer ?? null;
}

class PTUTrainingCheck extends PTUDiceCheck {
    /**
     * @param {object} params
     * @param {object} params.source {actor, token?, options?}
     * @param {string} params.type one of TRAINING_TYPES
     * @param {Event?} params.event
     */
    constructor({ source, type, event = null }) {
        if (!TRAINING_TYPES.includes(type)) throw new Error(`Unknown training type: ${type}`);
        const options = new Set(source.options ?? []);
        options.add(trainingRollOption(type));
        super({
            source: { ...source, options },
            targets: [],
            selectors: ["training-check", trainingSelector(type)],
            event,
            rollCls: CheckRoll
        });
        this.type = type;
        this.dc = trainingDifficulty(this.actor);
    }

    get title() {
        return localize(`${K}.Title`, { name: this.actor.name });
    }

    get typeLabel() {
        return localize(`${K}.Types.${this.type}`);
    }

    /** @override the rule elements' modifiers, then the spontaneous bonuses, unticked. */
    prepareModifiers() {
        super.prepareModifiers();
        const optional = SPONTANEOUS_BONUSES.map(({ slug, key, value }) =>
            optionalModifier({ slug, label: localize(`${K}.Bonus.${key}`), value }));
        this.modifiers = [...this.modifiers, ...optional];
        return this;
    }

    /** @override */
    prepareStatistic() {
        return super.prepareStatistic("training-check");
    }

    /** @override */
    async execute(callback = null) {
        const title = this.title;
        const params = eventToRollParams(this.event);
        const skipDialog = params.skipDialog;
        const rollMode = params.rollMode
            ?? (this.options.has("secret") ? (game.user.isGM ? "gmroll" : "blindroll") : "roll");

        const toggles = this.collectToggles();
        const dialogContext = skipDialog
            ? { rollMode, statistic: this.statistic, rollCount: 1, toggles: toggles.filter(t => t.checked).map(t => t.option) }
            : await CheckDialog.DisplayDialog({
                title: `${title} - ${this.typeLabel}`,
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

        // Read now: the actor may have changed while the dialog was open.
        const dc = trainingDifficulty(this.actor);
        const rollCount = clampRollCount(dialogContext.rollCount);
        const total = this.statistic.totalModifier ?? 0;
        const formula = withFlatModifier(multiDie(TRAINING_DIE, rollCount), total);

        const options = {
            origin: { actor: this.actor.uuid },
            rollerId: game.userId,
            isReroll: false,
            totalModifiers: total,
            domains: this.selectors,
            type: "training-check",
            targets: [{
                actor: this.actor.uuid,
                token: this.token?.document?.uuid ?? null,
                dc: { value: dc, slug: `${K}.DcLabel` }
            }],
            outcomes: {}
        };
        const roll = new CheckRoll(formula, {}, options);
        await roll.evaluate();

        const success = roll.total >= dc;
        const outcome = success ? "hit" : "miss";
        roll.options.outcomes = { [this.actor.uuid]: outcome };

        const newDc = nextDifficulty(dc, success);
        await this.actor.update({ "system.trainingDifficulty": newDc });
        this.resultHtml = resultHtml({ type: this.type, success, from: dc, to: newDc, extraRoll: hasExtraTrainingRoll(this.actor) });

        const targets = [{ actor: this.actor.uuid, token: this.token?.document?.uuid ?? null, dc, outcome }];
        const flags = {
            core: { canPopout: true },
            pe: {
                context: {
                    actor: this.actor?.id ?? null,
                    token: this.token?.id ?? null,
                    domains: this.selectors,
                    targets,
                    options: Array.from(this.options).sort(),
                    rollMode: dialogContext.rollMode,
                    title,
                    type: "training-check",
                    skipDialog,
                    isReroll: false
                },
                modifierName: this.statistic.slug,
                modifiers: this.statistic.modifiers.map(m => m.toObject()),
                origin: options.origin,
                title,
                training: { type: this.type, success, from: dc, to: newDc, gain: null }
            }
        };

        const countTags = rollCount > 1 ? [localize("PTU.Epopee.Dialog.RollCountTag", { n: rollCount })] : [];
        const message = await this.createMessage({
            roll,
            rollMode: dialogContext.rollMode ?? rollMode,
            flags,
            type: "training-check",
            extraTags: [this.typeLabel, ...countTags, ...toggleTags],
            inverse: true
        });

        // [NIVEAU] réussi: offer at once to top the experience up to the next level. Declined,
        // the card's button still does it later.
        if (success && this.type === "level") await promptLevelGain(this.actor, message);

        if (callback) {
            const msg = message instanceof ChatMessage ? message : new ChatMessage(message);
            await callback([roll], targets, msg, this.event ?? null);
        }

        this.rolls = [roll];
        return { rolls: this.rolls, targets, type: this.type, success, dc, newDc };
    }

    /** @override the check's header and tags, then the result. */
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

/**
 * The lines under the check's header: outcome, new DD, on a success the gain, and the
 * reminder of Motivation Solaire's extra roll (success or failure).
 */
function resultHtml({ type, success, from, to, extraRoll = false }) {
    const lines = [
        `<p style="margin:2px 0;"><b>${localize(success ? `${K}.Passed` : `${K}.Failed`)}</b></p>`,
        `<p style="margin:2px 0;">${localize(`${K}.NewDifficulty`, { from, to })}</p>`
    ];
    if (success && type === "level") {
        lines.push(`<div class="buttons training-gain"><button type="button" class="button" data-action="training-level">${localize(`${K}.LevelButton`)}</button></div>`);
    } else if (success) {
        lines.push(`<p style="margin:2px 0;">${localize(`${K}.GainLine`, { gain: localize(`${K}.Gains.${type}`) })}</p>`);
    }
    if (extraRoll) {
        lines.push(`<p class="pe-training-extra-roll" style="margin:4px 0 2px;"><i class="fas fa-sun"></i> ${localize(`${K}.ExtraRoll`)}</p>`);
    }
    return `<div class="pe-training-result" style="padding:2px 4px;">${lines.join("")}</div>`;
}

/**
 * After a successful [NIVEAU] training: "complete the experience up to level N?". Yes applies
 * it and marks the card's gain as taken (the card then shows it instead of its button).
 * @param {Actor} actor
 * @param {ChatMessage} [message] the training's card
 */
async function promptLevelGain(actor, message) {
    const preview = levelGainPreview(actor);
    if (!preview) {
        const gain = localize(`${K}.Gain.MaxLevel`);
        if (message?.isOwner) await message.update({ "flags.pe.training.gain": gain });
        return;
    }

    const accepted = await Dialog.confirm({
        title: localize(`${K}.LevelPrompt.Title`, { name: actor.name }),
        content: `<p>${localize(`${K}.LevelPrompt.Content`, { name: actor.name, ...preview })}</p>`
            + controlWarningHtml(actor, trainerOf(actor)).replace("margin:4px 0 4px 22px", "margin:4px 0"),
        defaultYes: true,
        rejectClose: false,
        options: { width: 400 }
    }).catch(() => false);
    if (!accepted) return;

    const gain = await applyLevelGain(actor);
    if (message?.isOwner) await message.update({ "flags.pe.training.gain": gain });
}

/**
 * The Training button of the Pokémon sheet and of its title bar: type, then roll.
 * @param {Actor} actor
 * @param {Event} [event]
 */
async function runTraining(actor, event = null) {
    if (!actor) return null;
    if (!actor.isOwner) {
        ui.notifications.warn(localize(`${K}.NotOwner`, { name: actor.name }));
        return null;
    }
    const type = await askTrainingType(actor);
    if (!type) return null;

    const check = new PTUTrainingCheck({ source: { actor, options: [] }, type, event });
    return check.executeCheck();
}

export { PTUTrainingCheck, askTrainingType, runTraining };
