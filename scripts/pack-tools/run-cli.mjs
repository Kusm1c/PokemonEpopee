/**
 * Calls the official Foundry CLI's extractPack / compilePack.
 *
 * The CLI's own `fvtt` binary expects a configured data path and a "current package",
 * which is machinery this repo does not need - the pack directories are right here. Its
 * documented API does the same work in two calls, so that is what this uses.
 *
 * "import" is not part of the official CLI: it adds or replaces the given documents and
 * leaves the rest of the pack alone (see import-docs.mjs). "check" reads pack folders and
 * fails if one is not safe to commit (see check-pack.mjs).
 *
 * Invoked by pack.ps1, which supplies Foundry's Node and links the dependencies.
 */
import { extractPack, compilePack } from "./fvtt-cli/index.mjs";
import { importDocs } from "./import-docs.mjs";
import { checkPack } from "./check-pack.mjs";

const [command, source, destination] = process.argv.slice(2);

if (command === "check") {
    const results = process.argv.slice(3).map((dir) => checkPack(dir));
    for (const { pack, errors, warnings } of results) {
        if (!errors.length) console.log(`  ok  ${pack}`);
        for (const error of errors) console.error(`  !!  ${pack} : ${error}`);
        for (const warning of warnings) console.log(`  ..  ${pack} : ${warning}`);
    }
    process.exit(results.some((r) => r.errors.length) ? 1 : 0);
}

if (!command || !source || !destination) {
    console.error("usage: run-cli.mjs extract|compile|import <source> <destination>");
    process.exit(1);
}

try {
    if (command === "extract") {
        await extractPack(source, destination, { log: true });
    } else if (command === "compile") {
        await compilePack(source, destination, { log: true });
    } else if (command === "import") {
        await importDocs(source, destination, { log: true });
    } else {
        console.error(`unknown command: ${command}`);
        process.exit(1);
    }
} catch (error) {
    console.error("ERREUR:", error.message);
    process.exit(1);
}
