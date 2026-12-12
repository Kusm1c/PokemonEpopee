/**
 * Epopee: everything that differs between two species, as the sections of the floating
 * text beside the species choice of the level-up / evolution window.
 *
 * Each section is `{ title, rows: [{ label, text, tone }] }`; `tone` is "up", "down" or "".
 */
import { entryName } from "../../actor/pokemon/species-helpers.js";

const STATS = ["hp", "atk", "def", "spatk", "spdef", "spd"];
const NUMERIC_CAPABILITIES = {
    overland: "SPECIES.Overland",
    sky: "SPECIES.Sky",
    swim: "SPECIES.Swim",
    levitate: "SPECIES.Levitate",
    burrow: "SPECIES.Burrow",
    highJump: "SPECIES.HighJump",
    longJump: "SPECIES.LongJump",
    power: "SPECIES.Power",
    teleporter: "SPECIES.Teleporter"
};
const ABILITY_TIERS = { basic: "SPECIES.AbilitiesBasic", advanced: "SPECIES.AbilitiesAdvanced", high: "SPECIES.AbilitiesHigh" };

const t = (key) => game.i18n.localize(key);
const list = (values) => [values].flat().filter(Boolean).join(", ");

/** A "before → after" row, or nothing when both read the same. */
function changed(label, before, after) {
    const a = before === undefined || before === null || before === "" ? "—" : String(before);
    const b = after === undefined || after === null || after === "" ? "—" : String(after);
    if (a === b) return [];
    const delta = Number(b) - Number(a);
    if (Number.isFinite(delta)) {
        return [{ label, text: `${a} → ${b} (${delta > 0 ? "+" : ""}${delta})`, tone: delta > 0 ? "up" : "down" }];
    }
    return [{ label, text: `${a} → ${b}`, tone: "" }];
}

/** Rows for what a list of names gains and loses. */
function gainedAndLost(label, before, after) {
    const rows = [];
    const gained = after.filter((name) => !before.includes(name));
    const lost = before.filter((name) => !after.includes(name));
    if (gained.length) rows.push({ label, text: `+ ${list(gained)}`, tone: "up" });
    if (lost.length) rows.push({ label: gained.length ? "" : label, text: `− ${list(lost)}`, tone: "down" });
    return rows;
}

/** The level-up list as "Name (15)" / "Name (Evo)". */
function levelMoves(species) {
    return (species.system.moves?.level ?? []).map((move) => `${entryName(move)} (${move.level})`);
}

function speciesDiff(from, to) {
    const a = from.system;
    const b = to.system;
    const sections = [];
    const add = (titleKey, rows) => { if (rows.length) sections.push({ title: t(titleKey), rows }); };

    add("PTU.SpeciesDiff.Types", changed(t("PTU.SpeciesDiff.Types"),
        list((a.types ?? []).map((type) => t(`PTU.Type.${String(type).toLowerCase()}`))),
        list((b.types ?? []).map((type) => t(`PTU.Type.${String(type).toLowerCase()}`)))));

    const total = (stats) => STATS.reduce((sum, key) => sum + (Number(stats?.[key]) || 0), 0);
    add("PTU.SpeciesDiff.BaseStats", [
        ...STATS.flatMap((key) => changed(t(`PTU.Stats.${key}`), a.stats?.[key], b.stats?.[key])),
        ...changed(t("PTU.SpeciesDiff.Total"), total(a.stats), total(b.stats))
    ]);

    add("PTU.SpeciesDiff.Size", [
        ...changed(t("SPECIES.SizeClass"), a.size?.sizeClass, b.size?.sizeClass),
        ...changed(t("SPECIES.WeightClass"), a.size?.weightClass, b.size?.weightClass),
        ...changed(t("SPECIES.Height"), a.size?.height, b.size?.height),
        ...changed(t("SPECIES.Weight"), a.size?.weight, b.size?.weight)
    ]);

    const capA = a.capabilities ?? {};
    const capB = b.capabilities ?? {};
    add("PTU.SpeciesDiff.Capabilities", [
        ...Object.entries(NUMERIC_CAPABILITIES).flatMap(([key, label]) => changed(t(label), Number(capA[key]) || 0, Number(capB[key]) || 0)),
        ...gainedAndLost(t("SPECIES.Naturewalk"), [capA.naturewalk ?? []].flat(), [capB.naturewalk ?? []].flat()),
        ...gainedAndLost(t("SPECIES.Other"), (capA.other ?? []).map(entryName), (capB.other ?? []).map(entryName))
    ]);

    const skill = (entry) => {
        if (!entry) return "—";
        const modifier = Number(entry.modifier) || 0;
        return `${entry.value}${modifier ? ` (${modifier > 0 ? "+" : ""}${modifier})` : ""}`;
    };
    const skillKeys = new Set([...Object.keys(a.skills ?? {}), ...Object.keys(b.skills ?? {})]);
    add("PTU.SpeciesDiff.Skills", [...skillKeys].flatMap((key) => {
        const before = skill(a.skills?.[key]);
        const after = skill(b.skills?.[key]);
        if (before === after) return [];
        const delta = (Number(b.skills?.[key]?.value) || 0) - (Number(a.skills?.[key]?.value) || 0)
            || (Number(b.skills?.[key]?.modifier) || 0) - (Number(a.skills?.[key]?.modifier) || 0);
        return [{ label: t(`PTU.Skills.${key}`), text: `${before} → ${after}`, tone: delta > 0 ? "up" : "down" }];
    }));

    add("PTU.SpeciesDiff.Abilities", Object.entries(ABILITY_TIERS).flatMap(([tier, label]) =>
        gainedAndLost(t(label), (a.abilities?.[tier] ?? []).map(entryName), (b.abilities?.[tier] ?? []).map(entryName))));

    const names = (species, kind) => (species.system.moves?.[kind] ?? []).map(entryName);
    add("PTU.SpeciesDiff.Moves", [
        ...gainedAndLost(t("SPECIES.MovesLevel"), levelMoves(from), levelMoves(to)),
        ...gainedAndLost(t("SPECIES.MovesMachine"), names(from, "machine"), names(to, "machine")),
        ...gainedAndLost(t("SPECIES.MovesTutor"), names(from, "tutor"), names(to, "tutor")),
        ...gainedAndLost(t("SPECIES.MovesEgg"), names(from, "egg"), names(to, "egg"))
    ]);

    add("PTU.SpeciesDiff.Other", [
        ...changed(t("SPECIES.EggGroups"), list(a.breeding?.eggGroups ?? []), list(b.breeding?.eggGroups ?? [])),
        ...changed(t("SPECIES.GenderRatio"), a.breeding?.genderRatio, b.breeding?.genderRatio),
        ...changed(t("SPECIES.Diet"), list(a.diet), list(b.diet)),
        ...changed(t("SPECIES.Habitats"), list(a.habitats), list(b.habitats))
    ]);

    return { sections, count: sections.reduce((sum, section) => sum + section.rows.length, 0) };
}

export { speciesDiff };
