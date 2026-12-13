/**
 * Epopee, schema 0.124: the capture check is now "the higher the better" (system/capture.js).
 * Everything written for PTR's "roll under" check changes sign: the modifier of a Poke
 * Ball and the FlatModifiers of the capture roll and of the capture difficulty.
 *
 * Pure module - no Foundry globals - shared by Migration124Capture and its tests.
 */

const CAPTURE_SCHEMA_VERSION = 0.124;

const CAPTURE_SELECTOR = /(^|-)capture-(roll|check|dc)$/;

/** Capture Expert: PTR's AC 4 -> 3 on a throw was +1 on the d20, +5 on the d100. */
const CAPTURE_EXPERT_ID = "AlaVe40v8FCAz0yc";

/** The opposite of a rule's value: a number, a formula or bracketed values. */
function flipValue(value) {
    if (typeof value === "number") return value === 0 ? 0 : -value;
    if (typeof value === "string") {
        const text = value.trim();
        if (text !== "" && Number.isFinite(Number(text))) return flipValue(Number(text));
        // "x * -2" reads better as "x * 2" than wrapped in "-1 * (...)".
        if (/\*\s*-\s*\d+(\.\d+)?$/.test(text)) return text.replace(/\*\s*-\s*(\d+(\.\d+)?)$/, "* $1");
        return `-1 * (${text})`;
    }
    if (Array.isArray(value?.brackets)) {
        return { ...value, brackets: value.brackets.map((b) => ({ ...b, value: flipValue(b.value) })) };
    }
    return value;
}

/** A FlatModifier that only feeds the capture check. */
function isCaptureRule(rule) {
    if (rule?.key !== "FlatModifier") return false;
    const selectors = [rule.selectors ?? rule.selector ?? []].flat();
    return selectors.length > 0 && selectors.every((s) => CAPTURE_SELECTOR.test(String(s)));
}

/**
 * Bring an item's source to the new convention, in place.
 * @param {object} item item source
 * @param {string} sourceId id of the compendium document it was copied from, or its own
 */
function convertCaptureItem(item, sourceId = item?._id) {
    const system = item?.system;
    if (!system || (Number(system.schema?.version) || 0) >= CAPTURE_SCHEMA_VERSION) return;

    if (system.subtype === "pokeball") {
        const modifier = Number(system.modifier);
        if (Number.isFinite(modifier) && modifier !== 0) system.modifier = -modifier;
    }

    for (const rule of system.rules ?? []) {
        if (isCaptureRule(rule)) rule.value = flipValue(rule.value);
        else if (sourceId === CAPTURE_EXPERT_ID && rule.key === "FlatModifier"
            && [rule.selectors].flat().includes("pokeball-throw") && Number(rule.value) === 1) {
            rule.value = 5;
        }
    }
}

export { CAPTURE_SCHEMA_VERSION, flipValue, isCaptureRule, convertCaptureItem };
