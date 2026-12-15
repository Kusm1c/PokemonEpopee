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

/** The colour of each type, as on its icon (static/css/images/types2), and whether the name on it is dark. */
const TYPE_COLORS = {
    Normal: ["#919aa2"], Fighting: ["#ce416b"], Flying: ["#8fa9de"], Poison: ["#aa6bc8"], Ground: ["#d97845"],
    Rock: ["#c5b78c", true], Bug: ["#91c12f"], Ghost: ["#5269ad"], Steel: ["#5a8ea2"], Fire: ["#ff9d55"],
    Water: ["#5090d6"], Grass: ["#63bc5a"], Electric: ["#f4d23c", true], Psychic: ["#fa7179"],
    Ice: ["#73cec0", true], Dragon: ["#0b6dc3"], Dark: ["#5a5465"], Fairy: ["#ec8fe6"]
};

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A type's name on its colour. */
function typeChip(type) {
    const [color = "#68707a", dark = false] = TYPE_COLORS[type] ?? [];
    return `<span class="pe-type-chip${dark ? " pe-type-light" : ""}" style="background: ${color};">${escapeHtml(typeLabel(type))}</span>`;
}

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

/**
 * What a move of this type does to each defending type, from the type chart in use: one
 * block per outcome, each type on its colour. HTML, for the <template> of the tag.
 */
function typeHelp(type) {
    const name = String(type ?? "").trim();
    const chart = CONFIG.PTU.data.typeEffectiveness ?? {};
    if (!chart[name] || name === "Untyped") return null;

    const block = (key, tone, test) => {
        const defenders = Object.keys(chart)
            .filter((defender) => !HIDDEN_TYPES.includes(defender))
            .filter((defender) => test(Number(chart[defender]?.effectiveness?.[name])));
        const title = help(`Type.${key}`);
        if (!defenders.length || !title) return "";
        return `<div class="pe-type-block"><strong class="pe-type-${tone}">${escapeHtml(title)}</strong>`
            + `<div class="pe-type-chips">${defenders.map(typeChip).join("")}</div></div>`;
    };
    const stab = help("Type.Stab");

    return `<div class="pe-type-tip">${[
        block("Strong", "strong", (m) => m > 1),
        block("Weak", "weak", (m) => m > 0 && m < 1),
        block("Immune", "immune", (m) => m === 0),
        stab ? `<div class="pe-type-note">${escapeHtml(stab)}</div>` : ""
    ].join("")}</div>`;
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
