/**
 * Epopee: what each tag of a move means, for the tooltips (PTU.Epopee.TagHelp). Like the
 * labels, the tags are read in English or French and explained in the player's language.
 * A tag no table knows has no tooltip (null).
 */
import { localize } from "../../i18n.js";
import { tagWordKey } from "../../keywords/index.js";
import { parseTag } from "../../keywords/tags.js";
import { usageState } from "../../usage/frequency.js";
import { frequencyKey, frequencyParts, typeLabel } from "./labels.js";
import { moveAc } from "./accuracy.js";

/** Types left out of the match-ups: not types of their own, or homebrew. */
const HIDDEN_TYPES = ["Untyped", "Nuclear", "Shadow"];

function help(path, data) {
    const key = `PTU.Epopee.TagHelp.${path}`;
    const text = localize(key, data);
    return text === key ? null : text;
}

const sentences = (parts) => parts.filter(Boolean).join(" ") || null;

/** A range or keyword, or a comma list of them. */
function tagHelp(token) {
    const raw = String(token ?? "").trim();
    if (!raw) return null;
    if (raw.includes(",")) return sentences(raw.split(",").map(tagHelp));

    const parsed = parseTag(raw);
    switch (parsed.kind) {
        case "none":
            return help("Range.none");
        case "distance":
            return help("Range.range", { n: parsed.n });
        case "target":
            return help(Number(parsed.n) > 1 ? "Targets" : "Target", { n: parsed.n });
        case "or":
            return sentences(parsed.alternatives.map((part) => tagHelp(part.raw)));
        case "tag": {
            const data = { n: parsed.n ?? "" };
            return help(`Range.${parsed.key}`, data) ?? help(`Keyword.${parsed.key}`, data);
        }
        default:
            return null;
    }
}

/**
 * @param {string} frequency "Scene x2 - Free Action"
 * @param {number|null} [spent] uses already spent; null when nobody owns the move
 */
function frequencyHelp(frequency, spent = null) {
    const raw = String(frequency ?? "").trim();
    if (!raw) return null;
    const [head, ...actions] = frequencyParts(raw);

    const state = usageState(head, spent ?? 0);
    let first;
    if (!state.unlimited) {
        first = sentences([
            help(`Frequency.${state.period}`, { max: state.max }),
            spent !== null && state.period !== "eot"
                ? help("Frequency.left", { remaining: state.remaining, max: state.max })?.trim()
                : null
        ]);
    } else {
        // Anything else the counter does not read ("See Text", "1 AP – Special").
        const key = frequencyKey(head);
        const known = ["at-will", "static", "free-action", "full-action", "movement-action", "trainer-action",
            "pokemon-action", "trainer-or-pokemon-action", "command-action"];
        first = help(`Frequency.${known.includes(key) ? key : "special"}`);
    }

    const rest = actions
        .flatMap((action) => action.split(/\s*[+,]\s*/))
        .map(frequencyKey)
        .map((key) => help(`Frequency.${key}`));
    return sentences([first, ...rest]);
}

/** The type, and what it does to each defending type, from the type chart in use. */
function typeHelp(type) {
    const name = String(type ?? "").trim();
    if (!name) return null;
    const chart = CONFIG.PTU.data.typeEffectiveness ?? {};
    const intro = help("Type.Intro", { type: typeLabel(name) });
    if (!chart[name] || name === "Untyped") return intro;

    const matching = (test) => Object.keys(chart)
        .filter((defender) => !HIDDEN_TYPES.includes(defender))
        .filter((defender) => test(Number(chart[defender]?.effectiveness?.[name])))
        .map(typeLabel)
        .join(", ");
    const line = (key, list) => (list ? help(`Type.${key}`, { list }) : null);

    return sentences([
        intro,
        line("Strong", matching((m) => m > 1)),
        line("Weak", matching((m) => m > 0 && m < 1)),
        line("Immune", matching((m) => m === 0)),
        help("Type.Stab")
    ]);
}

const categoryHelp = (category) => (category ? help(`Category.${String(category).toLowerCase()}`) : null);

/** The Damage Base tag of a move whose roll cannot be previewed (no owner). */
function dbHelp(db) {
    const dice = CONFIG.PTU.data.dbData?.[db];
    return help(dice ? "Db" : "DbUnknown", { db, dice });
}

/** The PRÉ tag of a move whose roll cannot be previewed (no owner). */
function accuracyHelp(ac) {
    const value = moveAc(ac);
    return value === null ? null : help("Accuracy", { ac: value });
}

function contestHelp(contest) {
    const key = tagWordKey("Contest", String(contest ?? "").split(/\s+-\s+/)[0]);
    return key ? help(`Contest.${key}`) : null;
}

/** The tags of a chat card: {slug, value} (see PTUItem#sendToChat and AttackRoll). */
function chatTagHelp(slug, value) {
    switch (slug) {
        case "frequency": return frequencyHelp(value);
        case "db": return dbHelp(parseInt(value));
        case "effect": return String(value ?? "") || null;
        default: return tagHelp(value);
    }
}

export { tagHelp, frequencyHelp, typeHelp, categoryHelp, dbHelp, accuracyHelp, contestHelp, chatTagHelp };
