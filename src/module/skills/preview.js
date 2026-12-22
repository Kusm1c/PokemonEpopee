/**
 * Epopee: the roll preview of a skill row, as the tags of a move have one (item/move/preview.js): the formula
 * and its range, then, while Alt is held, where each part comes from. Drawn by partials/move-tip.hbs.
 *
 * The figures are the sheet's own (`rank` d20, +10 per rank, the skill's modifier), the same ones the roll
 * engine uses (skills/config.js, system/check/skill.js): the preview cannot drift from the dice.
 * Used by the Pokémon and Trainer sheets (epopee-sheet.js) and by the species sheet, which has no roll to make.
 */
import { SKILL_DIE_SIZE, SKILL_RANK_BONUS, MAX_SKILL_RANK, MIN_SKILL_RANK } from "./config.js";
import { diceRange, joinFormula, loggedChanges, signed } from "../item/move/breakdown.js";
import { localize } from "../i18n.js";

const t = (key, data) => localize(`PTU.Epopee.Preview.${key}`, data);
const row = (label, value, tone = null, sub = []) => ({ label, value, tone, sub });

/** What the rules added under a path of the skill, as sub-lines. */
function sourcesOf(actor, key, field) {
    if (!actor?.system?.changes) return [];
    return loggedChanges(actor.system.changes, (path) => path.startsWith(`system.skills.${key}.${field}.`))
        .map(({ source, value }) => row(t("Including", { source }), signed(value), value > 0 ? "all" : null));
}

/**
 * The data of the preview of a skill (partials/move-tip.hbs).
 * @param {object} options
 * @param {string} options.title the skill's name
 * @param {string} [options.rankLabel] the name of its rank ("Novice")
 * @param {number} options.dice the skill's number of dice (the rank), before the clamp
 * @param {number} [options.modifier] the flat modifier of the skill
 * @param {Actor} [options.actor] the owner, to say where the rules' bonuses come from
 * @param {string} [options.key] the skill's key on the actor
 */
function skillTip({ title, rankLabel = "", dice, modifier = 0, actor = null, key = "" }) {
    const raw = Number(dice);
    const rank = Math.clamp(Number.isFinite(raw) ? raw : MIN_SKILL_RANK, MIN_SKILL_RANK, MAX_SKILL_RANK);
    const bonus = rank * SKILL_RANK_BONUS;
    const flat = bonus + (Number(modifier) || 0);
    const pool = `${rank}d${SKILL_DIE_SIZE}`;
    const formula = joinFormula(pool, [], flat);
    const range = diceRange(formula);
    const average = Math.round(((range.min + range.max) / 2) * 10) / 10;

    const diceRows = [row(rankLabel ? t("SkillRank", { rank: rankLabel }) : t("SkillDice"), pool, null, key ? sourcesOf(actor, key, "value") : [])];
    if (raw !== rank) diceRows.push(row(t("SkillRankCap", { max: MAX_SKILL_RANK }), ""));
    const flatRows = [row(t("SkillPerRank", { rank, bonus: SKILL_RANK_BONUS }), signed(bonus))];
    if (Number(modifier)) flatRows.push(row(t("SkillModifier"), signed(modifier), Number(modifier) > 0 ? "all" : null, key ? sourcesOf(actor, key, "modifier") : []));

    return {
        title: t("SkillTitle", { skill: title }),
        lines: [{ formula, result: `${range.min} – ${range.max}`, label: null }],
        sections: [
            { title: t("SkillDiceTitle"), value: pool, rows: diceRows },
            { title: t("SkillFlatTitle"), value: signed(flat), rows: flatRows }
        ],
        estimates: [row(t("SkillMin"), range.min), row(t("SkillAverage"), average), row(t("SkillMax"), range.max)],
        foot: t("SkillFoot")
    };
}

export { skillTip };
