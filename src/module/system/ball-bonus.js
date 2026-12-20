/**
 * Epopee: the capture bonuses of a Poké Ball, as data (`system.ball`), so a new Ball can be
 * written from its item sheet without any rule element.
 *
 *   system.ball = {
 *     bonuses: [{ type, value, arg, text, manual }],
 *     capture: { loyalty, heal, moment },   // what happens to the Pokémon once caught
 *     theme: "",                            // sheet background, "" = from the Ball's name
 *     craft: ""                             // craft cost, quoted under the effect text
 *   }
 *
 * A bonus does not add to the Ball's base modifier: it shares its stack key, so the best of
 * the two counts (actor/modifiers.js).
 *
 * Pure module - no Foundry globals - so it can be exercised from a test script.
 */

/**
 * `arg`: what the condition needs ("none", "types", "condition", "capability", "number",
 * "weather", "text"). `scaled`: the value is a step, multiplied by what is measured, so
 * there is nothing to tick by hand.
 */
const BONUS_TYPES = {
    "manual": { arg: "none" },
    "target-type": { arg: "types" },
    "target-condition": { arg: "condition" },
    "target-capability": { arg: "capability" },
    "species-in-party": { arg: "none" },
    "first-round": { arg: "none" },
    "per-round": { arg: "none", scaled: true },
    "per-weight-class": { arg: "none", scaled: true },
    "per-level-gap": { arg: "number", scaled: true, defaultArg: 10 },
    "target-level-max": { arg: "number" },
    "target-movement-min": { arg: "number" },
    "weather": { arg: "weather" },
    "roll-option": { arg: "text" }
};

/** Aptitude slugs that mean the same thing (PTR's Underdog is Epopee's Aspirant). */
const CAPABILITY_SYNONYMS = [["underdog", "aspirant"]];

/** The four Balls of variable value shipped before `system.ball`: owned copies keep working. */
const LEGACY_BONUSES = {
    "rapide-ball": [{ type: "first-round", value: 25 }],
    "chrono-ball": [{ type: "per-round", value: 3 }],
    "masse-ball": [{ type: "per-weight-class", value: 5 }],
    "niveau-ball": [{ type: "per-level-gap", value: 10, arg: 10 }]
};

/** Form updates can leave an array as an index-keyed object. */
function toList(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    return value && typeof value === "object" ? Object.values(value).filter(Boolean) : [];
}

/** The bonuses of a Ball: its list, else (no list at all) those of its old slug. */
function ballBonuses(system, slug) {
    if (system?.ball?.bonuses !== undefined) return toList(system.ball.bonuses);
    return Object.hasOwn(LEGACY_BONUSES, slug ?? "") ? LEGACY_BONUSES[slug] : [];
}

/** Lower case, no accents, words joined by dashes. */
function key(text) {
    return String(text ?? "")
        .normalize("NFD").replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9:+]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function list(arg) {
    return (Array.isArray(arg) ? arg : String(arg ?? "").split(",")).map(key).filter(Boolean);
}

/**
 * @param {object} bonus one entry of `system.ball.bonuses`
 * @param {object} [facts] what is known of the target and the table
 * @returns {{met: boolean, value: number}} `value` is what the bonus is worth if it applies
 */
function evaluateBonus(bonus, {
    types = [], conditions = [], capabilities = [], speciesInParty = false, round = 0,
    weightClass = 0, targetLevel = 0, allyLevel = 0, movement = 0, weather = "", options = []
} = {}) {
    const value = Number(bonus?.value) || 0;
    const number = Number(bonus?.arg) || 0;
    const wanted = list(bonus?.arg);
    const has = (values) => {
        const known = new Set([...values].map(key));
        return wanted.some(w => known.has(w));
    };
    const yes = (met) => ({ met: !!met, value });
    const scaled = (steps) => ({ met: steps > 0 && value !== 0, value: Math.max(0, steps) * value });

    switch (bonus?.type) {
        case "target-type": return yes(has(types));
        case "target-condition": return yes(has(conditions));
        case "target-capability": {
            const known = new Set([...capabilities].map(key));
            for (const synonyms of CAPABILITY_SYNONYMS) {
                if (synonyms.some(s => known.has(s))) synonyms.forEach(s => known.add(s));
            }
            return yes(wanted.some(w => known.has(w)));
        }
        case "species-in-party": return yes(speciesInParty);
        // Outside combat (round 0) or during the first round.
        case "first-round": return yes(round <= 1);
        case "per-round": return scaled(round - 1);
        case "per-weight-class": return scaled(weightClass);
        case "per-level-gap": return scaled(Math.floor(Math.max(0, allyLevel - targetLevel) / (number > 0 ? number : 10)));
        case "target-level-max": return yes(number > 0 && targetLevel <= number);
        case "target-movement-min": return yes(number > 0 && movement >= number);
        // Several weathers may be in play (Climate Control): any of them counts.
        case "weather": {
            const active = [].concat(weather ?? []).filter(Boolean);
            return yes(active.length > 0 && has(active));
        }
        case "roll-option": {
            const option = String(bonus.arg ?? "").trim();
            return yes(option && new Set(options).has(option));
        }
        default: return { met: false, value };
    }
}

/**
 * The lines a Ball adds to the capture roll: those that apply, and those the thrower may
 * tick by hand (`manual`).
 * @returns {Array<{bonus: object, value: number, manual: boolean}>}
 */
function ballBonusLines(bonuses, facts) {
    const lines = [];
    for (const bonus of toList(bonuses)) {
        const { met, value } = evaluateBonus(bonus, facts);
        if (value === 0) continue;
        if (met) lines.push({ bonus, value, manual: false });
        else if (bonus.type === "manual" || (bonus.manual && !BONUS_TYPES[bonus.type]?.scaled)) {
            lines.push({ bonus, value, manual: true });
        }
    }
    return lines;
}

/* -------------------------------------------- */
/*  Effect text                                 */
/* -------------------------------------------- */

const signed = (n) => (n < 0 ? `${n}` : `+${n}`);

const escape = (text) => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const oneOf = (words) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} ou ${words.at(-1)}` : words[0] ?? "…");

/**
 * The French wording of a bonus's condition. A `text` written by the author wins.
 * @param {object} bonus
 * @param {(kind: string, slug: string) => string} name display name of a type, condition or weather
 */
function conditionText(bonus, name = (_kind, slug) => slug) {
    const text = String(bonus.text ?? "").trim();
    if (text) return text;
    const names = (kind) => list(bonus.arg).map(slug => name(kind, slug));
    switch (bonus.type) {
        case "target-type": return `sur un Pokémon de type ${oneOf(names("type"))}`;
        case "target-condition": return `sur un Pokémon subissant ${oneOf(names("condition"))}`;
        case "target-capability": return `sur un Pokémon ayant l’Aptitude ${String(bonus.arg ?? "").trim() || "…"}`;
        case "species-in-party": return "sur un Pokémon déjà dans votre équipe ou dans celle d’autres personnages joueurs";
        case "first-round": return "hors combat ou lors de la première Manche d’un combat";
        case "target-level-max": return `sur un Pokémon de niveau ${Number(bonus.arg) || "…"} ou moins`;
        case "target-movement-min": return `sur un Pokémon ayant un déplacement de ${Number(bonus.arg) || "…"} ou plus`;
        case "weather": return `par le temps suivant : ${oneOf(names("weather"))}`;
        default: return "dans les conditions prévues";
    }
}

function scaledText(bonus) {
    const value = `${signed(Number(bonus.value) || 0)} au jet de capture`;
    switch (bonus.type) {
        case "per-round": return `${value} par Manche de combat passée`;
        case "per-weight-class": return `${value} par catégorie de poids du Pokémon`;
        case "per-level-gap": return `${value} par tranche de ${Number(bonus.arg) || 10} niveaux d’écart entre le Pokémon et votre allié Pokémon de plus haut niveau sur le terrain`;
        default: return value;
    }
}

/**
 * The effect of a Ball as written under its name: modifier, bonuses, what the capture does,
 * then the craft cost as a quote.
 */
function ballEffectHtml({ modifier = 0, bonuses = [], capture = {}, craft = "", intro = "", name } = {}) {
    const sentences = [];
    let first = `${signed(Number(modifier) || 0)} au jet de capture`;
    for (const bonus of toList(bonuses)) {
        const replaces = Number(bonus.value) > Number(modifier) ? " à la place" : "";
        if (BONUS_TYPES[bonus.type]?.scaled) first += ` ; ${replaces ? "à la place, " : ""}${scaledText(bonus)}`;
        else first += ` ; ${signed(Number(bonus.value) || 0)}${replaces} ${conditionText(bonus, name)}`;
    }
    sentences.push(`${first}.`);

    const loyalty = Number(capture.loyalty) || 0;
    if (loyalty) sentences.push(`Le Pokémon capturé gagne immédiatement ${signed(loyalty)} Loyauté.`);
    if (capture.heal) sentences.push("Le Pokémon capturé est entièrement soigné.");
    if (capture.moment) sentences.push("La Capture est un Moment d’Éclat.");

    const lead = String(intro).trim();
    const paragraph = [lead, ...sentences].filter(Boolean).map(escape).join(" ");
    const quote = String(craft).trim()
        ? `<blockquote>${String(craft).trim().split(/\r?\n/).map(line => `<p>${escape(line)}</p>`).join("")}</blockquote>`
        : "";
    return `<p>${paragraph}</p>${quote}`;
}

export { BONUS_TYPES, LEGACY_BONUSES, ballBonusLines, ballBonuses, ballEffectHtml, conditionText, evaluateBonus, toList };
