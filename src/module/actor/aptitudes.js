/**
 * Epopee: the Aptitudes (PTR "Capabilities") as the Pokémon and Trainer sheets show them.
 *
 * - the common Aptitudes (movement, Saut, throwing range, Puissance, Intelligence, Parole humaine), each
 *   with the data of a tooltip shared by all of them (partials/aptitude-tip.hbs);
 * - a Pokémon's size and weight categories, with the same tooltip;
 * - the manual, permanent modifiers of the Mechanics tab (`system.modifiers.capabilities.<key>`).
 *
 * The rule the tooltip states is the system's: an Aptitude is what the character does with no roll and
 * without negotiation. A skill roll means going beyond it, which is out of the ordinary. So each
 * Aptitude names the skill of that roll and gives examples (lang: PTU.Epopee.Aptitudes.Common.<key>).
 *
 * Nothing here changes a value: `_calcCapabilities` (Pokémon) and `calculateTrainerCapabilities`
 * (Trainer) do. This only reads them.
 */
import { localize } from "../i18n.js";

const ROOT = "PTU.Epopee.Aptitudes";

/**
 * The common Aptitudes, in display order.
 * `skills`: the skills whose roll goes beyond the Aptitude. `unit`: the value is a distance in metres.
 * `table`: the table the tooltip highlights the current value in. `scale`: the highest rank the scale
 * of the Aptitude lists (a value past it is still valid, the GM rules on it). `flag`: the Aptitude is
 * either there or not (value 1), with no rank.
 */
const COMMON_APTITUDES = Object.freeze([
    { key: "overland", skills: ["acrobatics"], unit: "m", scale: 20 },
    { key: "swim", skills: ["athletics"], unit: "m", scale: 20 },
    { key: "sky", skills: ["acrobatics"], unit: "m", scale: 20 },
    { key: "levitate", skills: ["acrobatics"], unit: "m", scale: 20 },
    { key: "burrow", skills: ["athletics"], unit: "m", scale: 20 },
    // One Saut for the height and the length: the higher of the two values of the species
    // (`jump`, worked out by Pokémon `_calcCapabilities` and `calculateTrainerCapabilities`).
    { key: "jump", skills: ["acrobatics"], unit: "m", scale: 10 },
    { key: "teleporter", skills: ["focus"], unit: "m" },
    { key: "throwingRange", skills: ["athletics"], unit: "m" },
    { key: "power", skills: ["athletics"], table: "power", scale: 20 },
    { key: "intelligence", skills: ["focus", "guile"], table: "intelligence", scale: 10 },
    // Pokémon only: set on the species sheet (`system.capabilities.humanSpeak`) or by the Mechanics tab.
    { key: "humanSpeak", skills: ["guile"], flag: true }
]);

/**
 * Puissance 1 to 20: the load, in kg, a character of that rank carries on average. Rank 20 is the
 * 4000 lb (1815 kg) the scale has always topped out at; each even rank is a step of the former
 * 10-rank scale (10, 50, 100, 200, 350, 500, 750, 1000, 2500, 4000 lb), the odd ranks sit between them.
 * Rounded, as the former table was.
 */
const POWER_KG = Object.freeze([2, 5, 10, 23, 32, 45, 64, 90, 120, 158, 190, 227, 277, 340, 395, 455, 726, 1135, 1451, 1815]);
/** Intelligence 1 to 10 (names and descriptions: lang `Table.intelligence`). */
const INTELLIGENCE_RANKS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const SIZE_CLASSES = Object.freeze(["Tiny", "Small", "Medium", "Large", "Huge", "Gigantic"]);
const WEIGHT_CLASSES = Object.freeze([1, 2, 3, 4, 5, 6]);

const t = (path, data) => localize(`${ROOT}.${path}`, data);
const hasKey = (path) => game.i18n.has(`${ROOT}.${path}`);
const number = (value) => Number(value) || 0;
const format = (value) => Number(value).toLocaleString(game.i18n.lang);

/** "Acrobaties", "Concentration / Ruse". */
function skillNames(skills) {
    return skills.map((skill) => localize(`SKILL.${skill}`)).join(" / ");
}

/** The Aptitude's own examples (`Ex1`, `Ex2`...), with `{value}` and the like filled in. */
function examplesOf(key, data) {
    const examples = [];
    for (let i = 1; hasKey(`Common.${key}.Ex${i}`); i++) examples.push(t(`Common.${key}.Ex${i}`, data));
    return examples;
}

/**
 * The token footprint of each size class, in squares: the table of `tokenSize` (pokemon/species-helpers.js),
 * which sizes the token of a Pokémon on its own. Repeated here to keep this module free of the generator
 * that species-helpers.js pulls in.
 */
const TOKEN_SQUARES = Object.freeze({ Tiny: 0.5, Small: 1, Medium: 1, Large: 2, Huge: 3, Gigantic: 4 });

/** The token footprint of a size class, as text: "2 × 2". */
function footprint(sizeClass) {
    const squares = TOKEN_SQUARES[sizeClass] ?? 1;
    return `${format(squares)} × ${format(squares)}`;
}

/** The table of an Aptitude, its row for the current value marked `current`. Null when it has none. */
function tableOf(definition, value, label) {
    switch (definition.table) {
        case "power":
            return {
                title: t("Table.power.Title"),
                rows: POWER_KG.map((kg, index) => ({
                    label: `${label} ${index + 1}`,
                    text: `${format(kg)} kg`,
                    current: value === index + 1
                })),
                note: value > POWER_KG.length ? t("Table.power.Beyond", { max: POWER_KG.length, kg: format(POWER_KG.at(-1)) }) : ""
            };
        case "intelligence":
            return {
                title: t("Table.intelligence.Title"),
                rows: INTELLIGENCE_RANKS.map((rank) => ({
                    label: `${label} ${rank}`,
                    name: t(`Table.intelligence.${rank}.Name`),
                    text: t(`Table.intelligence.${rank}.Text`),
                    current: value === rank
                })),
                note: value > INTELLIGENCE_RANKS.length ? t("Table.intelligence.Beyond", { max: INTELLIGENCE_RANKS.length }) : ""
            };
        default:
            return null;
    }
}

/** The text of the current value: "5 m", "Puissance 4 (90 kg)", "Intelligence 5 (Supérieur)". */
function valueText(definition, value) {
    if (definition.flag) return t("Yes");
    if (definition.unit === "m") return `${format(value)} m`;
    if (definition.table === "power") {
        const kg = POWER_KG[value - 1];
        return kg ? `${format(value)} · ${format(kg)} kg` : `${format(value)}`;
    }
    if (definition.table === "intelligence") {
        return INTELLIGENCE_RANKS.includes(value) ? `${format(value)} · ${t(`Table.intelligence.${value}.Name`)}` : `${format(value)}`;
    }
    return `${format(value)}`;
}

/**
 * The data of the shared tooltip for one common Aptitude.
 * @param {object} definition an entry of COMMON_APTITUDES
 * @param {number} value the Aptitude's current value
 */
function commonTip(definition, value) {
    const label = localize(definition.key);
    const data = {
        value: format(value),
        kg: POWER_KG[value - 1] ? format(POWER_KG[value - 1]) : "?"
    };
    return {
        title: label,
        valueText: valueText(definition, value),
        scale: definition.scale ? t("Scale", { max: definition.scale }) : "",
        desc: t(`Common.${definition.key}.Desc`, data),
        table: tableOf(definition, value, label),
        rule: t("NoRoll"),
        exert: {
            title: t("ExertTitle"),
            roll: t("ExertRoll", { skills: skillNames(definition.skills) }),
            rule: t("ExertRule"),
            examples: examplesOf(definition.key, data)
        }
    };
}

/** Size and weight categories of a Pokémon's species, with their tooltip. Null without a species. */
function physiqueOf(actor) {
    const size = actor.species?.system?.size;
    if (!size) return null;

    const sizeClass = SIZE_CLASSES.includes(size.sizeClass) ? size.sizeClass : "Medium";
    const weightClass = Number(size.weightClass) || 0;
    const real = (value, unit) => (Number(value) > 0 ? `${format(value)} ${unit}` : "");

    const sizeLabel = t("Size.Title");
    const sizeName = t(`Size.${sizeClass}`);
    const weightLabel = t("Weight.Title");
    const weightName = weightClass ? t("Weight.Class", { n: weightClass }) : "—";

    return {
        size: {
            label: sizeLabel,
            value: sizeName,
            note: t("Size.Token", { size: footprint(sizeClass) }),
            tip: {
                title: sizeLabel,
                valueText: `${sizeName} · ${t("Size.Token", { size: footprint(sizeClass) })}`,
                desc: [t("Size.Desc"), real(size.height, "m") && t("Size.Real", { height: real(size.height, "m") })].filter(Boolean).join(" "),
                table: {
                    title: t("Table.size.Title"),
                    rows: SIZE_CLASSES.map((name) => ({
                        label: t(`Size.${name}`),
                        text: t("Size.Token", { size: footprint(name) }),
                        current: name === sizeClass
                    })),
                    note: ""
                }
            }
        },
        weight: {
            label: weightLabel,
            value: weightName,
            note: real(size.weight, "kg"),
            tip: {
                title: weightLabel,
                valueText: [weightName, weightClass ? t(`Table.weight.${weightClass}`) : ""].filter(Boolean).join(" · "),
                desc: [t("Weight.Desc"), real(size.weight, "kg") && t("Weight.Real", { weight: real(size.weight, "kg") })].filter(Boolean).join(" "),
                table: {
                    title: t("Table.weight.Title"),
                    rows: WEIGHT_CLASSES.map((n) => ({
                        label: t("Weight.Class", { n }),
                        text: t(`Table.weight.${n}`),
                        current: n === weightClass
                    })),
                    note: ""
                }
            }
        }
    };
}

/** Naturewalk: the terrains listed in the species, with a tooltip. Null when there are none. */
function naturewalkOf(actor) {
    const raw = actor.system.capabilities?.naturewalk;
    const terrains = Array.isArray(raw) ? raw.filter(Boolean) : raw ? [String(raw)] : [];
    if (!terrains.length) return null;
    const label = localize("naturewalk");
    return {
        label,
        text: terrains.join(", "),
        tip: {
            title: label,
            valueText: terrains.join(", "),
            desc: t("Common.naturewalk.Desc"),
            rule: t("NoRoll")
        }
    };
}

/**
 * The rows of the Mechanics tab: each Aptitude with its manual modifier (the stored value, the one
 * the field edits), what the rules add on top, and the resulting value.
 */
function overrideRows(actor, showAll) {
    const stored = actor._source?.system?.modifiers?.capabilities ?? {};
    const live = actor.system.modifiers?.capabilities ?? {};
    const rows = [];
    let hidden = 0;

    for (const { key } of COMMON_APTITUDES) {
        // A Trainer has a throwing range, a Pokémon does not.
        if (key === "throwingRange" && actor.type === "pokemon") continue;
        if (key === "humanSpeak" && actor.type !== "pokemon") continue;

        const manual = number(stored[key]);
        const total = number(actor.system.capabilities?.[key]);
        const owned = total > 0 || manual !== 0;
        if (!owned && !showAll) {
            hidden++;
            continue;
        }
        const rules = key === "humanSpeak" ? 0 : number(live[key]) - manual;
        rows.push({
            // Human Speak is not a rank: Mechanics offers "per species / yes / no" (modifier 0 / 1 / -1).
            select: key === "humanSpeak",
            choiceSpecies: manual === 0,
            choiceYes: manual > 0,
            choiceNo: manual < 0,
            totalText: key === "humanSpeak" ? t(total > 0 ? "Yes" : "No") : `${total}`,
            key,
            label: localize(key),
            manual,
            rules: rules ? (rules > 0 ? `+${rules}` : `${rules}`) : "",
            total,
            owned,
            hasManual: manual !== 0
        });
    }
    return { rows, showAll: !!showAll, hidden };
}

/**
 * Everything the sheets and their Mechanics tab need about the Aptitudes.
 * @param {Actor} actor a Pokémon or a Trainer
 * @param {{showAll?: boolean}} [options] showAll: list every Aptitude in the Mechanics tab, owned or not
 */
function prepareAptitudes(actor, { showAll = false } = {}) {
    const common = [];
    for (const definition of COMMON_APTITUDES) {
        if (definition.key === "throwingRange" && actor.type === "pokemon") continue;
        if (definition.key === "humanSpeak" && actor.type !== "pokemon") continue;
        const value = number(actor.system.capabilities?.[definition.key]);
        if (value <= 0) continue;
        common.push({
            key: definition.key,
            label: localize(definition.key),
            value,
            flag: !!definition.flag,
            valueLabel: definition.flag ? t("Yes") : `${value}`,
            tip: commonTip(definition, value)
        });
    }

    return {
        common,
        physique: actor.type === "pokemon" ? physiqueOf(actor) : null,
        naturewalk: actor.type === "pokemon" ? naturewalkOf(actor) : null,
        overrides: overrideRows(actor, showAll)
    };
}

/**
 * Removes the manual modifier of an Aptitude: the key leaves `system.modifiers.capabilities`.
 * @param {Actor} actor
 * @param {string} key
 */
function resetManualModifier(actor, key) {
    return actor.update({ [`system.modifiers.capabilities.-=${key}`]: null });
}

export { COMMON_APTITUDES, POWER_KG, INTELLIGENCE_RANKS, prepareAptitudes, resetManualModifier };
