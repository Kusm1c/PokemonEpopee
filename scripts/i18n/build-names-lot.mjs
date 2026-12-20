/**
 * Build the `pe-noms` lot: the French and English names of every item of the Item packs,
 * from the table scripts/i18n/names.json, as compare-and-set patches.
 *
 *   node scripts/i18n/build-names-lot.mjs [--names scripts/i18n/names.json] [--out packs/_import/pe-noms]
 *
 * Table: { "<pack>": { "<_id>": { "name": stored name, "fr": …, "en": …, "machine": ["fr"|"en"] } } }
 * (species rows may also carry categoryFr / categoryEn: official categories, used by pe-recherche).
 *
 * Per item, the patch sets (only if still absent, `expect: null`):
 *   flags.pe.i18n.fr.name, flags.pe.i18n.en.name   shown by src/module/system/content-i18n.js
 *   flags.pe.i18nMachine.names                       languages machine-translated, to review
 * The stored name (`name`) does not change. A row whose stored name no longer matches the
 * pack (renamed since the table was made) is still written: the name is checked by `name`.
 */
import fs from "node:fs";
import path from "node:path";

function args(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i++) {
        if (argv[i].startsWith("--")) out[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    }
    return out;
}

function main() {
    const o = args(process.argv.slice(2));
    const root = process.cwd();
    const table = JSON.parse(fs.readFileSync(o.names ?? path.join(root, "scripts/i18n/names.json"), "utf8"));
    const outDir = o.out ?? path.join(root, "packs/_import/pe-noms");
    const stats = {};
    for (const [pack, rows] of Object.entries(table)) {
        const docs = [];
        let machine = 0;
        for (const [id, row] of Object.entries(rows)) {
            if (!row.fr || !row.en) continue;
            const ops = [
                { path: "flags.pe.i18n.fr.name", expect: null, set: row.fr },
                { path: "flags.pe.i18n.en.name", expect: null, set: row.en },
                { path: "flags.pe.i18nMachine.names", expect: null, set: row.machine ?? [] }
            ];
            if ((row.machine ?? []).length) machine++;
            docs.push({ _key: `!items!${id}`, _id: id, name: row.name, _ops: ops });
        }
        const dir = path.join(outDir, pack);
        fs.mkdirSync(dir, { recursive: true });
        for (const old of fs.readdirSync(dir)) if (old.endsWith(".patches.json")) fs.rmSync(path.join(dir, old));
        fs.writeFileSync(path.join(dir, "noms.patches.json"), `[\n${docs.map((d) => JSON.stringify(d)).join(",\n")}\n]\n`);
        stats[pack] = { items: docs.length, machine };
    }
    const rows = Object.entries(stats).map(([pack, s]) => `| \`${pack}\` | ${s.items} | ${s.machine} |`).join("\n");
    fs.writeFileSync(path.join(outDir, "README.md"), `# Lot pe-noms : noms en français et en anglais

Généré le ${new Date().toISOString().slice(0, 10)} par \`scripts/i18n/build-names-lot.mjs\` à partir de
\`scripts/i18n/names.json\` (voir \`scripts/i18n/README.md\`). Ne pas éditer à la main : corriger la
table, puis relancer le générateur.

Chaque objet reçoit \`flags.pe.i18n.fr.name\` et \`flags.pe.i18n.en.name\` (seulement s'ils sont encore
absents) ; son nom stocké ne change pas. Foundry affiche le nom de la langue du client et trouve
l'objet par l'un ou l'autre dans les recherches (\`src/module/system/content-i18n.js\`).
\`flags.pe.i18nMachine.names\` liste les langues traduites automatiquement, à relire.

Import, Foundry fermé : \`.\\scripts\\pack-tools\\pack.ps1 import pe-noms\`

| Pack | Objets | Dont traduction automatique |
|---|---|---|
${rows}
`);
    console.log(JSON.stringify(stats));
}

main();
