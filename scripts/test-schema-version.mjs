// LATEST_SCHEMA_VERSION must be the version of the newest migration.
// If it lags behind, every migrated document is stamped with the newest migration's version
// but the migration summary compares it to LATEST_SCHEMA_VERSION and counts them all as failed,
// and the world version recorded after a migration is too low.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "module", "migration");
const dir = join(root, "migrations");

const versions = readdirSync(dir)
    .map(f => /^(\d+)-.*\.js$/.exec(f))
    .filter(Boolean)
    .map(m => Number(m[1]) / 1000);
const newest = Math.max(...versions);

const base = readFileSync(join(root, "runner", "base.js"), "utf8");
const latest = Number(/LATEST_SCHEMA_VERSION\s*=\s*([\d.]+)/.exec(base)?.[1]);

// Each migration file must declare the version its number says.
let failed = 0;
for (const f of readdirSync(dir)) {
    const m = /^(\d+)-.*\.js$/.exec(f);
    if (!m) continue;
    const declared = /static version = ([\d.]+)/.exec(readFileSync(join(dir, f), "utf8"));
    if (declared && Math.abs(Number(declared[1]) - Number(m[1]) / 1000) > 1e-9) {
        console.error(`FAIL ${f} declares version ${declared[1]}`);
        failed++;
    }
}

if (latest !== newest) {
    console.error(`FAIL LATEST_SCHEMA_VERSION is ${latest}, the newest migration is ${newest}`);
    failed++;
}

if (failed) process.exit(1);
console.log(`ok: LATEST_SCHEMA_VERSION ${latest} matches the newest migration`);
