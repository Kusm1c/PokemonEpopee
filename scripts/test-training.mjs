import assert from "node:assert/strict";

// Minimal Foundry stand-ins: the level table and an untranslated localize.
const { levelProgression } = await import("../src/scripts/config/data/level-progression.js");
globalThis.CONFIG = { PTU: { data: { levelProgression } } };
globalThis.game = { i18n: { localize: (k) => k, _fallback: {} } };
globalThis.foundry = { utils: { getProperty: () => undefined } };
import { DEFAULT_DIFFICULTY, nextDifficulty, trainingDifficulty, SPONTANEOUS_BONUSES, TRAINING_TYPES, trainingRollOption, trainingSelector, levelGainPreview, controlOverflow, MOTIVATION_SOLAIRE_OPTION, hasExtraTrainingRoll } from "../src/module/actor/pokemon/training.js";

let failures = 0;
function test(name, fn) {
    try { fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

test("Training DC: +25 on a success, -15 on a failure, never below 0", () => {
    assert.equal(nextDifficulty(50, true), 75);
    assert.equal(nextDifficulty(50, false), 35);
    assert.equal(nextDifficulty(10, false), 0);
});

test("Training DC: 50 by default", () => {
    assert.equal(DEFAULT_DIFFICULTY, 50);
    assert.equal(trainingDifficulty({ system: {} }), 50);
    assert.equal(trainingDifficulty({ system: { trainingDifficulty: 90 } }), 90);
    assert.equal(trainingDifficulty({ system: { trainingDifficulty: "abc" } }), 50);
});

test("spontaneous bonuses: Fatigue +25, liked food +10, Macho Brace +15", () => {
    assert.deepEqual(SPONTANEOUS_BONUSES.map(b => b.value), [25, 10, 15]);
});

test("training types, chosen before the roll: roll option and selector", () => {
    assert.deepEqual(TRAINING_TYPES, ["level", "quest", "move", "relearn", "class"]);
    assert.equal(trainingRollOption("quest"), "training:quest");
    assert.equal(trainingSelector("quest"), "training-quest-check");
});

test("[NIVEAU] preview: the experience to reach the next level", () => {
    const pokemon = { system: { level: { current: 12, exp: 140 } } };
    assert.deepEqual(levelGainPreview(pokemon), { current: 140, target: 160, gained: 20, level: 13 });
    assert.equal(levelGainPreview({ system: { level: { current: 100, exp: 20555 } } }), null);
});

test("[NIVEAU] above the Trainer's Contrôle max: warned", () => {
    const pokemon = { name: "Pikachu", system: { level: { current: 12, exp: 140 } } };
    const trainer = (level, override = null) => ({ name: "Red", system: { level: { current: level }, epopee: { maxControlLevelOverride: override } } });
    assert.deepEqual(controlOverflow(pokemon, trainer(12)), { level: 13, max: 12, trainer: "Red" });
    assert.equal(controlOverflow(pokemon, trainer(13)), null);
    assert.equal(controlOverflow(pokemon, trainer(5, 20)), null, "override above");
    assert.deepEqual(controlOverflow(pokemon, trainer(20, 10)), { level: 13, max: 10, trainer: "Red" }, "override below");
    assert.deepEqual(controlOverflow(pokemon, trainer(12, "")), { level: 13, max: 12, trainer: "Red" }, "empty override follows the level");
    assert.equal(controlOverflow(pokemon, null), null, "no Trainer known");
});

test("Motivation Solaire: the extra Training roll is reminded when the Trainer's Trait reaches the Pokémon", () => {
    assert.equal(MOTIVATION_SOLAIRE_OPTION, "trainer:motivation-solaire");
    assert.equal(hasExtraTrainingRoll({ rollOptions: { all: { "trainer:motivation-solaire": true } } }), true);
    assert.equal(hasExtraTrainingRoll({ rollOptions: { all: {} } }), false);
    assert.equal(hasExtraTrainingRoll({}), false);
    assert.equal(hasExtraTrainingRoll(null), false);
});

test("Motivation Solaire: its +20 targets the [QUÊTE] trainings' own selector", () => {
    assert.equal(trainingSelector("quest"), "training-quest-check");
});

if (failures > 0) { console.error(`\n${failures} test(s) failed.`); process.exit(1); }
console.log("\nAll training tests passed.");
