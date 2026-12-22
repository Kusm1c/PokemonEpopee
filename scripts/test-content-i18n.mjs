/**
 * Epopee: content in French and English (content-i18n.js), what an unscanned species sheet
 * hides (species-visibility), and the CT/CS merge of the pe-maitrise lot.
 *   node scripts/test-content-i18n.mjs
 */
import assert from "node:assert/strict";

globalThis.foundry = { utils: { getProperty: (o, k) => k.split(".").reduce((a, b) => a?.[b], o) } };
globalThis.game = { i18n: { lang: "fr" } };

const i18n = await import("../src/module/system/content-i18n.js");
const block = { fr: { name: "Lance-Flammes", system: { effect: "Brûle." } }, en: { name: "Flamethrower" } };
const make = (name, system = {}) => ({ name, _source: { name, flags: { pe: { i18n: block } } }, flags: { pe: { i18n: block } }, system: { ...system } });

// Shown in the client's language, the stored name kept.
let item = make("Flamethrower", { effect: "Burns." });
i18n.applyContentI18n(item);
assert.equal(item.name, "Lance-Flammes");
assert.equal(item.system.effect, "Brûle.");
assert.equal(item._source.name, "Flamethrower");

// A copy's suffix stays; a name the user changed is kept.
item = make("Flamethrower (Feu) [Pyromane]");
i18n.applyContentI18n(item);
assert.equal(item.name, "Lance-Flammes (Feu) [Pyromane]");
item = make("Mon souffle");
i18n.applyContentI18n(item);
assert.equal(item.name, "Mon souffle");

// Another language falls back to English, then to French; a text no language has keeps the stored one.
game.i18n.lang = "de";
item = make("Flamethrower", { effect: "Burns.", db: 9 });
i18n.applyContentI18n(item);
assert.equal(item.name, "Flamethrower");
assert.equal(item.system.effect, "Brûle.");
assert.equal(item.system.db, 9);
game.i18n.lang = "fr";

// A text the client's language leaves empty shows the first language that has one, English before French.
const gaps = { fr: { name: "Pikachu", system: { research: { notes: "Notes FR", diet: "", care: "Soins FR" } } }, en: { name: "Pikachu", system: { research: { notes: "", diet: "Diet EN", care: "Care EN" } } } };
const gappy = { name: "Pikachu", _source: { name: "Pikachu", flags: { pe: { i18n: gaps } } }, flags: { pe: { i18n: gaps } }, system: { research: { notes: "", diet: "", care: "", caution: "" } } };
i18n.applyContentI18n(gappy);
assert.deepEqual(gappy.system.research, { notes: "Notes FR", diet: "Diet EN", care: "Soins FR", caution: "" });
assert.deepEqual(i18n.languageChain({ fr: {}, de: {}, en: {} }, "de"), ["de", "en", "fr"]);
assert.deepEqual(i18n.languageChain({ es: {}, fr: {}, en: {} }, "fr"), ["fr", "en", "es"]);
// An edit of a text shown from English goes back to English.
assert.deepEqual(i18n.routeLocalizedUpdate(gappy, { "system.research.diet": "Diet EN 2", "system.research.notes": "Notes FR 2" }),
    { "flags.pe.i18n.en.system.research.diet": "Diet EN 2", "flags.pe.i18n.fr.system.research.notes": "Notes FR 2" });

// An edit goes to the language it was read in.
item = make("Flamethrower", { effect: "Burns." });
i18n.applyContentI18n(item);
assert.deepEqual(i18n.routeLocalizedUpdate(item, { name: "Lance-Flammes", "system.effect": "Brûle fort.", "system.db": 9 }),
    { "flags.pe.i18n.fr.system.effect": "Brûle fort.", "system.db": 9 });
assert.deepEqual(i18n.routeLocalizedUpdate(item, { name: "Lance-Feu" }), { "flags.pe.i18n.fr.name": "Lance-Feu" });

// Every name of an index entry, for the searches.
assert.deepEqual(i18n.allNames({ name: "Lance-Flammes", peBaseName: "Flamethrower", flags: { pe: { i18n: block } } }).sort(),
    ["Flamethrower", "Lance-Flammes"]);
const entry = i18n.localizeEntry({ name: "Flamethrower", flags: { pe: { i18n: block } } });
assert.equal(entry.name, "Lance-Flammes");
assert.equal(entry.peBaseName, "Flamethrower");
assert.equal(i18n.foldText("Électhor"), "electhor");

// Unscanned species: names and descriptions wait for a scan; the GM level is never reached.
const { hiddenForState, defaultVisibility } = await import("../src/module/apps/species-visibility/visibility.js");
const unknown = hiddenForState(0);
assert.ok(unknown.name && unknown.description && unknown.notes && unknown.evolutionNames);
assert.ok(!unknown.sprite && !unknown.stats && !unknown.moves);
assert.deepEqual(hiddenForState(1), {});
const table = { ...defaultVisibility(), care: "owned", stats: "gm" };
assert.ok(hiddenForState(1, table).care && hiddenForState(1, table).stats);
assert.ok(!hiddenForState(2, table).care && hiddenForState(2, table).stats);

// CT/CS merged into the mastery list, without duplicates (natural "-n" slugs too).
const { mergeMastery } = await import("./species/build-mastery-lot.mjs");
assert.equal(mergeMastery([{ slug: "a" }], []), null);
assert.deepEqual(mergeMastery([{ slug: "cut-n", uuid: "u1" }], [{ slug: "cut", uuid: "u2" }, { slug: "fly", uuid: "u3" }, { slug: "x", uuid: "u1" }]),
    [{ slug: "cut-n", uuid: "u1" }, { slug: "fly", uuid: "u3" }]);

console.log("content-i18n: ok");
