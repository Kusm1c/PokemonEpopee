#!/usr/bin/env node
/**
 * Puts the data of species documents in one consistent order, so that a species reads the same everywhere:
 * the name and who it is first, then its texts, what it looks like, its numbers, how it moves and breeds,
 * and lastly what it learns. Only the order of the keys changes, never a value.
 *
 *   node scripts/species/normalize-species-json.mjs <file|folder>... [--check]
 *
 * It reads every `.json` under the paths it is given (folders are walked) and rewrites, in the same
 * formatting (2 spaces), each species document (`"type": "species"`) whose keys were in another order. A file
 * may hold one document or an array. Patches (`_ops`) and other types are left alone. With `--check` nothing
 * is written: the files out of order are listed and the exit code is 1.
 *
 * The order is the one of `SPECIES_SYSTEM_ORDER` (src/module/item/species/document.js) and of the species
 * schema of template.json.
 *
 * The compendium itself (LevelDB) is not touched: to bring its 1 800 species in order, extract the pack,
 * run this on the extract, then `compile` it (see scripts/pack-tools).
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TOP_ORDER = ["_id", "_key", "name", "type", "img", "folder", "sort", "ownership", "flags", "system", "effects", "_stats"];
const SYSTEM_ORDER = [
    "slug", "number", "form", "source", "sprite", "schema", "snippet", "dexentry", "research", "gameplay",
    "types", "stats", "skills", "capabilities", "size", "breeding", "diet", "habitats",
    "abilities", "moves", "evolutions", "keywords", "rules"
];
const CAPABILITIES_ORDER = ["overland", "swim", "sky", "levitate", "burrow", "highJump", "longJump", "power", "intelligence", "naturewalk", "other"];

const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);

/** A copy of `object` with the keys of `order` first, in that order, then the others as they came. */
function ordered(object, order) {
    if (!isObject(object)) return object;
    const out = {};
    for (const key of order) if (key in object) out[key] = object[key];
    for (const key of Object.keys(object)) if (!(key in out)) out[key] = object[key];
    return out;
}

/** The language blocks (`flags.pe.i18n.fr|en`): the name first, then the texts in the order of `system`. */
function orderI18n(i18n) {
    if (!isObject(i18n)) return i18n;
    const out = {};
    for (const [lang, block] of Object.entries(i18n)) {
        if (!isObject(block)) { out[lang] = block; continue; }
        const next = ordered(block, ["name", "system"]);
        if (isObject(next.system)) next.system = ordered(next.system, SYSTEM_ORDER);
        out[lang] = next;
    }
    return out;
}

function normalizeSpecies(doc) {
    const next = ordered(doc, TOP_ORDER);
    if (isObject(next.system)) {
        next.system = ordered(next.system, SYSTEM_ORDER);
        if (isObject(next.system.capabilities)) next.system.capabilities = ordered(next.system.capabilities, CAPABILITIES_ORDER);
    }
    if (isObject(next.flags?.pe)) {
        next.flags = { ...next.flags, pe: { ...ordered(next.flags.pe, ["i18n"]) } };
        if ("i18n" in next.flags.pe) next.flags.pe.i18n = orderI18n(next.flags.pe.i18n);
    }
    return next;
}

function* walk(path) {
    if (statSync(path).isDirectory()) {
        for (const name of readdirSync(path).sort()) yield* walk(join(path, name));
    } else if (path.endsWith(".json")) {
        yield path;
    }
}

const args = process.argv.slice(2);
const check = args.includes("--check");
const paths = args.filter((arg) => !arg.startsWith("--"));
if (!paths.length) {
    console.error("Usage : node scripts/species/normalize-species-json.mjs <fichier|dossier>... [--check]");
    process.exit(2);
}

let seen = 0;
const changed = [];
for (const root of paths) {
    for (const file of walk(root)) {
        const raw = readFileSync(file, "utf8");
        let data;
        try { data = JSON.parse(raw); } catch { continue; }
        const docs = Array.isArray(data) ? data : [data];
        let touched = false;
        const out = docs.map((doc) => {
            if (!isObject(doc) || doc.type !== "species" || doc._ops) return doc;
            seen++;
            const next = normalizeSpecies(doc);
            if (JSON.stringify(next) !== JSON.stringify(doc)) touched = true;
            return next;
        });
        if (!touched) continue;
        changed.push(file);
        if (!check) writeFileSync(file, `${JSON.stringify(Array.isArray(data) ? out : out[0], null, 2)}\n`, "utf8");
    }
}

console.log(`${seen} espèce(s) lue(s), ${changed.length} fichier(s) ${check ? "à remettre en ordre" : "réécrit(s)"}.`);
for (const file of changed) console.log(`  ${file}`);
process.exit(check && changed.length ? 1 : 0);
