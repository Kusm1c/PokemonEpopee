/**
 * Epopee: reads the tags of a move written in any language. "1 cible", "Onde 2" and
 * "Portée 6" mean what "1 Target", "Burst 2" and "Range 6" mean.
 *
 * Pure module (the words come from keywords/index.js), so `scripts/test-keywords.mjs`
 * runs it under plain node.
 */
import { keywordKey, normalizeKeyword, tagWordKey } from "./index.js";

/**
 * The English spelling of each range, which is the one the code reads
 * (range.includes("Melee"), roll options "move:range:burst-1"...). Also enough to
 * recognise the English words before the language files are read.
 */
const RANGE_WORDS = {
    "melee": "Melee",
    "range": "Range",
    "self": "Self",
    "field": "Field",
    "burst": "Burst",
    "cone": "Cone",
    "line": "Line",
    "wide-line": "Wide Line",
    "blast": "Blast",
    "close-blast": "Close Blast",
    "clost-blast": "Close Blast",
    "wr": "WR",
    "movement-range": "Movement Range",
    "see-effect": "See Effect",
    "special": "Special",
    "all-adjacent-foes": "All Adjacent Foes",
    "range-focus-rank": "Range [Focus Rank]",
    "hazard": "Hazard"
};

/**
 * Words Epopee no longer uses, still written in the data of existing actors: PTR's actions
 * read as Epopee's, a "Ranged Blast" as a Blast (the range beside it says it is thrown),
 * and the French names that changed.
 */
const LEGACY_WORDS = {
    "standard-action": "trainer-or-pokemon-action",
    "swift-action": "trainer-or-pokemon-action",
    "rapid-action": "trainer-or-pokemon-action",
    "extended-action": "trainer-or-pokemon-action",
    "action-standard": "trainer-or-pokemon-action",
    "action-rapide": "trainer-or-pokemon-action",
    "action-prolongee": "trainer-or-pokemon-action",
    "shift": "movement-action",
    "shift-action": "movement-action",
    "action-shift": "movement-action",
    "action-de-deplacement": "movement-action",
    "action-libre": "free-action",
    "action-complete": "full-action",
    "ranged-blast": "blast",
    "zone-a-distance": "blast",
    "zone": "blast",
    "zone-proche": "close-blast",
    "serment": "pledge",
    "temeraire": "reckless",
    // PTR's "Sharp" was a miswritten "Slice".
    "sharp": "slice",
    "acere": "slice"
};

/** The key a word Epopee dropped stands for, or null. */
function legacyKey(word) {
    const normalized = normalizeKeyword(word);
    return Object.hasOwn(LEGACY_WORDS, normalized) ? LEGACY_WORDS[normalized] : null;
}

/** The key of one word, without its number. */
function wordKey(word) {
    const normalized = normalizeKeyword(word);
    if (!normalized) return null;
    return legacyKey(word) ?? tagWordKey("Tag", word) ?? keywordKey(word) ?? (normalized in RANGE_WORDS ? normalized : null);
}

/**
 * @typedef {object} ParsedTag
 * @property {string} raw
 * @property {"distance"|"target"|"tag"|"or"|"none"|null} kind  null: no listed word
 * @property {string} [key]                   kind "tag"
 * @property {string} [n]                     the number it carries: "6", "1/3"
 * @property {boolean} [numberFirst]          "1 Target" rather than "Target 1"
 * @property {ParsedTag[]} [alternatives]     kind "or": "Burst 1 or Line 6"
 */

/**
 * One tag (no comma in it).
 * @param {string} token
 * @returns {ParsedTag}
 */
function parseTag(token) {
    const raw = String(token ?? "").trim();
    if (/^-+$/.test(raw)) return { raw, kind: "none" };
    // A bare number is a range in metres.
    if (/^\d+$/.test(raw)) return { raw, kind: "distance", n: raw };

    const after = /^(\d+)\s+(?:targets?|cibles?)$/i.exec(raw);
    const before = /^(?:targets?|cibles?)\s+(\d+)$/i.exec(raw);
    if (after || before) return { raw, kind: "target", n: (after ?? before)[1], numberFirst: !!after };

    const exact = wordKey(raw);
    if (exact) return { raw, kind: "tag", key: exact };

    const parts = raw.split(/\s+(?:or|ou)\s+/i);
    if (parts.length > 1) {
        const alternatives = parts.map(parseTag);
        if (alternatives.every((part) => part.kind)) return { raw, kind: "or", alternatives };
    }

    // "Burst 1", "Recoil 1/3": the word, then its number.
    const numbered = /^(.*?)\s+(\d+(?:\/\d+)?)$/.exec(raw);
    const key = numbered ? wordKey(numbered[1]) : null;
    if (key) return { raw, kind: "tag", key, n: numbered[2] };

    return { raw, kind: null };
}

/** A parsed range back in English; anything that is not a range stays as written. */
function canonicalTag(parsed) {
    switch (parsed.kind) {
        case "target": {
            const word = Number(parsed.n) > 1 && parsed.numberFirst ? "Targets" : "Target";
            return parsed.numberFirst ? `${parsed.n} ${word}` : `${word} ${parsed.n}`;
        }
        case "or":
            return parsed.alternatives.map(canonicalTag).join(" or ");
        case "tag": {
            const word = RANGE_WORDS[parsed.key];
            if (!word) return parsed.raw;
            return parsed.n ? `${word} ${parsed.n}` : word;
        }
        default:
            return parsed.raw;
    }
}

/**
 * A whole range line in the words the code reads: "Mêlée, 1 cible" -> "Melee, 1 Target".
 * @param {string} range
 * @returns {string}
 */
function canonicalRange(range) {
    return String(range ?? "")
        .split(",")
        .map((token) => token.trim())
        .filter(Boolean)
        .map((token) => canonicalTag(parseTag(token)))
        .join(", ");
}

export { RANGE_WORDS, parseTag, canonicalRange, legacyKey };
