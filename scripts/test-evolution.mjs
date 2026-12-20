// Evolution stages: Épopée's level and restriction, plus the optional predicate
// (src/module/actor/pokemon/evolution.js). Run: node scripts/test-evolution.mjs
import assert from "node:assert/strict";
import { canEvolveInto, canGenerateAt, describePredicate, genderKey, restrictedByGender, stageLevel } from "../src/module/actor/pokemon/evolution.js";

let failures = 0;
function test(name, fn) {
    try { fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

const stage = (extra = {}) => ({ slug: "x", uuid: "u", level: 20, other: { restrictions: [] }, ...extra });

test("gender names in French and English", () => {
    assert.equal(genderKey("Femelle"), "female");
    assert.equal(genderKey("Female"), "female");
    assert.equal(genderKey("Mâle"), "male");
    assert.equal(genderKey("Asexué"), "genderless");
    assert.equal(genderKey(""), "genderless");
});

test("a stage without predicate behaves as before: level and Male/Female restriction", () => {
    assert.equal(canGenerateAt(stage(), { level: 20, gender: "Mâle" }), true);
    assert.equal(canGenerateAt(stage(), { level: 19, gender: "Mâle" }), false);
    const femaleOnly = stage({ other: { restrictions: ["Female"] } });
    assert.equal(restrictedByGender(femaleOnly, "Mâle"), true);
    assert.equal(canGenerateAt(femaleOnly, { level: 30, gender: "Femelle" }), true);
    assert.equal(canGenerateAt(femaleOnly, { level: 30, gender: "Mâle" }), false);
});

test("Épopée's level is never replaced by the predicate", () => {
    // A predicate asking less than the stage's level does not lower it.
    assert.equal(canEvolveInto(stage({ predicate: ["self:level:10+"] }), { level: 15, options: ["self:level:15"] }), false);
    assert.equal(stageLevel(stage({ predicate: ["self:level:30+"] })), 30);
    assert.equal(stageLevel(stage({ level: 36, predicate: ["self:level:30+"] })), 36);
});

test("the generator reads only level and gender statements", () => {
    const withItem = stage({ predicate: ["item:pierre-lune"] });
    assert.equal(canGenerateAt(withItem, { level: 25, gender: "Mâle" }), true);
    const femaleByPredicate = stage({ predicate: ["self:gender:female", "party:species:remoraid"] });
    assert.equal(canGenerateAt(femaleByPredicate, { level: 25, gender: "Femelle" }), true);
    assert.equal(canGenerateAt(femaleByPredicate, { level: 25, gender: "Mâle" }), false);
    const late = stage({ predicate: [{ and: ["self:level:40+", "item:x"] }] });
    assert.equal(canGenerateAt(late, { level: 30, gender: "Mâle" }), false);
    assert.equal(canGenerateAt(late, { level: 45, gender: "Mâle" }), true);
});

test("the level-up window tests the whole predicate", () => {
    const party = stage({ predicate: ["party:species:remoraid"] });
    assert.equal(canEvolveInto(party, { level: 25, options: ["self:level:25"] }), false);
    assert.equal(canEvolveInto(party, { level: 25, options: ["self:level:25", "party:species:remoraid"] }), true);
    const either = stage({ predicate: [{ or: ["item:pierre-lune", "item:pierre-soleil"] }] });
    assert.equal(canEvolveInto(either, { level: 25, options: ["item:pierre-soleil"] }), true);
});

test("a predicate given as a single statement still counts", () => {
    assert.equal(canEvolveInto(stage({ predicate: "item:x" }), { level: 25, options: [] }), false);
});

test("readable requirements", () => {
    const fmt = (key, data) => `${key}${data ? JSON.stringify(data) : ""}`;
    assert.deepEqual(describePredicate(["self:level:30+", "self:gender:female", "item:pierre-lune"], fmt), [
        'PTU.Epopee.Evolution.Level{"level":"30"}',
        "PTU.Epopee.Evolution.Gender.female",
        'PTU.Epopee.Evolution.Item{"item":"pierre-lune"}'
    ]);
});

if (failures) { console.error(`\n${failures} test(s) failed`); process.exit(1); }
console.log("\nAll evolution tests passed.");
