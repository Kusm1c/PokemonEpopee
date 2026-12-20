/**
 * Build the `pe-maitrise` lot: the CT/CS list of each species (system.moves.machine) is
 * merged into its "Capacités de Maîtrise" list (system.moves.tutor), then emptied.
 *
 *   node scripts/species/build-mastery-lot.mjs --species packs/_source/species [--out packs/_import/pe-maitrise]
 *
 * --species: a folder extracted with `pack.ps1 extract` or a JSON array.
 *
 * Order: the tutor list as it is, then each CT/CS move it does not hold yet. A move counts as
 * held when its uuid is there, or its slug (a natural tutor move is "<slug>-n").
 * Both arrays are compare-and-set: a list changed in Foundry meanwhile is kept (conflict).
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

function loadDocs(location) {
    if (!location || !fs.existsSync(location)) throw new Error(`introuvable : ${location}`);
    if (fs.statSync(location).isDirectory()) {
        const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
            const full = path.join(dir, e.name);
            return e.isDirectory() ? walk(full) : e.name.endsWith(".json") ? [full] : [];
        });
        return walk(location).flatMap((file) => [JSON.parse(fs.readFileSync(file, "utf8"))].flat());
    }
    return [JSON.parse(fs.readFileSync(location, "utf8"))].flat();
}

const bareSlug = (slug) => String(slug ?? "").replace(/-n$/, "");

/** The merged list, or null when there is nothing to merge. */
export function mergeMastery(tutor = [], machine = []) {
    if (!machine?.length) return null;
    const merged = [...(tutor ?? [])];
    const uuids = new Set(merged.map((m) => m.uuid).filter(Boolean));
    const slugs = new Set(merged.map((m) => bareSlug(m.slug)).filter(Boolean));
    for (const move of machine) {
        if ((move.uuid && uuids.has(move.uuid)) || slugs.has(bareSlug(move.slug))) continue;
        merged.push(move);
        if (move.uuid) uuids.add(move.uuid);
        slugs.add(bareSlug(move.slug));
    }
    return merged;
}

function main() {
    const o = args(process.argv.slice(2));
    const root = process.cwd();
    const species = loadDocs(o.species ?? path.join(root, "packs/_source/species"))
        .filter((d) => d.type === "species" && String(d._key ?? "!items!").startsWith("!items!"));
    const outDir = o.out ?? path.join(root, "packs/_import/pe-maitrise");
    const docs = [];
    let added = 0;
    for (const s of species.sort((a, b) => a.system.number - b.system.number || a.name.localeCompare(b.name))) {
        const tutor = s.system.moves?.tutor ?? [];
        const machine = s.system.moves?.machine ?? [];
        const merged = mergeMastery(tutor, machine);
        if (!merged) continue;
        added += merged.length - tutor.length;
        docs.push({
            _key: `!items!${s._id}`, _id: s._id, name: s.name, _ops: [
                { path: "system.moves.tutor", expect: tutor, set: merged },
                { path: "system.moves.machine", expect: machine, set: [] }
            ]
        });
    }
    const dir = path.join(outDir, "species");
    fs.mkdirSync(dir, { recursive: true });
    // One file per block of 200 species, one document per line: smaller diffs, readable.
    for (const old of fs.readdirSync(dir)) if (old.endsWith(".patches.json")) fs.rmSync(path.join(dir, old));
    for (let i = 0; i < docs.length; i += 200) {
        const part = docs.slice(i, i + 200).map((d) => JSON.stringify(d)).join(",\n");
        fs.writeFileSync(path.join(dir, `maitrise-${String(i / 200 + 1).padStart(2, "0")}.patches.json`), `[\n${part}\n]\n`);
    }
    fs.writeFileSync(path.join(outDir, "README.md"), `# Lot pe-maitrise : CT/CS fusionnées dans les Capacités de Maîtrise

Généré le ${new Date().toISOString().slice(0, 10)} par \`scripts/species/build-mastery-lot.mjs\`. Ne pas éditer à la main.

Pour chaque espèce qui a une liste CT/CS (\`system.moves.machine\`), ses Capacités sont ajoutées à
la fin de ses Capacités de Maîtrise (\`system.moves.tutor\`), sans doublon (même uuid, ou même
slug, \`-n\` des Capacités naturelles ignoré), puis la liste CT/CS est vidée. Les deux listes sont
comparées avant écriture : une liste modifiée entre-temps dans Foundry est gardée (conflit).

Import, Foundry fermé : \`.\\scripts\\pack-tools\\pack.ps1 import pe-maitrise\`

| | |
|---|---|
| Espèces modifiées | ${docs.length} |
| Capacités ajoutées aux Capacités de Maîtrise | ${added} |
`);
    console.log(JSON.stringify({ species: docs.length, added }));
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) main();
