/**
 * Entraînement v3 - the rules, kept free of the roll machinery so a test script can load them.
 *
 * "Réaliser alors un Jet d'Entraînement (1d100), dont le degré de difficulté (DD) est par
 *  défaut de 50. Sur une réussite, le DD d'entraînement de ce Pokémon augmente de manière
 *  permanente de +25. Sur un échec, il est réduit de -15."
 *
 * The player picks one of these before the roll (it becomes the roll option `training:<type>`,
 * so a Trait can boost only the trainings that create a quest); a success grants it:
 *  [NIVEAU] 1 level, or its worth in experience - applied by the chat card's button;
 *  [QUÊTE] a new personal quest;
 *  [CAPACITÉ] a technical move, through a DT the Trainer owns or a Trait;
 *  [RÉAPPRENDRE] a move it could have learned by level before and does not have;
 *  [CLASSE] the unique effect of a Trait from a Class.
 *
 * Spontaneous bonuses, offered unticked in the roll dialog (their value can be changed):
 *  +25 the Trainer and the Pokémon take a full Fatigue Penalty ("S'entraîner" activity only);
 *  +10 the Pokémon eats food of a flavour it likes;
 *  +15 the Pokémon wears the Macho Brace, which must then be repaired for 1 000 ₽.
 *
 * Motivation Solaire (Trait d'Éleveur): +20 to the [QUÊTE] trainings done in the Trainer's
 * presence - a FlatModifier on "training-quest-check" ("scope": "party"), ticked by default,
 * to untick when the Trainer is away; and, after every training, another Training roll to
 * raise the Loyalty of another of their Pokémon - the card reminds it (roll option below).
 *
 * The roll itself: system/check/training.js.
 */

import { localize } from "../../i18n.js";
import { calculateLevel } from "./level.js";
import { maxControlLevel } from "../character/progression.js";

const K = "PTU.Epopee.Training";

const DEFAULT_DIFFICULTY = 50;
const SUCCESS_DIFFICULTY_CHANGE = 25;
const FAILURE_DIFFICULTY_CHANGE = -15;

/** The training types, i.e. what a success grants, in the rules' order. */
const TRAINING_TYPES = ["level", "quest", "move", "relearn", "class"];

/** The roll option a training type sets, for predicates: "training:quest". */
function trainingRollOption(type) {
    return `training:${type}`;
}

/** The selector a training type adds to "training-check": "training-quest-check". */
function trainingSelector(type) {
    return `training-${type}-check`;
}

/** The spontaneous bonuses: slug, lang key under PTU.Epopee.Training.Bonus, value. */
const SPONTANEOUS_BONUSES = [
    { slug: "training-fatigue", key: "Fatigue", value: 25 },
    { slug: "training-liked-food", key: "Food", value: 10 },
    { slug: "training-macho-brace", key: "MachoBrace", value: 15 }
];

/** The roll option the Trait Motivation Solaire gives its Trainer's Pokémon ("scope": "party"). */
const MOTIVATION_SOLAIRE_OPTION = "trainer:motivation-solaire";

/** Does the Pokémon's Trainer have Motivation Solaire (another Training roll after this one)? */
function hasExtraTrainingRoll(actor) {
    return !!actor?.rollOptions?.all?.[MOTIVATION_SOLAIRE_OPTION];
}

/** The Pokémon's Training Difficulty, 50 when unset. */
function trainingDifficulty(actor) {
    const value = Number(actor?.system?.trainingDifficulty ?? DEFAULT_DIFFICULTY);
    return Number.isFinite(value) ? value : DEFAULT_DIFFICULTY;
}

/** The Training Difficulty after a roll, never below 0. */
function nextDifficulty(difficulty, success) {
    return Math.max(0, difficulty + (success ? SUCCESS_DIFFICULTY_CHANGE : FAILURE_DIFFICULTY_CHANGE));
}

/** The smallest experience total that reaches the next level. */
function nextLevelExp(level) {
    const table = CONFIG.PTU.data.levelProgression;
    if (level >= 100) return null;
    let exp = (Number(table[level]) || 0) + 1;
    while (calculateLevel(exp, level) <= level && exp < table[100]) exp++;
    return exp;
}

/**
 * [NIVEAU]: the experience that takes the Pokémon to its next level. Opens the level-up
 * window on this client, as any experience gain does.
 * @returns {Promise<string>} the line telling what was gained
 */
async function applyLevelGain(actor) {
    const preview = levelGainPreview(actor);
    if (!preview) return localize(`${K}.Gain.MaxLevel`);
    await actor.update({ "system.level.exp": preview.target });
    return localize(`${K}.Gain.Level`, { exp: preview.gained, level: preview.level });
}

/**
 * What [NIVEAU] would give, without applying it: null at the maximum level.
 * @returns {{current: number, target: number, gained: number, level: number}|null}
 *          experience now, experience to reach, the difference, the level reached
 */
function levelGainPreview(actor) {
    const level = actor.system.level.current;
    const target = nextLevelExp(level);
    if (target === null) return null;
    const current = Number(actor.system.level.exp) || 0;
    return { current, target, gained: Math.max(0, target - current), level: level + 1 };
}

/**
 * Would [NIVEAU] take the Pokémon above its Trainer's Contrôle max? Null when it would not,
 * when it is already at the maximum level, or when no Trainer is known.
 * @param {Actor} actor the Pokémon
 * @param {Actor|null} trainer its Trainer
 * @returns {{level: number, max: number, trainer: string}|null}
 */
function controlOverflow(actor, trainer) {
    if (!trainer) return null;
    const preview = levelGainPreview(actor);
    if (!preview) return null;
    const max = maxControlLevel(trainer);
    return preview.level > max ? { level: preview.level, max, trainer: trainer.name } : null;
}

/** The red line of the training dialogs, or "" when [NIVEAU] stays within the Contrôle max. */
function controlWarningHtml(actor, trainer) {
    const overflow = controlOverflow(actor, trainer);
    if (!overflow) return "";
    const text = localize(`${K}.ControlWarning`, { name: actor.name, ...overflow });
    return `<p class="pe-training-control-warning" style="color:#c62828;font-weight:bold;margin:4px 0 4px 22px;">`
        + `<i class="fas fa-triangle-exclamation"></i> ${text}</p>`;
}

export {
    DEFAULT_DIFFICULTY,
    SUCCESS_DIFFICULTY_CHANGE,
    FAILURE_DIFFICULTY_CHANGE,
    TRAINING_TYPES,
    SPONTANEOUS_BONUSES,
    MOTIVATION_SOLAIRE_OPTION,
    hasExtraTrainingRoll,
    trainingRollOption,
    trainingSelector,
    trainingDifficulty,
    nextDifficulty,
    nextLevelExp,
    levelGainPreview,
    controlOverflow,
    controlWarningHtml,
    applyLevelGain
};
