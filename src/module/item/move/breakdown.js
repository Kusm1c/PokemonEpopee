/**
 * Epopee: the pure parts of the sheet's roll preview (preview.js): the bounds of a dice
 * formula, how a bonus is coloured, and what the rules logged on a value. No Foundry
 * globals, so a test can run it.
 */

/** Selectors every roll has: a bonus on one of them, unconditional, helps every move. */
const GENERIC_SELECTORS = new Set([
    "all", "attack", "attack-roll", "damage", "damage-roll", "damage-base", "damage-dice", "crit-range"
]);

/**
 * The lowest and highest results of "2d6 - 1d4 + 31".
 * @param {string} formula
 * @returns {{min: number, max: number}}
 */
function diceRange(formula) {
    let min = 0;
    let max = 0;
    for (const [, sign, count, faces] of String(formula ?? "").replace(/\s+/g, "").matchAll(/([+-]?)(\d+)(?:d(\d+))?/g)) {
        const n = Number(count);
        const low = n;
        const high = faces ? n * Number(faces) : n;
        if (sign === "-") {
            min -= high;
            max -= low;
        } else {
            min += low;
            max += high;
        }
    }
    return { min, max };
}

/**
 * "2d6", ["+2d4", "-1d6"], 31 -> "2d6 + 2d4 - 1d6 + 31". A dice part may hold several
 * terms ("2d6+4").
 */
function joinFormula(dice, parts = [], flat = 0) {
    let formula = String(dice ?? "");
    for (const part of [...parts, flat ? String(flat) : ""]) {
        const term = String(part ?? "").replace(/\s+/g, "");
        if (!term) continue;
        formula += /^[+-]/.test(term) ? term : `+${term}`;
    }
    return formula.replace(/^\+/, "").replace(/([+-])/g, " $1 ").trim();
}

/**
 * Is a modifier about a kind of move (a tag, a type, one move...) rather than every move?
 * @param {{selector?: string, predicate?: unknown}} modifier
 * @returns {boolean}
 */
function isSpecificSource(modifier) {
    if (modifier?.selector && !GENERIC_SELECTORS.has(modifier.selector)) return true;
    const predicate = JSON.stringify([...(modifier?.predicate ?? [])]);
    return /"(move|item|attack):|"(melee|ranged|self)-attack"/.test(predicate);
}

/** A modifier whose predicate reads the target: unknown until one is chosen. */
function needsTarget(modifier) {
    return /"target:/.test(JSON.stringify([...(modifier?.predicate ?? [])]));
}

/** "kind" (blue) wins over "all" (green); null when nothing raises the value. */
function combineTones(tones) {
    if (tones.includes("kind")) return "kind";
    return tones.includes("all") ? "all" : null;
}

/**
 * What the ActiveEffectLike rules added to a value (`actor.system.changes`).
 * @param {object} changes
 * @param {(path: string) => boolean} test which paths
 * @returns {{source: string, value: number, path: string}[]}
 */
function loggedChanges(changes, test) {
    const rows = [];
    for (const [path, entries] of Object.entries(changes ?? {})) {
        if (!test(path)) continue;
        for (const entry of Object.values(entries ?? {})) {
            const number = Number(entry?.value);
            if (!["add", "subtract", "remove"].includes(entry?.mode) || !Number.isFinite(number) || number === 0) continue;
            rows.push({ source: entry.source, value: entry.mode === "add" ? number : -number, path });
        }
    }
    return rows;
}

/** 3 -> "+3", -2 -> "-2", 0 -> "+0". */
function signed(value) {
    return `${Number(value) >= 0 ? "+" : ""}${value}`;
}

export { GENERIC_SELECTORS, diceRange, joinFormula, isSpecificSource, needsTarget, combineTones, loggedChanges, signed };
