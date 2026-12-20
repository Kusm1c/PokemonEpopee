/**
 * Epopee: flavour text cut into airy paragraphs (350 characters at most), snippets capped
 * at 250 - the rules of the pe-recherche lot (scripts/twop).
 * Run: node scripts/test-twop-text.mjs
 */
import assert from "node:assert/strict";
import { capText, cleanText, longestParagraph, paragraphs, sentences, PARAGRAPH_MAX } from "./twop/text.mjs";

assert.equal(cleanText("A&nbsp;B<br/>C <a href='x'>D</a>"), "A B\n\nC D");
assert.deepEqual(sentences("Mr. Mime mimes. It is odd! Really? Yes."), ["Mr. Mime mimes.", "It is odd!", "Really?", "Yes."]);

const long = Array.from({ length: 14 }, (_, i) => `Sentence number ${i} tells something about this Pokémon and its habits in the wild.`).join(" ");
const cut = paragraphs(long);
assert.ok(longestParagraph(cut) <= PARAGRAPH_MAX, "paragraphs stay under the limit");
assert.equal(cut.replace(/\n\n/g, " "), long, "no word lost or added");
assert.ok(cut.split("\n\n").length >= 4);

// A single sentence longer than the limit is cut at a clause.
const run = `This sentence, which goes on and on, ${"keeps adding clauses, ".repeat(20)}finally ends.`;
assert.ok(longestParagraph(paragraphs(run)) <= PARAGRAPH_MAX);

// Short text untouched; existing breaks kept.
assert.equal(paragraphs("One. Two."), "One. Two.");
assert.equal(paragraphs("One.\n\nTwo."), "One.\n\nTwo.");

assert.ok(capText("a ".repeat(300), 250).length <= 250);
assert.equal(capText("Short.", 250), "Short.");

console.log("test-twop-text: ok");
