/**
 * Add or update documents in a compendium pack WITHOUT touching the others.
 *
 * `compile` rebuilds a pack from a full extract and deletes every entry that is not in
 * the source folder. That is right for a round trip (extract -> edit -> compile), wrong
 * for delivering a batch of new content into a pack that may have been edited in Foundry
 * since the last extract. `import` only writes the documents it is given:
 *
 *   - a document whose key is new is created;
 *   - a document whose key already exists is replaced (re-running an import is safe);
 *   - nothing else in the pack is read, changed or deleted.
 *
 * Two special kinds of file let a lot fix documents it did not create:
 *
 *   - a deletion marker, `{"_key": "!items!<id>", "_id": "<id>", "_delete": true}`,
 *     removes that document if it is there (a lot can retire what an earlier version of
 *     itself added);
 *   - a patch, `{"_key": ..., "_id": ..., "_ops": [{"path": "system.ac", "expect": "2",
 *     "set": "5"}, ...]}`, changes single fields. Each operation only applies when the field
 *     still holds `expect` (compare-and-set): a field edited in Foundry since the lot was
 *     built is reported as a conflict and left alone. An operation without `expect`
 *     always applies. A field already holding `set` counts as done, so re-running is safe.
 *     `"expect": null` means "still absent": it also matches a field that does not exist,
 *     which is how a lot adds a new field without overwriting one filled in Foundry since.
 *     An operation `{"path": "system.capabilities.other", "add": {"slug": "...", "uuid": "..."}}` appends
 *     that element to a list, unless one with the same `slug` is already there (then it counts as done).
 *
 * A journal is an entry ("!journal!<id>") whose `pages` holds the ids of its pages, and one
 * document per page ("!journal.pages!<journal id>.<page id>", `_id` the page's). The entry names
 * every page it has: a page it no longer names is deleted with it. A page alone can be patched, or
 * replaced when its journal already names it.
 *
 * A file may hold a single document or an array of documents.
 *
 * Source files are the fvtt-cli extract format: one JSON per document, with `_key`
 * ("!items!<id>", "!folders!<id>"). Documents with embedded documents (an item carrying
 * active effects) are refused: the hierarchy mapping of the official CLI is not
 * reproduced here.
 *
 * Invoked through run-cli.mjs ("import"), itself called by pack.ps1. FOUNDRY MUST BE
 * CLOSED: LevelDB allows a single writer.
 *
 * The pack is left fully compacted and checked before this returns (see compactAndClose):
 * a batch alone leaves its data in the .log and lets LevelDB merge files in the background,
 * and a commit taken while that merge runs carries half-written .ldb files.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { checkPack } from "./check-pack.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
// classic-level lives with the vendored CLI, not next to this file.
const require = createRequire(path.join(here, "fvtt-cli", "package.json"));
const { ClassicLevel } = require("classic-level");

const EMBEDDED = ["effects", "items", "pages", "results", "sounds", "cards", "drawings", "notes",
    "regions", "tiles", "tokens", "walls", "lights", "levels"];

function listJson(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return listJson(full);
        return entry.name.endsWith(".json") ? [full] : [];
    });
}

/** classic-level 3 returns undefined for a missing key; older versions throw. */
async function has(db, key) {
    try {
        return (await db.get(key)) !== undefined;
    } catch (error) {
        if (error?.code === "LEVEL_NOT_FOUND") return false;
        throw error;
    }
}

function segments(dotted) {
    return String(dotted).split(".");
}

function getPath(object, dotted) {
    let current = object;
    for (const key of segments(dotted)) {
        if (current === null || typeof current !== "object") return undefined;
        current = current[key];
    }
    return current;
}

function setPath(object, dotted, value) {
    const keys = segments(dotted);
    let current = object;
    for (const [index, key] of keys.slice(0, -1).entries()) {
        if (current[key] === null || typeof current[key] !== "object") {
            current[key] = /^\d+$/.test(keys[index + 1]) ? [] : {};
        }
        current = current[key];
    }
    current[keys.at(-1)] = value;
}

/** Order-insensitive for object keys, order-sensitive for arrays. A missing field equals null. */
function sameValue(a, b) {
    if (a === undefined) a = null;
    if (b === undefined) b = null;
    if (a === b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => sameValue(a[key], b[key]));
}

/**
 * Apply a patch's operations to a stored document.
 * @returns {{changed: boolean, applied: number, done: number, conflicts: string[]}}
 */
function applyOps(stored, ops, label) {
    let changed = false;
    let applied = 0;
    let done = 0;
    const conflicts = [];
    for (const op of ops) {
        const current = getPath(stored, op.path);
        if ("add" in op) {
            // Append an element to a list, unless one with the same `slug` (or the same value) is already there.
            // The field stays untouched when it is not a list; an absent one becomes a list of one.
            if (current !== undefined && current !== null && !Array.isArray(current)) {
                conflicts.push(`${label} : ${op.path} n'est pas une liste (laissé tel quel)`);
                continue;
            }
            const list = Array.isArray(current) ? current : [];
            const present = list.some((entry) => (op.add?.slug !== undefined ? entry?.slug === op.add.slug : sameValue(entry, op.add)));
            if (present) {
                done++;
                continue;
            }
            setPath(stored, op.path, [...list, structuredClone(op.add)]);
            changed = true;
            applied++;
            continue;
        }
        if (sameValue(current, op.set)) {
            done++;
            continue;
        }
        if ("expect" in op && !sameValue(current, op.expect)) {
            conflicts.push(`${label} : ${op.path} vaut ${JSON.stringify(current)}, attendu ${JSON.stringify(op.expect)} (laissé tel quel)`);
            continue;
        }
        setPath(stored, op.path, structuredClone(op.set));
        changed = true;
        applied++;
    }
    return { changed, applied, done, conflicts };
}

/** What a document's key says it is: `kind` "items", "folders", "journal" or "page", its id, a page's journal. */
function readKey(key) {
    const page = /^!journal\.pages!([^.!]+)\.([^.!]+)$/.exec(key ?? "");
    if (page) return { kind: "page", journal: page[1], id: page[2] };
    const entry = /^!(items|folders|journal)!([^.!]+)$/.exec(key ?? "");
    return entry ? { kind: entry[1], id: entry[2] } : null;
}

/** `pages` of a journal, as ids. Anything else (embedded pages) is refused: Foundry would not find them. */
function pageIds(doc, label) {
    const pages = doc.pages ?? [];
    if (!Array.isArray(pages) || pages.some((id) => typeof id !== "string")) {
        throw new Error(`${label} : « pages » doit être la liste des identifiants des pages.`);
    }
    return pages;
}

/**
 * Leave the pack in a state that is safe to commit: every write flushed into .ldb tables,
 * every merge finished, no file the MANIFEST does not know.
 *
 * - `compactRange` over the whole key space flushes the memtable and merges every level,
 *   and resolves only once that is done - unlike background compaction, which `close()`
 *   may cut short, leaving a half-written table behind;
 * - reopening runs LevelDB's own clean-up (obsolete tables, logs and manifests deleted);
 * - then the folder is checked file by file (check-pack.mjs), and any problem fails the
 *   import loudly instead of reaching git.
 */
export async function compactAndClose(db, pack) {
    // Same calls as the official CLI's compactClassicLevel, after `compile`.
    const forward = db.keys({ limit: 1, fillCache: false });
    const first = await forward.next();
    await forward.close();
    const backward = db.keys({ limit: 1, reverse: true, fillCache: false });
    const last = await backward.next();
    await backward.close();
    if (first && last) await db.compactRange(first, last, { keyEncoding: "utf8" });
    await db.close();

    const again = new ClassicLevel(pack, { keyEncoding: "utf8", valueEncoding: "json" });
    await again.open();
    await again.close();

    const { errors } = checkPack(pack);
    if (errors.length) {
        throw new Error(`pack ${path.basename(pack)} incohérent après l'import, NE PAS COMMITER :\n  - ${errors.join("\n  - ")}`);
    }
}

/**
 * @param {string} source  folder of JSON documents
 * @param {string} pack    LevelDB pack folder (packs/<name>)
 * @param {{log?: boolean, dryRun?: boolean}} [options]
 * @returns {Promise<{created: string[], updated: string[], deleted: string[], patched: string[], conflicts: string[]}>}
 */
export async function importDocs(source, pack, { log = true, dryRun = false } = {}) {
    if (!fs.existsSync(path.join(pack, "CURRENT"))) {
        throw new Error(`'${pack}' n'est pas un pack LevelDB (fichier CURRENT absent).`);
    }

    // A file holds one document, or an array of them (a lot of patches in one file).
    const docs = listJson(source).flatMap((file) => {
        const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
        return (Array.isArray(parsed) ? parsed : [parsed]).map((doc) => ({ file, doc }));
    }).map(({ file, doc }) => {
        const target = readKey(doc._key);
        if (!target) throw new Error(`${path.basename(file)} : _key absent ou non géré (« ${doc._key} »).`);
        if (target.id !== doc._id) throw new Error(`${path.basename(file)} : _key et _id ne correspondent pas.`);
        for (const field of EMBEDDED) {
            if (field === "pages" && target.kind === "journal") {
                pageIds(doc, path.basename(file));
                continue;
            }
            if (Array.isArray(doc[field]) && doc[field].length > 0) {
                throw new Error(`${path.basename(file)} : documents embarqués (${field}) non gérés par import.`);
            }
        }
        return { file, doc, target };
    });

    const keys = new Map();
    for (const { file, doc } of docs) {
        if (keys.has(doc._key)) throw new Error(`${path.basename(file)} : clé ${doc._key} en double dans la source.`);
        keys.set(doc._key, doc);
    }

    const db = new ClassicLevel(pack, { keyEncoding: "utf8", valueEncoding: "json" });
    await db.open();
    const created = [];
    const updated = [];
    const deleted = [];
    const patched = [];
    const conflicts = [];
    const missing = [];
    try {
        // A journal and its pages go together: a page nobody names is invisible, a named page that
        // does not exist breaks the journal.
        const writes = (doc) => !doc._delete && !Array.isArray(doc._ops);
        for (const { file, doc, target } of docs) {
            if (!writes(doc)) continue;
            if (target.kind === "journal") {
                for (const id of pageIds(doc, path.basename(file))) {
                    const key = `!journal.pages!${doc._id}.${id}`;
                    const inLot = keys.get(key);
                    if (inLot ? inLot._delete : !(await has(db, key))) throw new Error(`${path.basename(file)} : page ${id} absente du lot et du pack.`);
                }
            }
            if (target.kind === "page") {
                const key = `!journal!${target.journal}`;
                const inLot = keys.get(key);
                const journal = inLot && writes(inLot) ? inLot : (await has(db, key)) ? await db.get(key) : null;
                if (!journal?.pages?.includes(target.id)) throw new Error(`${path.basename(file)} : le journal ${target.journal} ne nomme pas la page ${target.id}.`);
            }
        }

        const batch = db.batch();
        for (const { doc, target } of docs) {
            const key = doc._key;
            const label = `${key} (${doc.name ?? ""})`;
            const exists = await has(db, key);

            // The pages a journal had and no longer names (all of them when it is deleted).
            if (target.kind === "journal" && exists && !Array.isArray(doc._ops)) {
                const kept = new Set(doc._delete ? [] : doc.pages ?? []);
                for (const id of (await db.get(key)).pages ?? []) {
                    const pageKey = `!journal.pages!${doc._id}.${id}`;
                    if (kept.has(id) || keys.get(pageKey)?._delete || !(await has(db, pageKey))) continue;
                    batch.del(pageKey);
                    deleted.push(`${pageKey} (page de ${doc.name ?? doc._id})`);
                }
            }

            if (doc._delete === true) {
                if (exists) {
                    batch.del(key);
                    deleted.push(label);
                }
                continue;
            }

            if (Array.isArray(doc._ops)) {
                if (!exists) {
                    missing.push(label);
                    continue;
                }
                const stored = await db.get(key);
                const result = applyOps(stored, doc._ops, label);
                conflicts.push(...result.conflicts);
                if (result.changed) {
                    batch.put(key, stored);
                    patched.push(`${label} [${result.applied} modif.${result.done ? `, ${result.done} deja faite(s)` : ""}]`);
                }
                continue;
            }

            const value = structuredClone(doc);
            delete value._key;
            (exists ? updated : created).push(label);
            batch.put(key, value);
        }
        if (dryRun) await batch.close();
        else await batch.write();
    } catch (error) {
        await db.close();
        throw error;
    }
    const changed = created.length + updated.length + patched.length + deleted.length > 0;
    if (dryRun || !changed) await db.close();
    else await compactAndClose(db, pack);

    if (log) {
        for (const line of created) console.log(`  + ${line}`);
        for (const line of updated) console.log(`  ~ ${line}`);
        for (const line of patched) console.log(`  * ${line}`);
        for (const line of deleted) console.log(`  - ${line}`);
        for (const line of missing) console.log(`  ? ${line} : absent du pack, correctif ignore`);
        for (const line of conflicts) console.log(`  ! ${line}`);
        console.log(`${path.basename(pack)} : ${created.length} cree(s), ${updated.length} mis a jour, ${patched.length} corrige(s), ${deleted.length} supprime(s)`
            + `${conflicts.length ? `, ${conflicts.length} conflit(s)` : ""}${dryRun ? " (simulation)" : ""}.`);
    }
    return { created, updated, deleted, patched, conflicts, missing };
}
