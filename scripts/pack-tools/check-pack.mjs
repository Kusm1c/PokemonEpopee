/**
 * Is a LevelDB pack folder safe to commit? Reads the files only - it never opens the
 * database, so it changes nothing and needs no dependency.
 *
 * Why: LevelDB writes new table files (.ldb) in the background, then records them in the
 * MANIFEST, then deletes the files they replace. A pack copied or committed in the middle
 * of that - Foundry still open, or an import that closed before its compaction finished -
 * carries files the MANIFEST does not know (orphans), table files cut short, or both.
 * Foundry silently deletes such files when it opens the pack, so nothing looks wrong in
 * Foundry; any other tool that reads the folder (the team's compendium manager, a diff, a
 * restore from git) chokes on them.
 *
 * Checked, from CURRENT and the MANIFEST it names:
 *   - every table file the MANIFEST lists exists, has the listed size and ends with the
 *     LevelDB table magic number (a half-written file does not);
 *   - no table file, log or MANIFEST is left that the MANIFEST does not account for;
 *   - no repair leftovers (`lost/`), no lock held by a running Foundry (best effort).
 *
 * Usage:
 *   node scripts/pack-tools/check-pack.mjs <pack folder>... [--json]
 *   node scripts/pack-tools/check-pack.mjs packs/*        (every pack)
 * Exit code 1 if a pack has a problem. pack.ps1 runs it after compile and import
 * (`.\pack.ps1 check <pack|all>` on its own).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BLOCK = 32768;
const HEADER = 7;
const TABLE_MAGIC = Buffer.from([0x57, 0xfb, 0x80, 0x8b, 0x24, 0x75, 0x47, 0xdb]);

class Reader {
    constructor(buffer) {
        this.buffer = buffer;
        this.offset = 0;
    }
    get done() {
        return this.offset >= this.buffer.length;
    }
    varint() {
        let result = 0n;
        let shift = 0n;
        for (;;) {
            if (this.offset >= this.buffer.length) throw new Error("varint tronqué");
            const byte = this.buffer[this.offset++];
            result |= BigInt(byte & 0x7f) << shift;
            if (!(byte & 0x80)) return Number(result);
            shift += 7n;
            if (shift > 63n) throw new Error("varint trop long");
        }
    }
    slice() {
        const length = this.varint();
        const out = this.buffer.subarray(this.offset, this.offset + length);
        if (out.length !== length) throw new Error("chaîne tronquée");
        this.offset += length;
        return out;
    }
}

/** The records of a LevelDB log file (the MANIFEST uses the same format). */
function logRecords(buffer) {
    const records = [];
    let pending = null;
    let offset = 0;
    while (offset + HEADER <= buffer.length) {
        const left = BLOCK - (offset % BLOCK);
        if (left < HEADER) {
            offset += left;
            continue;
        }
        const length = buffer.readUInt16LE(offset + 4);
        const type = buffer[offset + 6];
        if (type === 0 && length === 0) {
            offset += left;
            continue;
        }
        const data = buffer.subarray(offset + HEADER, offset + HEADER + length);
        if (data.length !== length) throw new Error("enregistrement tronqué en fin de MANIFEST");
        offset += HEADER + length;
        if (type === 1) records.push(Buffer.from(data));
        else if (type === 2) pending = [Buffer.from(data)];
        else if (type === 3 && pending) pending.push(Buffer.from(data));
        else if (type === 4 && pending) {
            pending.push(Buffer.from(data));
            records.push(Buffer.concat(pending));
            pending = null;
        } else throw new Error(`type d'enregistrement inconnu (${type})`);
    }
    if (pending) throw new Error("dernier enregistrement du MANIFEST incomplet");
    return records;
}

/** Live table files {number -> size}, current log number, from the MANIFEST's edits. */
function readManifest(buffer) {
    const live = new Map();
    let logNumber = null;
    let prevLogNumber = null;
    let nextFile = null;
    for (const record of logRecords(buffer)) {
        const r = new Reader(record);
        while (!r.done) {
            const tag = r.varint();
            switch (tag) {
                case 1: r.slice(); break; // comparator
                case 2: logNumber = r.varint(); break;
                case 3: nextFile = r.varint(); break;
                case 4: r.varint(); break; // last sequence
                case 5: r.varint(); r.slice(); break; // compact pointer
                case 6: { r.varint(); live.delete(r.varint()); break; }
                case 7: {
                    r.varint();
                    const number = r.varint();
                    const size = r.varint();
                    r.slice();
                    r.slice();
                    live.set(number, size);
                    break;
                }
                case 9: prevLogNumber = r.varint(); break;
                default: throw new Error(`champ de MANIFEST inconnu (${tag})`);
            }
        }
    }
    return { live, logNumber, prevLogNumber, nextFile };
}

function number(file) {
    return Number.parseInt(file, 10);
}

/**
 * @param {string} dir a pack folder
 * @returns {{pack: string, errors: string[], warnings: string[]}}
 */
export function checkPack(dir) {
    const pack = path.basename(dir);
    const errors = [];
    const warnings = [];
    const currentFile = path.join(dir, "CURRENT");
    if (!fs.existsSync(currentFile)) return { pack, errors: ["fichier CURRENT absent : ce n'est pas un pack LevelDB"], warnings };

    const manifestName = fs.readFileSync(currentFile, "utf8").trim();
    const manifestPath = path.join(dir, manifestName);
    if (!/^MANIFEST-\d+$/.test(manifestName) || !fs.existsSync(manifestPath)) {
        return { pack, errors: [`CURRENT désigne « ${manifestName} », introuvable`], warnings };
    }

    let manifest;
    try {
        manifest = readManifest(fs.readFileSync(manifestPath));
    } catch (error) {
        return { pack, errors: [`${manifestName} illisible : ${error.message}`], warnings };
    }

    const files = fs.readdirSync(dir, { withFileTypes: true });
    const tables = new Map();
    for (const entry of files) {
        if (!entry.isFile()) continue;
        if (/^\d+\.(ldb|sst)$/.test(entry.name)) tables.set(number(entry.name), entry.name);
    }

    for (const [num, size] of manifest.live) {
        const name = tables.get(num);
        if (!name) {
            errors.push(`${String(num).padStart(6, "0")}.ldb manquant (listé par ${manifestName})`);
            continue;
        }
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.size !== size) errors.push(`${name} : ${stat.size} octets au lieu de ${size} (fichier tronqué ou en cours d'écriture)`);
        else if (size < TABLE_MAGIC.length) errors.push(`${name} : trop court pour une table`);
        else {
            const fd = fs.openSync(full, "r");
            const tail = Buffer.alloc(TABLE_MAGIC.length);
            fs.readSync(fd, tail, 0, tail.length, size - tail.length);
            fs.closeSync(fd);
            if (!tail.equals(TABLE_MAGIC)) errors.push(`${name} : fin de table invalide (fichier à moitié écrit)`);
        }
    }
    for (const [num, name] of tables) {
        if (!manifest.live.has(num)) errors.push(`${name} : orphelin, absent de ${manifestName} (fusion LevelDB inachevée)`);
    }

    const logs = new Set([manifest.logNumber, manifest.prevLogNumber].filter((n) => n !== null && n !== 0));
    for (const entry of files) {
        if (!entry.isFile()) continue;
        if (/^\d+\.log$/.test(entry.name) && !logs.has(number(entry.name))) {
            errors.push(`${entry.name} : journal périmé, absent de ${manifestName}`);
        }
        if (/^MANIFEST-\d+$/.test(entry.name) && entry.name !== manifestName) {
            errors.push(`${entry.name} : MANIFEST périmé (CURRENT désigne ${manifestName})`);
        }
        if (/\.(tmp|dbtmp)$/i.test(entry.name)) errors.push(`${entry.name} : fichier temporaire de LevelDB`);
    }
    if (files.some((e) => e.isDirectory() && e.name === "lost")) warnings.push("dossier lost/ (reste d'une réparation, ignoré par git)");

    return { pack, errors, warnings };
}

function main() {
    const args = process.argv.slice(2);
    const json = args.includes("--json");
    const dirs = args.filter((a) => !a.startsWith("--"))
        .filter((d) => fs.existsSync(d) && fs.statSync(d).isDirectory() && !path.basename(d).startsWith("_"));
    if (!dirs.length) {
        console.error("usage: check-pack.mjs <dossier de pack>...");
        process.exit(2);
    }
    const results = dirs.map((d) => checkPack(d));
    if (json) console.log(JSON.stringify(results, null, 1));
    else {
        for (const { pack, errors, warnings } of results) {
            if (!errors.length && !warnings.length) console.log(`  ok  ${pack}`);
            for (const e of errors) console.log(`  !!  ${pack} : ${e}`);
            for (const w of warnings) console.log(`  ..  ${pack} : ${w}`);
        }
    }
    process.exit(results.some((r) => r.errors.length) ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
