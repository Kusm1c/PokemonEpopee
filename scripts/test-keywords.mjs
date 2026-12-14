import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addAliases, addTagAliases, hasKeyword, keywordKey, normalizeKeyword, tagWordKey } from "../src/module/keywords/index.js";
import { canonicalRange, legacyKey, parseTag } from "../src/module/keywords/tags.js";
import { isModerate } from "../src/module/combat-math/formula.js";

let failures = 0;
function test(name, fn) {
    try { fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

// What loadKeywordAliases() does in Foundry: every language file feeds the same table.
for (const lang of ["en", "fr"]) {
    const json = JSON.parse(readFileSync(new URL(`../static/lang/${lang}.json`, import.meta.url), "utf8"));
    addTagAliases(json.PTU.Epopee.MoveTags);
    addAliases(json.PTU.Epopee.Keywords);
}

test("matching ignores case, accents and spacing", () => {
    assert.equal(normalizeKeyword("  À  Distance "), "a-distance");
    assert.equal(normalizeKeyword("Modéré"), normalizeKeyword("modere"));
});

test("an English and a French spelling resolve to the same key", () => {
    assert.equal(keywordKey("Ranged"), "ranged-launching-distance");
    assert.equal(keywordKey("à distance"), "ranged-launching-distance");
    assert.equal(keywordKey("Classe"), "class");
    assert.equal(keywordKey("Cinq Coups"), "five-strike");
    assert.equal(keywordKey("Not a keyword"), null);
});

test("hasKeyword finds a keyword in any of its spellings", () => {
    assert.ok(hasKeyword(["Feature", "Classe"], "class"));
    assert.ok(hasKeyword(["Class"], "class"));
    assert.ok(!hasKeyword(["Feature"], "class"));
    assert.ok(!hasKeyword(undefined, "class"));
});

test("Puissant / Powerful switch a move off Moderate", () => {
    assert.equal(isModerate(["Puissant"]), false);
    assert.equal(isModerate(["POWERFUL"]), false);
    assert.equal(isModerate([]), true);
});

test("a range written in French reads as the English one", () => {
    assert.equal(canonicalRange("Mêlée, 1 cible"), "Melee, 1 Target");
    assert.equal(canonicalRange("Portée 6, Détonation 3"), "Range 6, Blast 3");
    // Words Epopee dropped, still on existing actors.
    assert.equal(canonicalRange("Portée 6, Zone à distance 3"), "Range 6, Blast 3");
    assert.equal(canonicalRange("Range 6, Ranged Blast 3"), "Range 6, Blast 3");
    assert.equal(canonicalRange("Onde 1 ou Zone proche 2"), "Burst 1 or Close Blast 2");
    assert.equal(canonicalRange("Soi"), "Self");
    assert.equal(canonicalRange("Melee, 1 Target"), "Melee, 1 Target");
    assert.equal(canonicalRange("8, Truc maison"), "8, Truc maison");
    assert.equal(canonicalRange(undefined), "");
});

test("keywords, frequencies and contest words are read in both languages", () => {
    assert.equal(keywordKey("Ruée"), "dash");
    assert.equal(keywordKey("Dash"), "dash");
    assert.equal(keywordKey("Élan spirituel"), "spirit-surge");
    assert.equal(keywordKey("Puissant"), "powerful");
    assert.deepEqual({ ...parseTag("Recul 1/3"), raw: undefined }, { raw: undefined, kind: "tag", key: "recoil", n: "1/3" });
    assert.equal(parseTag("Cible 2").kind, "target");
    assert.equal(tagWordKey("Frequency", "Scène"), "scene");
    assert.equal(tagWordKey("Frequency", "Un tour sur deux"), "eot");
    assert.equal(tagWordKey("Contest", "Robustesse"), "tough");
    assert.equal(tagWordKey("Appeal", "Double TIme"), "double-time");
});

test("PTR's actions and the renamed words read as Epopee's", () => {
    for (const word of ["Standard Action", "Swift Action", "Rapid Action", "Extended Action", "Action Standard", "Action prolongée"]) {
        assert.equal(legacyKey(word), "trainer-or-pokemon-action");
    }
    assert.equal(legacyKey("Shift Action"), "movement-action");
    assert.equal(legacyKey("Action libre"), "free-action");
    assert.equal(parseTag("Téméraire").key, "reckless");
    assert.equal(parseTag("Contrecoup").key, "reckless");
    assert.equal(parseTag("Risky").key, "reckless");
    assert.equal(parseTag("Aire").key, "pledge");
    assert.equal(tagWordKey("Frequency", "Action Gratuite"), "free-action");
    assert.equal(tagWordKey("Frequency", "Trainer or Pokémon Action"), "trainer-or-pokemon-action");
});

if (failures > 0) { console.error(`\n${failures} test(s) failed.`); process.exit(1); }
console.log("\nAll keyword tests passed.");
