/**
 * Epopee: the display names of the tags of a move. The data stays in English (the code
 * reads it: range.includes("Melee"), keywords...), only what is shown is translated.
 * A token no table knows - already in French ("Puissant", "Soutien"), or homemade - is
 * shown as it is.
 *
 * Words: PTU.Epopee.MoveTags.{Range,Keyword,Frequency}, keyed by tagKey(token).
 */
import { localize } from "../../i18n.js";

/** The abbreviation shown before a move's AC, in every language. */
const PRECISION_ABBR = "PRÉ";

/** "Spirit Surge" -> "spirit-surge". */
function tagKey(token) {
    return String(token ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function lookup(key) {
    const text = localize(key);
    return text === key ? null : text;
}

const word = (table, token) => lookup(`PTU.Epopee.MoveTags.${table}.${tagKey(token)}`);

/**
 * A range or keyword: "Melee", "Range 6", "Close Blast 3", "Target 1", "Recoil 1/3",
 * "Target 1 or Line 3", "8, 1 Target"...
 * @param {string} token
 * @returns {string}
 */
function tagLabel(token) {
    const raw = String(token ?? "").trim();
    if (!raw) return "";

    for (const [separator, joiner] of [[/\s*,\s*/, ", "], [/\s+or\s+/i, ` ${lookup("PTU.Epopee.MoveTags.Or") ?? "or"} `]]) {
        const parts = raw.split(separator);
        if (parts.length > 1) return parts.map(tagLabel).join(joiner);
    }

    // A bare number is a range in metres.
    if (/^\d+$/.test(raw)) return localize("PTU.Epopee.ItemList.Range", { range: raw });

    const counted = /^(\d+)\s+targets?$/i.exec(raw) ?? /^targets?\s+(\d+)$/i.exec(raw);
    if (counted) {
        const key = `PTU.Epopee.MoveTags.${Number(counted[1]) > 1 ? "Targets" : "Target"}`;
        return lookup(key) ? localize(key, { n: counted[1] }) : raw;
    }

    const exact = word("Range", raw) ?? word("Keyword", raw);
    if (exact) return exact;

    // "Burst 1", "Recoil 1/3": the word, then its number.
    const numbered = /^(.*?)\s+(\d+(?:\/\d+)?)$/.exec(raw);
    if (numbered) {
        const name = word("Range", numbered[1]) ?? word("Keyword", numbered[1]);
        if (name) return `${name} ${numbered[2]}`;
    }
    return raw;
}

/** "Fire" -> "Feu". */
function typeLabel(type) {
    const raw = String(type ?? "").trim();
    return raw ? lookup(`PTU.Type.${raw.toLowerCase()}`) ?? raw : "";
}

/** "Physical" -> "Physique". */
function categoryLabel(category) {
    const raw = String(category ?? "").trim();
    return raw ? lookup(`PTU.Move.Category.${raw}`) ?? raw : "";
}

/**
 * "At-Will", "EOT", "Scene x2", "Daily x3 - Standard Action", "1/tour"...
 * @param {string} frequency
 * @param {{count?: boolean}} [options] count: false leaves the "x2" out (a tag that shows
 *                                      the uses left says it already)
 * @returns {string}
 */
function frequencyLabel(frequency, { count = true } = {}) {
    const [head, ...rest] = String(frequency ?? "").split(" - ").map((s) => s.trim());
    const match = /^(.*?)(?:\s*x\s*(\d+))?$/i.exec(head ?? "");
    const name = word("Frequency", match[1]);
    let label = head ?? "";
    if (name) label = count && Number(match[2]) > 1 ? `${name} x${match[2]}` : name;
    // The action it takes: informative only, and "Standard Action" is the default.
    const actions = rest
        .filter((action) => tagKey(action) !== "standard-action")
        .map((action) => word("Frequency", action) ?? action);
    return [label, ...actions].join(" - ");
}

export { PRECISION_ABBR, tagKey, tagLabel, typeLabel, categoryLabel, frequencyLabel };
