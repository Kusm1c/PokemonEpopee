// The rulebook: chapters and lot up to date with the code, links that lead somewhere, one page per
// chapter. Run: node scripts/test-livre.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { JOURNAL_ID, LOT, SOURCE, buildJournal, outdated, readChapters } from "./livre/build.mjs";
import { markdownToHtml } from "./livre/markdown.mjs";

const chapters = readChapters();
const [entry, ...pages] = buildJournal(chapters);

test("the generated blocks and the lot are up to date (else: node scripts/livre/build.mjs)", () => {
    assert.ok(existsSync(LOT));
    assert.deepEqual(outdated().stale, []);
});

test("one page per chapter, numbered without a gap", () => {
    assert.deepEqual(chapters.map((c) => c.number), chapters.map((_, i) => i + 1));
    assert.deepEqual(entry.pages, pages.map((p) => p._id));
    assert.equal(new Set(entry.pages).size, chapters.length);
    for (const page of pages) {
        assert.match(page._id, /^\w{16}$/);
        assert.equal(page._key, `!journal.pages!${JOURNAL_ID}.${page._id}`);
        assert.ok(page.text.content.length > 200, page.name);
    }
});

test("nothing unfinished is left in the text", () => {
    for (const file of readdirSync(SOURCE)) {
        const text = readFileSync(`${SOURCE}/${file}`, "utf8");
        assert.doesNotMatch(text, /\[\[|TODO|undefined|NaN|\bnull\b/, file);
    }
    for (const page of pages) {
        assert.doesNotMatch(page.text.content, /\]\(|\*\*|<!--|\| ---/, page.name);
        for (const tag of ["table", "ul", "ol", "strong", "em", "blockquote", "p"]) {
            const count = (re) => (page.text.content.match(re) ?? []).length;
            assert.equal(count(new RegExp(`<${tag}[ >]`, "g")), count(new RegExp(`</${tag}>`, "g")), `${page.name} : <${tag}>`);
        }
    }
});

test("the words of the lexicon", () => {
    for (const { file, text } of chapters) {
        // Chapter 28 quotes PTR in its conversion table.
        if (file.startsWith("28-")) continue;
        assert.doesNotMatch(text, /\bÉvasion\b|\bÉVA\b|\brounds?\b|\bPokémons\b(?!\*\*)/, file);
    }
});

test("the Markdown the chapters use", () => {
    const html = markdownToHtml("Un *mot*, **deux** et [un lien](01-a.md).\n\n| A | B |\n| --- | --- |\n| 1 | une phrase assez longue pour être lue |", { link: (href, label) => `@${href}{${label}}` });
    assert.match(html, /<p>Un <em>mot<\/em>, <strong>deux<\/strong> et @01-a\.md\{un lien\}\.<\/p>/);
    assert.match(html, /<th>A<\/th><th style="text-align: left">B<\/th>/);
});
