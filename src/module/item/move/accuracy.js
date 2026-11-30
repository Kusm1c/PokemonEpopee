/**
 * Epopee: a move's AC, read once for the sheet, the roll options and the accuracy check.
 *
 * A move with no AC makes no accuracy check and cannot miss: "--", "None", "See Effect"...
 * and a blank field. `Number("")` is 0, so a blank AC used to read as AC 0 - a check
 * against the target's Évasion (ÉVA) that could miss (Tachyon Cutter "cannot miss").
 *
 * Pure module, so a test can run it.
 *
 * @param {unknown} ac `system.ac`
 * @returns {number|null} the AC, or null for no accuracy check
 */
function moveAc(ac) {
    if (ac === null || ac === undefined) return null;
    if (typeof ac === "string" && ac.trim() === "") return null;
    const value = Number(ac);
    return Number.isFinite(value) ? value : null;
}

export { moveAc };
