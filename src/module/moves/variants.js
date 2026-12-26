/**
 * Epopee: the variants of a move (MoveVariant rule). When the move is used, the player picks what it
 * is this time - Physical or Special, its type, another Damage Base - and the roll, its card and its
 * damage follow that variant. Nothing is written on the move.
 *
 * A picked variant travels as a roll option, `move:variant:<rule>:<choice>`, on the attack card and
 * the damage card: `withVariant` rebuilds the same variant from it.
 *
 * The first part is pure, tested by scripts/test-move-rules.mjs.
 */
import { localize } from "../i18n.js";
import { PTUPredicate } from "../system/predication.js";

const PREFIX = "move:variant:";

const TYPES = ["Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"];

/** Lists ready to use in the rule editor. */
const PRESETS = ["category", "type", "user-type", "weather", "terrain"];

const WEATHER_TYPES = { sunny: "Fire", rainy: "Water", snowstorm: "Ice", sandstorm: "Rock", mist: "Psychic" };
const TERRAIN_TYPES = { electric: "Electric", grassy: "Grass", misty: "Fairy", psychic: "Psychic" };

/** What a choice can change on the move, besides its label. */
const CHANGES = ["type", "category", "damageBase", "ac", "range", "frequency"];

const slug = (text) => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const typeChoice = (type, extra = {}) => ({ value: slug(type), label: `PTU.Type.${type.toLowerCase()}`, type, ...extra });

/**
 * The choices of a rule, a preset spelled out.
 * @param {{choices: string|object[]}} rule
 * @param {{userTypes?: string[], active?: string[]}} [context] the user's types ; the keys of the weathers and terrains in play
 */
function choicesOf(rule, { userTypes = [], active = [] } = {}) {
    const { choices } = rule;
    if (Array.isArray(choices)) {
        return choices.filter((c) => c && typeof c === "object").map((c, i) => ({ ...c, value: slug(c.value || c.label) || `choice-${i + 1}` }));
    }
    switch (choices) {
        case "category": return ["Physical", "Special"].map((category) => ({ value: slug(category), label: `PTU.Epopee.MoveRules.Category.${category}`, category }));
        case "type": return TYPES.map((type) => typeChoice(type));
        case "user-type": return userTypes.map((type) => typeChoice(type));
        // Only what is in play: a move with nothing to follow stays as it is.
        case "weather":
        case "terrain": {
            const table = choices === "weather" ? WEATHER_TYPES : TERRAIN_TYPES;
            const extra = rule.damageBase ? { damageBase: rule.damageBase } : {};
            return Object.entries(table).filter(([key]) => active.includes(key)).map(([, type]) => typeChoice(type, extra));
        }
        default: return [];
    }
}

/** The name of a rule in the options of a roll: its slug, or its place on the item ("<talent>-0" on a Talent). */
const ruleKey = (rule, index) => slug(rule.slug) || `r${index}`;

/** The `system` changes of a choice. */
function changesOf(choice) {
    return Object.fromEntries(CHANGES.filter((key) => choice[key] !== undefined && choice[key] !== null && choice[key] !== "").map((key) => [key, choice[key]]));
}

/** The variants named in a roll's options: [{key, value}]. */
function pickedIn(options) {
    return [...(options ?? [])].filter((o) => typeof o === "string" && o.startsWith(PREFIX)).map((option) => {
        const [key, ...rest] = option.slice(PREFIX.length).split(":");
        return { key, value: rest.join(":"), option };
    });
}

/* -------------------------------------------- */
/*  Foundry side                                 */
/* -------------------------------------------- */

/**
 * The MoveVariant rules of a move that are switched on, with their place on it ; then those its user's
 * Talents bring to every move that passes their predicate (Peau Gelée: a Normal move becomes Ice).
 */
function variantRules(move) {
    const own = (move?.system?.rules ?? []).map((rule, index) => ({ rule, index }));
    const carried = (move?.actor?.rules ?? []).filter((rule) => rule?.item && rule.item.type !== "move")
        .map((rule) => ({ rule, index: `${rule.item.slug}-${rule.sourceIndex ?? 0}` }));
    return [...own, ...carried].filter(({ rule }) => rule?.key === "MoveVariant" && !rule.ignored);
}

async function variantContext(actor) {
    const { globalEffects, definitionOf } = await import("../environment/global-effects.js");
    return { userTypes: actor?.types ?? [], active: globalEffects().map((e) => definitionOf(e)?.key).filter(Boolean) };
}

function passes(predicate, options) {
    if (!predicate || (Array.isArray(predicate) && !predicate.length) || (typeof predicate === "object" && !Array.isArray(predicate) && !Object.keys(predicate).length)) return true;
    return new PTUPredicate(...[predicate].flat()).test(options);
}

/** A copy of the move with these choices: same id, same rules, never saved. */
function buildVariant(move, picks) {
    if (!picks.length) return move;
    const system = Object.assign({}, ...picks.map((p) => changesOf(p.choice)));
    const variant = move.clone({ system }, { keepId: true });
    variant.variantOptions = picks.map((p) => `${PREFIX}${p.key}:${p.choice.value}`);
    variant.variantStat = picks.map((p) => p.choice.attackStat).find(Boolean) ?? null;
    variant.variantDefense = picks.map((p) => p.choice.defenseStat).find(Boolean) ?? null;
    variant.variantLabels = picks.map((p) => localize(p.choice.label || p.choice.value));
    return variant;
}

/**
 * The same move, as the options of a roll say it was used. Synchronous: a card rebuilds it to render.
 * @param {object} move @param {Iterable<string>} options
 */
function withVariant(move, options) {
    if (!move || move.variantOptions) return move;
    const picked = pickedIn(options);
    if (!picked.length) return move;
    const picks = [];
    for (const { rule, index } of variantRules(move)) {
        const key = ruleKey(rule, index);
        const pick = picked.find((p) => p.key === key);
        if (!pick) continue;
        // A preset that follows the weather is read from the option, not from the weather of now.
        const all = Array.isArray(rule.choices) ? choicesOf(rule)
            : rule.choices === "category" ? choicesOf(rule)
            : TYPES.map((type) => typeChoice(type, rule.damageBase && ["weather", "terrain"].includes(rule.choices) ? { damageBase: rule.damageBase } : {}));
        const choice = all.find((c) => c.value === pick.value);
        if (choice) picks.push({ key, choice });
    }
    return buildVariant(move, picks);
}

/** Ask which variant. @returns {Promise<object|null>} the choice, `{}` for "as it is", null if closed */
async function askVariant(move, rule, choices) {
    const escape = foundry.utils.escapeHTML ?? Handlebars.escapeExpression;
    const buttons = choices.map((choice) => ({ action: choice.value, label: localize(choice.label || choice.value), callback: () => choice }));
    if (rule.optional) buttons.push({ action: "unchanged", label: localize("PTU.Epopee.MoveRules.Unchanged"), callback: () => ({}) });
    const label = rule.label && rule.label !== move.name ? localize(rule.label) : localize("PTU.Epopee.MoveRules.VariantPrompt");
    return await foundry.applications.api.DialogV2.wait({
        window: { title: move.name, icon: "fas fa-code-branch" },
        classes: ["pe-move-variant"],
        position: { width: choices.length > 6 ? 520 : 400 },
        content: `<p>${escape(label)}</p>`,
        buttons,
        rejectClose: false
    }).catch(() => null) ?? null;
}

/**
 * The move as it is used this time: asks what has to be asked.
 * @param {object} move an owned move
 * @param {object} [options]
 * @param {string[]} [options.rollOptions] what the choices' predicates are tested against
 * @returns {Promise<object|null>} the move itself, a variant of it, or null if the player closed the window
 */
async function chooseVariant(move, { rollOptions = [] } = {}) {
    const rules = variantRules(move);
    if (!rules.length || move.variantOptions) return move;
    const context = await variantContext(move.actor);
    const { situationOptions } = await import("./situation.js");
    const options = new Set([...rollOptions, ...situationOptions(move.actor)]);
    const picks = [];
    for (const { rule, index } of rules) {
        if (!passes(rule.predicate, options)) continue;
        const choices = choicesOf(rule, context).filter((c) => passes(c.predicate, options));
        if (!choices.length) continue;

        // Settled once and for all on this copy (Puissance Cachée), or by the situation.
        const settled = rule.selection ? choices.find((c) => c.value === slug(rule.selection)) : null;
        const automatic = rule.auto || ["weather", "terrain"].includes(rule.choices);
        const choice = settled ?? (rule.random ? choices[Math.floor(CONFIG.Dice.randomUniform() * choices.length)] : automatic ? choices[0] : choices.length === 1 && !rule.optional ? choices[0] : await askVariant(move, rule, choices));
        if (!choice) return null;
        if (!choice.value) continue;
        if (rule.remember && !settled) await rememberChoice(move, index, choice.value);
        picks.push({ key: ruleKey(rule, index), choice });
    }
    return buildVariant(move, picks);
}

/** `remember`: the first pick is written on the copy, and never asked again. */
async function rememberChoice(move, index, value) {
    const item = move.actor?.items.get(move.id);
    if (!item?.isOwner || typeof index !== "number") return;
    const rules = item.toObject().system.rules;
    if (rules[index]?.key !== "MoveVariant") return;
    rules[index].selection = value;
    await item.update({ "system.rules": rules });
}

export { PREFIX, PRESETS, TYPES, CHANGES, slug, choicesOf, changesOf, ruleKey, pickedIn, variantRules, withVariant, chooseVariant };
