#!/usr/bin/env node
/**
 * Consistency check for compendium content written as JSON (fvtt-cli extract format).
 *
 *   node scripts/check-content.mjs <dir|file>... [--existing <dir>]... [--json]
 *
 * <dir|file>    documents to check (packs/_import/<lot>/<pack>/, packs/_source/<pack>/...)
 * --existing    extracted packs the checked documents may reference or collide with
 *               (UUIDs, _id, slugs). Repeatable. Without it, only references between the
 *               checked documents are resolved.
 * --json        machine-readable output
 *
 * Two families of checks:
 *  - structure: ids, slugs, references, rule fields (docs/guide-redaction-effets.md, 6.x)
 *  - text: the canonical vocabulary and typography of docs/guide-redaction-effets.md, 2-3
 *
 * Exit code 1 when an error is found. Plain node, no npm dependency.
 */
import fs from "node:fs";
import path from "node:path";
import { stripTraitNumber } from "../src/module/item/feat/numbering.js";

// ------------------------------------------------------------------ arguments
const args = process.argv.slice(2);
const targets = [];
const existingDirs = [];
let asJson = false;
for (let i = 0; i < args.length; i++) {
    if (args[i] === "--existing") existingDirs.push(args[++i]);
    else if (args[i] === "--json") asJson = true;
    else targets.push(args[i]);
}
if (targets.length === 0) {
    console.error("usage: check-content.mjs <dir|file>... [--existing <dir>]... [--json]");
    process.exit(2);
}

function listJson(p) {
    if (!fs.existsSync(p)) return [];
    const stat = fs.statSync(p);
    if (stat.isFile()) return p.endsWith(".json") ? [p] : [];
    return fs.readdirSync(p).flatMap((f) => listJson(path.join(p, f)));
}

/** "Compendium.pe.<pack>.Item.<id>" needs to know which pack a file belongs to. */
function packOf(file) {
    const parts = path.resolve(file).split(path.sep);
    // .../<pack>/<file>.json
    return parts.at(-2);
}

function load(files) {
    // A file holds one document, or an array of them (patches grouped in one file).
    return files.flatMap((file) => {
        const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
        return (Array.isArray(parsed) ? parsed : [parsed]).map((doc) => ({ file, pack: packOf(file), doc }));
    });
}

const checked = load(targets.flatMap(listJson));
// A document of the lot already imported into a pack is the version being replaced: the
// reference copy is left out, so a re-import is not taken for a duplicate.
const replacing = new Set(checked.filter((e) => e.doc._delete !== true && !Array.isArray(e.doc._ops)).map((e) => e.doc._id));
const existing = load(existingDirs.flatMap(listJson)).filter((e) => !replacing.has(e.doc._id));

// ------------------------------------------------------------------ report
const findings = [];
function report(level, entry, message) {
    findings.push({ level, pack: entry?.pack ?? "", name: entry?.doc?.name ?? "", id: entry?.doc?._id ?? "", message });
}
const error = (e, m) => report("error", e, m);
const warn = (e, m) => report("warning", e, m);

// ------------------------------------------------------------------ the system's slug
const wordCharacter = String.raw`[\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Join_Control}]`;
const nonWordCharacter = String.raw`[^\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Join_Control}]`;
const nonWordCharacterRE = new RegExp(nonWordCharacter, "gu");
const nonWordBoundary = String.raw`(?:${wordCharacter})(?=${wordCharacter})`;
const lowerCaseThenUpperCaseRE = new RegExp(String.raw`(\p{Lowercase_Letter})(\p{Uppercase_Letter}${nonWordBoundary})`, "gu");
function sluggify(text) {
    return String(text).replace(lowerCaseThenUpperCaseRE, "$1-$2").toLowerCase().replace(/['’]/g, "")
        .replace(nonWordCharacterRE, " ").trim().replace(/[-\s]+/g, "-");
}

// ------------------------------------------------------------------ indexes
const isItem = (e) => typeof e.doc._key === "string" && e.doc._key.startsWith("!items!");
const isFolder = (e) => typeof e.doc._key === "string" && e.doc._key.startsWith("!folders!");
const isMarker = (e) => e.doc._delete === true || Array.isArray(e.doc._ops);
const all = [...existing, ...checked].filter((e) => !isMarker(e));
const byUuid = new Map();
for (const e of all) if (isItem(e)) byUuid.set(`Compendium.pe.${e.pack}.Item.${e.doc._id}`, e);
// What the lot deletes can no longer be linked to.
for (const e of checked) if (e.doc._delete === true) byUuid.delete(`Compendium.pe.${e.pack}.Item.${e.doc._id}`);
const folderIds = new Set(all.filter(isFolder).map((e) => `${e.pack}:${e.doc._id}`));

// ------------------------------------------------------------------ structure
const RULE_KEYS = new Set(["ActiveEffectLike", "GrantItem", "RollOption", "ChoiceSet", "FlatModifier", "TokenImage",
    "TokenName", "TokenLight", "TemporarySpecies", "TypeOverwrite", "TempHP", "Effectiveness", "EphemeralEffect",
    "ActionPoint", "ApplyEffect", "ResetUses", "RemoveEffect", "MassApplyEffect", "LivingWeapon", "MoveEffect", "MoveVariant", "MoveDamageBase"]);
const PATH_PREFIXES = ["system.modifiers.", "system.stats.", "system.skills.", "system.secondaryStats.", "system.spirit.",
    "flags.pe.", "{item|flags.pe.rulesSelections."];
const PREREQ_RE = /^(?:1 Trait de "[^"]+"|[2-9] Traits de "[^"]+"|(?:Pitoyable|Non entraîné|Novice|Adepte|Expert|Maître) [\p{L} ]+?(?: ou [\p{L} ]+)?)$/u;
const FREQ_RE = /^(?:At-Will|Static|EOT|Scene(?: x\d+)?|Daily(?: x\d+)?)(?: - .+)?$/;
const RANGE_RE = /^(?:Self|Melee|Range \d+(?:\.\d+)?)(?:, .+)?$/;
const UUID_RE = /Compendium\.pe\.[\w-]+\.Item\.[A-Za-z0-9]{16}/g;

const existingPacks = new Set(existing.map((e) => e.pack));
const unverifiable = new Map();
function checkUuid(entry, uuid, where) {
    if (uuid.includes("{")) return; // injected, checked with the ChoiceSet
    if (byUuid.has(uuid)) return;
    const pack = uuid.split(".")[2];
    // A reference into a pack that was not given with --existing cannot be judged.
    if (!existingPacks.has(pack)) {
        unverifiable.set(pack, (unverifiable.get(pack) ?? 0) + 1);
        return;
    }
    error(entry, `${where} : référence introuvable ${uuid}`);
}

// uniqueness of _id across every pack, and of slugs within a pack
const idSeen = new Map();
for (const e of all) {
    const id = e.doc._id;
    if (!id) continue;
    if (idSeen.has(id) && checked.includes(e)) error(e, `_id déjà utilisé (${idSeen.get(id).pack} / ${idSeen.get(id).doc.name})`);
    if (!idSeen.has(id)) idSeen.set(id, e);
}
const slugSeen = new Map();
for (const e of all.filter(isItem)) {
    const slug = (typeof e.doc.system?.slug === "string" && e.doc.system.slug) || sluggify(e.doc.name);
    const key = `${e.pack}:${slug}`;
    const prior = slugSeen.get(key);
    if (prior && checked.includes(e)) error(e, `slug « ${slug} » déjà utilisé dans ${e.pack} (${prior.doc.name})`);
    if (!prior) slugSeen.set(key, e);
}

// class feats, for trait ↔ class consistency
const classes = new Map(all.filter((e) => isItem(e) && e.doc.type === "feat"
    && (e.doc.system?.keywords ?? []).some((k) => ["class", "classe"].includes(String(k).toLowerCase())))
    .map((e) => [stripTraitNumber(e.doc.name), e]));

const D100_SCHEMA = 0.116;

for (const e of checked) {
    const { doc } = e;
    if (!doc._id || !/^[A-Za-z0-9]{16}$/.test(doc._id)) error(e, "_id absent ou différent de 16 caractères alphanumériques");
    // Deletion markers and patches (import-docs.mjs): their target must exist.
    if (isMarker(e)) {
        if (doc._key !== `!items!${doc._id}`) error(e, "_key ≠ !items!<_id>");
        if (doc._ops && existingPacks.has(e.pack) && !existing.some((x) => x.pack === e.pack && x.doc._id === doc._id)) {
            error(e, "correctif : document cible introuvable dans le pack de référence");
        }
        for (const [i, op] of (doc._ops ?? []).entries()) {
            if (typeof op.path !== "string" || !op.path) error(e, `opération ${i + 1} : path absent`);
            if (!("set" in op) && !("add" in op)) error(e, `opération ${i + 1} : set (ou add) absent`);
        }
        continue;
    }
    if (isFolder(e)) {
        if (doc._key !== `!folders!${doc._id}`) error(e, "_key ≠ !folders!<_id>");
        continue;
    }
    // A journal and its pages: scripts/test-livre.mjs and import-docs.mjs check them.
    if (/^!journal(\.pages)?!/.test(doc._key ?? "")) continue;
    if (!isItem(e)) { warn(e, "ni objet ni dossier"); continue; }
    if (doc._key !== `!items!${doc._id}`) error(e, "_key ≠ !items!<_id>");
    if (doc.folder && !folderIds.has(`${e.pack}:${doc.folder}`)) error(e, `dossier ${doc.folder} inexistant dans ${e.pack}`);
    if (Array.isArray(doc.effects) && doc.effects.length) warn(e, "effets actifs embarqués : non gérés par l'import");

    const sys = doc.system ?? {};
    if (sys.source?.value !== "PE") warn(e, `source « ${sys.source?.value} » (attendu PE)`);
    if (typeof sys.slug !== "string" || !sys.slug) warn(e, "system.slug vide");
    if ((Number(sys.schema?.version) || 0) < D100_SCHEMA) warn(e, `schema.version ${sys.schema?.version} < ${D100_SCHEMA} : Migration116 convertirait encore ses valeurs depuis le d20`);
    if (sys.referenceEffect) checkUuid(e, sys.referenceEffect, "referenceEffect");
    for (const m of String(sys.effect ?? "").matchAll(UUID_RE)) checkUuid(e, m[0], "lien @UUID");

    // --- rules
    const rules = Array.isArray(sys.rules) ? sys.rules : [];
    const flags = new Set();
    const modSlugs = new Set();
    for (const [i, r] of rules.entries()) {
        const at = `règle ${i + 1} (${r.key})`;
        if (!RULE_KEYS.has(r.key)) { error(e, `${at} : clé inconnue`); continue; }
        if (r.key === "ChoiceSet") {
            if (!r.flag || /[^A-Za-z0-9-]/.test(r.flag)) error(e, `${at} : flag absent ou non ASCII (« ${r.flag} »)`);
            if (flags.has(r.flag)) error(e, `${at} : flag « ${r.flag} » en double`);
            flags.add(r.flag);
            for (const c of Array.isArray(r.choices) ? r.choices : []) {
                if (typeof c.value === "string" && c.value.startsWith("Compendium.")) checkUuid(e, c.value, `${at} choix`);
            }
        }
    }
    const usedFlags = JSON.stringify(rules).match(/rulesSelections\.([A-Za-z0-9-]+)/g) ?? [];
    for (const f of usedFlags.map((s) => s.split(".")[1])) {
        if (!flags.has(f)) error(e, `valeur injectée rulesSelections.${f} sans ChoiceSet correspondant sur l'objet`);
    }
    for (const [i, r] of rules.entries()) {
        const at = `règle ${i + 1} (${r.key})`;
        const predicate = Array.isArray(r.predicate) ? r.predicate : r.predicate ? [r.predicate] : [];
        const manual = predicate.includes("manual");
        if (r.key === "FlatModifier" || r.key === "ApplyEffect" || r.key === "EphemeralEffect") {
            const selectors = Array.isArray(r.selectors) ? r.selectors : r.selectors ? [r.selectors] : [];
            if (!selectors.length) error(e, `${at} : selectors vide`);
            if (r.key === "FlatModifier" && selectors.includes("all")) error(e, `${at} : selector « all » (compté en dés sur les jets de compétence)`);
            if (r.key === "ApplyEffect") {
                checkUuid(e, r.uuid ?? "", at);
                const expected = r.affects === "origin" ? "-damage-dealt" : "-damage-received";
                if (!selectors.every((s) => s.endsWith(expected))) warn(e, `${at} : selector ${selectors} incohérent avec affects=${r.affects}`);
            }
        }
        if (r.key === "FlatModifier") {
            if (r.hideIfDisabled === true && !manual) warn(e, `${at} : hideIfDisabled true : la ligne disparaît quand son prédicat échoue`);
            if (r.variable && !manual && !JSON.stringify(predicate).includes('"manual"')) warn(e, `${at} : modificateur à valeur saisie sans prédicat « manual »`);
            // Same explicit slug = not cumulative (only the best counts): intended for exclusive pairs.
            if (r.slug) modSlugs.add(r.slug);
            if (typeof r.label === "string" && r.label.includes(":") && !r.label.includes("{")) warn(e, `${at} : « : » dans le label (tronqué par le code)`);
            const selectorsList = Array.isArray(r.selectors) ? r.selectors : [r.selectors];
            if (selectorsList.some((s) => /crit-range$/.test(String(s))) && Number.isFinite(Number(r.value)) && Math.abs(Number(r.value)) < 5) {
                warn(e, `${at} : critRange ${r.value} : valeur d20 ? (unités d100 : +10 = critique sur 85+)`);
            }
        }
        if (r.key === "ApplyEffect") {
            const t = Number(r.range);
            if (Number.isInteger(t) && t >= 2 && t <= 20) warn(e, `${at} : seuil ${r.range} : valeur d20 ? (d100 : ${5 * t - 5})`);
        }
        if (r.scope && !["self", "party", "self-and-party"].includes(r.scope)) error(e, `${at} : scope « ${r.scope} » inconnu`);
        if (r.scope && r.scope !== "self" && r.key === "GrantItem") error(e, `${at} : GrantItem ne se propage pas à l'équipe (scope)`);
        if (r.key === "GrantItem") {
            // Both spellings are read since 0.117 (the lowercase one wins); two that disagree are a mistake.
            if ("allowDuplicate" in r && "allowduplicate" in r && r.allowDuplicate !== r.allowduplicate) {
                warn(e, `${at} : « allowDuplicate » (${r.allowDuplicate}) et « allowduplicate » (${r.allowduplicate}) se contredisent, la minuscule l'emporte`);
            }
            checkUuid(e, r.uuid ?? "", at);
        }
        if (r.key === "ActiveEffectLike") {
            if (!PATH_PREFIXES.some((p) => String(r.path).startsWith(p))) warn(e, `${at} : chemin inhabituel « ${r.path} »`);
            if (String(r.path).includes("critRange") && Number.isFinite(Number(r.value)) && Math.abs(Number(r.value)) < 5) warn(e, `${at} : critRange ${r.value} : valeur d20 ? (unités d100 : +10 = critique sur 85+)`);
            if (/^system\.modifiers\.evasion\./.test(String(r.path))) warn(e, `${at} : évasion de PTR « ${r.path} » : le d100 ne lit que l'Esquive (ESQ), system.secondaryStats.esquive (Migration117 la convertirait)`);
        }
        if (r.key === "TempHP" && r.value === undefined) error(e, `${at} : value absente`);
    }

    // --- per type
    if (doc.type === "feat") {
        const prereqs = Array.isArray(sys.prerequisites) ? sys.prerequisites : [];
        for (const pr of prereqs) if (!PREREQ_RE.test(pr)) warn(e, `prérequis hors format : « ${pr} »`);
        const isClass = (sys.keywords ?? []).some((k) => ["class", "classe"].includes(String(k).toLowerCase()));
        if (isClass) {
            const bare = stripTraitNumber(doc.name);
            if (sys.slug !== sluggify(bare)) error(e, `Classe : slug « ${sys.slug} » ≠ sluggify(nom) « ${sluggify(bare)} »`);
            if (bare !== doc.name) warn(e, "le nom d'une Classe ne porte pas de numéro");
            if (sys.free !== true) warn(e, "une Classe est en emplacement gratuit (system.free)");
        } else {
            if (sys.class && !classes.has(sys.class)) error(e, `Classe « ${sys.class} » introuvable`);
            // "00a - Nom": the number of Traits of the Class needed, then a letter if shared.
            if (sys.class) {
                const needed = prereqs.map((p) => p.match(/^(\d+) Traits? de "/)).find(Boolean)?.[1] ?? 0;
                const expected = String(needed).padStart(2, "0");
                if (!new RegExp(`^${expected}[a-z]? - `).test(doc.name)) warn(e, `nom d'un Trait de Classe : doit commencer par « ${expected} - » (avec une lettre si plusieurs Traits)`);
            }
            for (const pr of prereqs) {
                const m = pr.match(/Traits? de "([^"]+)"/);
                if (m && m[1] !== sys.class) warn(e, `prérequis sur la Classe « ${m[1]} » ≠ system.class « ${sys.class} »`);
            }
            const effect = String(sys.effect ?? "");
            if (!/<blockquote><p><em>[^]*<\/em><\/p><\/blockquote>\s*$/.test(effect)) warn(e, "le texte d'ambiance doit terminer la description (blockquote + em)");
        }
        if (sys.frequency && !FREQ_RE.test(sys.frequency)) warn(e, `fréquence non lisible par le code : « ${sys.frequency} »`);
    }
    if (doc.type === "move") {
        if (doc.flags?.pe?.traitClass && sys.type !== "Untyped") warn(e, `Capacité de Trait de type « ${sys.type} » : attendu Untyped`);
        if (!FREQ_RE.test(sys.frequency ?? "")) error(e, `fréquence non lisible par le code : « ${sys.frequency} »`);
        if (!RANGE_RE.test(sys.range ?? "")) warn(e, `portée « ${sys.range} » : seul le premier entier est lu`);
        if (/Range \d+\.\d+/.test(sys.range ?? "")) warn(e, `portée décimale « ${sys.range} » : lue comme ${String(sys.range).match(/\d+/)[0]} m`);
        if (/\bField\b/.test(sys.range ?? "") && !Number.isNaN(Number(sys.ac))) warn(e, "portée Field sur une Capacité avec jet : lue comme 1 m");
    }
    if (doc.type === "effect") {
        const d = sys.duration ?? {};
        if (!["rounds", "minutes", "hours", "days", "unlimited", "encounter"].includes(d.unit)) error(e, `durée : unité « ${d.unit} »`);
        if (d.unit === "rounds" && !["turn-start", "turn-end", "round-end"].includes(d.expiry)) error(e, `durée : expiration « ${d.expiry} »`);
    }
}

// ------------------------------------------------------------------ text
/** [pattern, message, level] - applied to names and descriptions, HTML tags removed. */
const TEXT_RULES = [
    [/\bCombat Stages?\b/g, "« Combat Stage » → « Modification de Statistique (MdS) »"],
    [/\bModificateurs? de Stat(?:istique)?s?\b/gi, "« Modificateur de Statistique » → « Modification de Statistique (MdS) »"],
    [/\bModifications? de Stats?\b/g, "« Modification de Stat » → « Modification de Statistique »"],
    [/\bPV Temporaires?\b/g, "« PV Temporaire » → « PV temporaires »"],
    [/\bPVs\b/g, "« PVs » → « PV »"],
    [/\bPokémons\b/g, "« Pokémons » → « Pokémon » (invariable)"],
    [/\bPokéball\b|\bPokeball\b/gi, "« Pokéball » → « Poké Ball »"],
    [/\b\d+\s*\/\s*jours\b/g, "« N/jours » → « N/jour »"],
    [/\b\d+ \/ ?(?:jour|scène|tour)\b|\b\d+\/ (?:jour|scène|tour)\b/g, "fréquence avec espaces → « N/jour », « N/scène », « N/tour »"],
    [/\bvoeu\b/gi, "« voeu » → « Vœu »"],
    [/\bKnowledge\b/g, "« Knowledge » → « Connaissance »"],
    [/\bAcrobatie\b/g, "« Acrobatie » → « Acrobaties »"],
    [/\bAction de Mouvement\b/gi, "« Action de Mouvement » → « Action de Déplacement »"],
    [/\bintéract/gi, "« intéraction » → « interaction »"],
    [/\bEl[ée]mentaire\b/g, "« Elémentaire » → « Élémentaire »"],
    [/\bK\.?O\b(?!\.)/g, "« KO » → « K.O. »"],
    [/\bDD(\d)/g, "« DD50 » → « DD 50 »"],
    [/\bfestival\b/gi, "« style de festival » → « style de concours »"],
    [/\b1\/20(?:ème|e)? de vos PV\b/gi, "« 1/20e de vos PV » → « 1 Fragment de PV »"],
    [/\bcrit(?:ique)? range\b/gi, "« crit range » → « taux de critique »"],
    [/\bstats?\b/g, "« stat » → « statistique »"],
    [/\broll(?:er)?\b/gi, "« roll » → « lancer »"],
    [/\b(?:moves?|abilit(?:y|ies)|capabilit(?:y|ies))\b/gi, "terme anglais → Capacité / Talent / Aptitude"],
    [/\baction de dresseur\b/g, "« action de dresseur » → « Action de Dresseur »"],
    [/\baction de commandement\b/g, "« action de commandement » → « Action de Commandement »"],
    [/\b(?:prendre partie|tout les|tu est|fait parti\b|boulvers)/gi, "faute d'orthographe connue"],
    [/[^\s(«][!?;:](?=\s|$)/gu, "espace manquante avant « ! ? ; : »", "warning", /https?:|@UUID|\[\[|\d:\d/],
    [/ \/ /g, "barre oblique entourée d'espaces"],
    [/\bÉVA\b|\bÉvasion\b/g, "« Évasion (ÉVA) » → « Esquive (ESQ) »"],
    [/\b(?:recentrer|refocus)\b/gi, "« recentrer » / « refocus » → « concentrer »"],
];

function plain(htmlText) {
    return String(htmlText ?? "")
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, "$1")
        .replace(/\[\[[^\]]*\]\]/g, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, " ")
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
        .replace(/[ \t]+/g, " ");
}

for (const e of checked.filter((x) => isItem(x) && !isMarker(x))) {
    const fields = [["nom", e.doc.name], ["description", e.doc.system?.effect]];
    for (const r of e.doc.system?.rules ?? []) if (typeof r.label === "string") fields.push(["label de règle", r.label]);
    for (const [field, raw] of fields) {
        const text = plain(raw);
        for (const [re, message, level = "warning", skip] of TEXT_RULES) {
            for (const m of text.matchAll(re)) {
                const around = text.slice(Math.max(0, m.index - 25), m.index + m[0].length + 25).trim();
                if (skip && skip.test(around)) continue;
                report(level, e, `${field} : ${message} — « …${around}… »`);
            }
        }
    }
}

// ------------------------------------------------------------------ output
const errors = findings.filter((f) => f.level === "error");
if (asJson) {
    console.log(JSON.stringify({ checked: checked.length, existing: existing.length, unverifiable: Object.fromEntries(unverifiable), findings }, null, 2));
} else {
    const byDoc = new Map();
    for (const f of findings) {
        const key = `${f.pack} / ${f.name} (${f.id})`;
        if (!byDoc.has(key)) byDoc.set(key, []);
        byDoc.get(key).push(f);
    }
    for (const [key, list] of byDoc) {
        console.log(key);
        for (const f of list) console.log(`  ${f.level === "error" ? "ERREUR " : "attention"} ${f.message}`);
    }
    for (const [pack, count] of unverifiable) {
        console.log(`(${count} référence(s) vers « ${pack} » non vérifiée(s) : ajouter --existing packs/_source/${pack})`);
    }
    console.log(`\n${checked.length} document(s) vérifié(s), ${existing.length} en référence : ` +
        `${errors.length} erreur(s), ${findings.length - errors.length} avertissement(s).`);
}
process.exit(errors.length ? 1 : 0);
