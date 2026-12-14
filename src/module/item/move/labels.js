/**
 * Epopee: the display names of the tags of a move. The data may be written in English or
 * in French (see keywords/tags.js); it is shown in the player's language. A token no table
 * knows - homemade - is shown as it is.
 *
 * Words: PTU.Epopee.MoveTags.{Range,Keyword,Frequency,Contest,Appeal}.
 */
import { localize } from "../../i18n.js";
import { tagWordKey } from "../../keywords/index.js";
import { parseTag, legacyKey } from "../../keywords/tags.js";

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
 * "Target 1 or Line 3", "8, 1 Target"... written in English or in French.
 * @param {string} token
 * @returns {string}
 */
function tagLabel(token) {
    const raw = String(token ?? "").trim();
    if (!raw) return "";
    if (raw.includes(",")) return raw.split(",").map(tagLabel).filter(Boolean).join(", ");

    const parsed = parseTag(raw);
    switch (parsed.kind) {
        // A bare number is a range in metres.
        case "distance":
            return localize("PTU.Epopee.ItemList.Range", { range: parsed.n });
        case "target": {
            const key = `PTU.Epopee.MoveTags.${Number(parsed.n) > 1 ? "Targets" : "Target"}`;
            return lookup(key) ? localize(key, { n: parsed.n }) : raw;
        }
        case "or":
            return parsed.alternatives.map((part) => tagLabel(part.raw))
                .join(` ${lookup("PTU.Epopee.MoveTags.Or") ?? "or"} `);
        case "tag": {
            const name = word("Range", parsed.key) ?? word("Keyword", parsed.key);
            if (!name) return raw;
            return parsed.n ? `${name} ${parsed.n}` : name;
        }
        default:
            return raw;
    }
}

/** The key of a frequency or action word, in either language: "Scène" -> "scene". */
function frequencyKey(token) {
    const key = tagKey(token);
    if (key === "passif" || key === "passive") return "static";
    return legacyKey(token) ?? tagWordKey("Frequency", token) ?? key;
}

/** The actions a move takes unless it says otherwise: not repeated on its tags. */
const DEFAULT_ACTIONS = ["pokemon-action", "trainer-action", "trainer-or-pokemon-action"];

/** "Scene x2 - Free Action" -> ["Scene x2", "Free Action"], whichever dash is used. */
const frequencyParts = (frequency) => String(frequency ?? "").trim().split(/\s+[-–—]\s+/).map((s) => s.trim());

/** One action part of a frequency: "Free Action", "Full Action, Interrupt". */
function actionLabel(part) {
    return part.split(/(\s*[+,]\s*)/)
        .map((piece, index) => (index % 2 ? piece : word("Frequency", frequencyKey(piece)) ?? word("Keyword", piece) ?? piece))
        .join("");
}

/** "Tough - Steady Performance" -> "Robustesse - Performance régulière". */
function contestLabel(contest) {
    const raw = String(contest ?? "").trim();
    if (!raw || /^-+$/.test(raw)) return "";
    return raw.split(/\s+-\s+/)
        .map((part, index) => {
            const table = index === 0 ? "Contest" : "Appeal";
            const key = tagWordKey(table, part);
            return (key && word(table, key)) ?? part;
        })
        .join(" - ");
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
 * "At-Will", "EOT", "Scene x2", "Daily x3 - Free Action", "1/tour"...
 * @param {string} frequency
 * @param {object} [options]
 * @param {boolean} [options.count] false leaves the "x2" out (a tag that shows the uses
 *                                  left says it already)
 * @param {boolean} [options.hideDefault] false also says the usual action (Traits, Abilities)
 * @returns {string}
 */
function frequencyLabel(frequency, { count = true, hideDefault = true } = {}) {
    const [head, ...rest] = frequencyParts(frequency);
    const match = /^(.*?)(?:\s*x\s*(\d+))?$/i.exec(head ?? "");
    const name = word("Frequency", frequencyKey(match[1]));
    let label = head ?? "";
    if (name) label = count && Number(match[2]) > 1 ? `${name} x${match[2]}` : name;
    const actions = rest
        .filter((action) => !hideDefault || !DEFAULT_ACTIONS.includes(frequencyKey(action)))
        .map(actionLabel);
    return [label, ...actions].join(" - ");
}

export { PRECISION_ABBR, tagKey, tagLabel, typeLabel, categoryLabel, frequencyKey, frequencyParts, frequencyLabel, contestLabel };
