/**
 * The rulebook: docs/livre-de-regles/*.md -> the journal of the lot packs/_import/pe-livre-regles.
 *
 *   node scripts/livre/build.mjs           fills the generated blocks of the chapters, then writes the lot
 *   node scripts/livre/build.mjs --check   writes nothing ; fails when a chapter or the lot is out of date
 *
 * A chapter is one journal page, named by its first line ("# Titre"). Its number, the start of the file
 * name, gives its order and its id: renaming a chapter keeps the links to it.
 *
 * Between `<!-- gen:nom -->` and `<!-- /gen -->`, the text is computed from the code (tables.mjs): change
 * the code, not the table. Links: `[Dégâts](11-degats.md)` to a chapter, `[Brûlure](pe:effects/<id>)` to an
 * item of a compendium.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { markdownToHtml } from "./markdown.mjs";
import { render } from "./tables.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SOURCE = join(root, "docs", "livre-de-regles");
const LOT = join(root, "packs", "_import", "pe-livre-regles", "journals", "livre.json");
const JOURNAL_ID = "peLivreDeRegles1";
const JOURNAL_NAME = "Livre de règles de Pokémon Épopée";

const pageId = (number) => `peLivrePage${String(number).padStart(5, "0")}`;
const isChapter = (file) => /^\d{2}-.*\.md$/.test(file);

/** The chapters, their generated blocks up to date. */
function readChapters() {
    return readdirSync(SOURCE).filter(isChapter).sort().map((file) => {
        const stored = readFileSync(join(SOURCE, file), "utf8").replace(/\r\n/g, "\n");
        const text = stored.replace(/<!-- gen:([\w-]+) -->[\s\S]*?<!-- \/gen -->/g, (_, name) => `<!-- gen:${name} -->\n${render(name)}\n<!-- /gen -->`);
        const title = /^# (.+)$/m.exec(text)?.[1];
        if (!title) throw new Error(`${file} : pas de titre.`);
        return { file, number: Number(file.slice(0, 2)), title, text, stale: text !== stored };
    });
}

function buildJournal(chapters) {
    const byFile = new Map(chapters.map((c) => [c.file, c]));
    const link = (from) => (href, label) => {
        const item = /^pe:([\w-]+)\/(\w{16})$/.exec(href);
        if (item) return `@UUID[Compendium.pe.${item[1]}.Item.${item[2]}]{${label}}`;
        const chapter = byFile.get(href);
        if (chapter) return `@UUID[Compendium.pe.journals.JournalEntry.${JOURNAL_ID}.JournalEntryPage.${pageId(chapter.number)}]{${label}}`;
        throw new Error(`${from} : lien inconnu « ${href} ».`);
    };
    const pages = chapters.map((chapter, index) => ({
        _key: `!journal.pages!${JOURNAL_ID}.${pageId(chapter.number)}`,
        _id: pageId(chapter.number),
        name: chapter.title,
        type: "text",
        title: { show: true, level: 1 },
        text: { format: 1, content: markdownToHtml(chapter.text.replace(/^# .+\n/m, ""), { link: link(chapter.file) }) },
        sort: (index + 1) * 100000,
        ownership: { default: -1 },
        flags: { pe: { livre: chapter.file } }
    }));
    return [{
        _key: `!journal!${JOURNAL_ID}`,
        _id: JOURNAL_ID,
        name: JOURNAL_NAME,
        pages: pages.map((p) => p._id),
        folder: null,
        sort: -100000,
        ownership: { default: 0 },
        flags: { core: { sheetClass: "pe.PTURuleBookJournal" } }
    }, ...pages];
}

const serialize = (docs) => `${JSON.stringify(docs, null, 1)}\n`;

/** What is out of date: chapters whose generated blocks changed, and the lot. */
function outdated() {
    const chapters = readChapters();
    const lot = serialize(buildJournal(chapters));
    const stale = chapters.filter((c) => c.stale).map((c) => c.file);
    if (!existsSync(LOT) || readFileSync(LOT, "utf8").replace(/\r\n/g, "\n") !== lot) stale.push("pe-livre-regles/journals/livre.json");
    return { chapters, lot, stale };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    const { chapters, lot, stale } = outdated();
    if (process.argv.includes("--check")) {
        if (stale.length) {
            console.error(`À régénérer (node scripts/livre/build.mjs) :\n  - ${stale.join("\n  - ")}`);
            process.exit(1);
        }
        console.log(`Livre à jour : ${chapters.length} chapitres.`);
    }
    else {
        for (const chapter of chapters) if (chapter.stale) writeFileSync(join(SOURCE, chapter.file), chapter.text);
        mkdirSync(dirname(LOT), { recursive: true });
        writeFileSync(LOT, lot);
        console.log(`${chapters.length} chapitres, ${stale.length ? stale.join(", ") : "rien de changé"}.`);
    }
}

export { JOURNAL_ID, LOT, SOURCE, buildJournal, outdated, readChapters };
