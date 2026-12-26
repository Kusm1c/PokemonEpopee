/**
 * Epopee: the values a move's formula can read (MoveEffect, MoveDamageBase), under short names a
 * person can type in the rule editor: `@user.level`, `@target.weight`, `@damage`...
 *
 * Pure functions but for `evaluateFormula`, tested by scripts/test-move-rules.mjs.
 */

const num = (value, fallback = 0) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
};

const COMBAT_STATS = ["atk", "def", "spatk", "spdef", "spd"];
const SECONDARY_STATS = ["precision", "esquive"];
const STAGE_STATS = [...COMBAT_STATS, ...SECONDARY_STATS];

/** Where the MdS of a stat live on an actor. */
const stagePath = (stat) => SECONDARY_STATS.includes(stat) ? `system.secondaryStats.${stat}.stage` : `system.stats.${stat}.stage`;

/** The MdS of a stat, sheet and Effects together, between -6 and 6. */
function stageOf(actor, stat) {
    const system = actor?.system ?? {};
    const stage = SECONDARY_STATS.includes(stat) ? system.secondaryStats?.[stat]?.stage : system.stats?.[stat]?.stage;
    return Math.max(-6, Math.min(6, num(stage?.value) + num(stage?.mod)));
}

/** @param {object|null} actor @returns {Record<string, number>} what `@user.` / `@target.` can read */
function sideValues(actor) {
    const system = actor?.system ?? {};
    const hp = num(system.health?.value);
    const hpMax = Math.max(1, num(system.health?.max, 1));
    const stages = STAGE_STATS.map((stat) => stageOf(actor, stat));
    return {
        level: num(system.level?.current, 1),
        hp,
        hpMax,
        hpPercent: Math.max(0, Math.round((hp / hpMax) * 100)),
        hpLostPercent: Math.min(100, Math.max(0, 100 - Math.round((hp / hpMax) * 100))),
        ...Object.fromEntries(COMBAT_STATS.map((stat) => [stat, num(system.stats?.[stat]?.preStage ?? system.stats?.[stat]?.total)])),
        ...Object.fromEntries(STAGE_STATS.map((stat, i) => [`mds_${stat}`, stages[i]])),
        // Raised and lowered MdS, each counted as a positive number (Punition, Force Ajoutée...).
        mdsUp: stages.reduce((total, s) => total + Math.max(0, s), 0),
        mdsDown: stages.reduce((total, s) => total + Math.max(0, -s), 0),
        weight: num(actor?.species?.system?.size?.weightClass ?? system.capabilities?.weightClass, 1),
        loyalty: num(system.loyalty?.checked ?? system.friendship),
        stab: num(system.stab)
    };
}

/** @returns {object} the data of a formula: `@user.x`, `@target.x`, `@damage` */
function formulaData({ user = null, target = null, damage = 0 } = {}) {
    return { user: sideValues(user), target: sideValues(target ?? user), damage: num(damage) };
}

/**
 * "0=20, 5=15, 35=4": the value of the highest step reached. Null when none is.
 * @param {string} steps @param {number} value
 */
function stepValue(steps, value) {
    let best = null;
    for (const part of String(steps ?? "").split(/[,;\n]+/)) {
        const match = part.match(/^\s*(-?\d+(?:\.\d+)?)\s*(?:=|:|→|->)\s*(-?\d+(?:\.\d+)?)\s*$/);
        if (!match) continue;
        const [from, result] = [Number(match[1]), Number(match[2])];
        if (value >= from && (best === null || from >= best.from)) best = { from, result };
    }
    return best?.result ?? null;
}

/**
 * A formula with its references written in: "2*@target.weight" -> "2*(4)". Unknown references read 0.
 * @param {string|number} formula @param {object} data formulaData()
 */
function fillFormula(formula, data) {
    return String(formula ?? "").replace(/@(user|target)\.([a-zA-Z_]+)|@damage/g, (match, side, key) => {
        const value = match === "@damage" ? data.damage : data[side]?.[key];
        return `(${num(value)})`;
    });
}

/** The value of a formula right now, without rolling: 0 for one that has dice in it. */
function previewFormula(formula, data) {
    if (formula === null || formula === undefined || formula === "") return 0;
    if (Number.isFinite(Number(formula))) return Number(formula);
    if (/\dd\d|@ask\b/i.test(String(formula))) return 0;
    try {
        return num(Roll.safeEval(fillFormula(formula, data)));
    } catch {
        return 0;
    }
}

/**
 * `@ask` in a formula: a number only the table knows (the damage just taken, the Baie's Damage Base).
 * @returns {Promise<string>} the formula with the answer written in ; 0 if the window is closed
 */
async function askInFormula(formula, { title, question }) {
    if (!/@ask\b/.test(String(formula ?? ""))) return formula;
    const { localize } = await import("../i18n.js");
    const answer = await foundry.applications.api.DialogV2.prompt({
        window: { title, icon: "fas fa-circle-question" },
        content: `<label>${foundry.utils.escapeHTML(question || localize("PTU.Epopee.MoveRules.AskValue"))} <input type="number" name="value" value="0" min="0" autofocus/></label>`,
        ok: { callback: (_event, button) => Number(button.form.elements.value.value) || 0 },
        rejectClose: false
    }).catch(() => null);
    return String(formula).replace(/@ask\b/g, `(${num(answer)})`);
}

/** Evaluate a formula, dice allowed. @returns {Promise<{total: number, roll: Roll|null}>} */
async function evaluateFormula(formula, data) {
    if (formula === null || formula === undefined || formula === "") return { total: 0, roll: null };
    if (Number.isFinite(Number(formula))) return { total: Number(formula), roll: null };
    try {
        const roll = await new Roll(fillFormula(formula, data)).evaluate();
        return { total: roll.total, roll: roll.dice.length ? roll : null };
    } catch (error) {
        console.warn(`PTU | Invalid move formula "${formula}"`, error);
        return { total: 0, roll: null };
    }
}

export { COMBAT_STATS, SECONDARY_STATS, STAGE_STATS, stagePath, stageOf, sideValues, formulaData, stepValue, fillFormula, previewFormula, askInFormula, evaluateFormula };
