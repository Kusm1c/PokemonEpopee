/**
 * Epopee: the Aptitudes (PTR "Capabilities") as the Pokémon and Trainer sheets show them.
 *
 * - the common Aptitudes (movement, Saut, throwing range, Puissance, Intelligence), each with the data of a
 *   tooltip shared by all of them (partials/aptitude-tip.hbs), on the label and on the value alike. Human Speak
 *   is not a rank: it is an "other" Aptitude (a `capability` item, like Aspirant or Traqueur);
 * - a Pokémon's size and weight categories, with the same tooltip;
 * - the manual, permanent modifiers of the Mechanics tab (`system.modifiers.capabilities.<key>`).
 *
 * The tooltip is short: what the Aptitude describes, its scale and table, and one line saying which skill
 * roll goes beyond it (lang: PTU.Epopee.Aptitudes.Common.<key>.Desc / .Beyond).
 *
 * Nothing here changes a value: `_calcCapabilities` (Pokémon) and `calculateTrainerCapabilities`
 * (Trainer) do. This only reads them.
 */
import { localize } from "../i18n.js";

const ROOT = "PTU.Epopee.Aptitudes";

/**
 * The common Aptitudes, in display order.
 * `unit`: the value is a distance in metres. `table`: the table the tooltip highlights the current value in.
 * `scale`: the highest rank the scale of the Aptitude lists (a value past it is still valid, the GM rules on
 * it): 15 for the movements and Puissance, 10 for Saut and Intelligence.
 */
const COMMON_APTITUDES = Object.freeze([
    { key: "overland", unit: "m", scale: 15 },
    { key: "swim", unit: "m", scale: 15 },
    { key: "sky", unit: "m", scale: 15 },
    { key: "levitate", unit: "m", scale: 15 },
    { key: "burrow", unit: "m", scale: 15 },
    // One Saut for the height and the length: the higher of the two values of the species
    // (`jump`, worked out by Pokémon `_calcCapabilities` and `calculateTrainerCapabilities`).
    { key: "jump", unit: "m", scale: 10 },
    { key: "teleporter", unit: "m" },
    { key: "throwingRange", unit: "m" },
    { key: "power", table: "power", scale: 15 },
    { key: "intelligence", table: "intelligence", scale: 10 }
]);

/**
 * Puissance 1 to 15: the load, in kg, a character of that rank carries on average. Rank 15 is the 4000 lb
 * (1815 kg) the scale has always topped out at. The ten steps of the former table (5, 23, 45, 90, 158, 227,
 * 340, 455, 1135, 1815 kg) are all kept; five ranks (7, 11, 16, 64, 720 kg) fill its widest gaps.
 * Rounded, as the former table was.
 */
const POWER_KG = Object.freeze([5, 7, 11, 16, 23, 45, 64, 90, 158, 227, 340, 455, 720, 1135, 1815]);
/** Intelligence 1 to 10 (names and descriptions: lang `Table.intelligence`). */
const INTELLIGENCE_RANKS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const SIZE_CLASSES = Object.freeze(["Tiny", "Small", "Medium", "Large", "Huge", "Gigantic"]);
const WEIGHT_CLASSES = Object.freeze([1, 2, 3, 4, 5, 6]);

const t = (path, data) => localize(`${ROOT}.${path}`, data);
const hasKey = (path) => game.i18n.has(`${ROOT}.${path}`);
const number = (value) => Number(value) || 0;
const format = (value) => Number(value).toLocaleString(game.i18n.lang);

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
        beyond: t(`Common.${definition.key}.Beyond`, data)
    };
}

/**
 * Size and weight of a Pokémon's species, with their tooltip. Null without a species.
 * The row shows the real figure followed by the category in brackets: "0,8 m (1)", "22,7 kg (2)". The size
 * category is its rank in the list (Minuscule 1 ... Gigantesque 6); the weight category is the class itself.
 * The tooltip keeps the detail: the names, the token footprint and the tables.
 */
function physiqueOf(actor) {
    const size = actor.species?.system?.size;
    if (!size) return null;

    const sizeClass = SIZE_CLASSES.includes(size.sizeClass) ? size.sizeClass : "Medium";
    const sizeRank = SIZE_CLASSES.indexOf(sizeClass) + 1;
    const weightClass = Number(size.weightClass) || 0;
    const real = (value, unit) => (Number(value) > 0 ? `${format(value)} ${unit}` : "");
    const shown = (measure, rank) => [measure, rank ? `(${rank})` : ""].filter(Boolean).join(" ") || "—";

    const sizeLabel = t("Size.Title");
    const sizeName = t(`Size.${sizeClass}`);
    const weightLabel = t("Weight.Title");
    const weightName = weightClass ? t("Weight.Class", { n: weightClass }) : "—";

    return {
        size: {
            label: sizeLabel,
            value: shown(real(size.height, "m"), sizeRank),
            tip: {
                title: sizeLabel,
                valueText: `${sizeName} · ${t("Size.Token", { size: footprint(sizeClass) })}`,
                desc: [t("Size.Desc"), real(size.height, "m") && t("Size.Real", { height: real(size.height, "m") })].filter(Boolean).join(" "),
                table: {
                    title: t("Table.size.Title"),
                    rows: SIZE_CLASSES.map((name, index) => ({
                        label: `${index + 1} · ${t(`Size.${name}`)}`,
                        text: t("Size.Token", { size: footprint(name) }),
                        current: name === sizeClass
                    })),
                    note: ""
                }
            }
        },
        weight: {
            label: weightLabel,
            value: shown(real(size.weight, "kg"), weightClass),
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
            desc: t("Common.naturewalk.Desc")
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

        const manual = number(stored[key]);
        const total = number(actor.system.capabilities?.[key]);
        const owned = total > 0 || manual !== 0;
        if (!owned && !showAll) {
            hidden++;
            continue;
        }
        const rules = number(live[key]) - manual;
        rows.push({
            totalText: `${total}`,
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
        const value = number(actor.system.capabilities?.[definition.key]);
        if (value <= 0) continue;
        common.push({
            key: definition.key,
            label: localize(definition.key),
            value,
            valueLabel: `${value}`,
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

export { COMMON_APTITUDES, POWER_KG, INTELLIGENCE_RANKS, prepareAptitudes, resetManualModifier, commonTip };
