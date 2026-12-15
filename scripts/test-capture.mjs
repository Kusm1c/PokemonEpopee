import assert from "node:assert/strict";
import { CAPTURE_BASE_DC, ballSituationalBonus, captureDegree, captureHpDifficulty } from "../src/module/system/capture.js";
import { convertCaptureItem, flipValue } from "../src/module/migration/capture-124.js";

let failures = 0;
function test(name, fn) {
    try {
        fn();
        console.log(`OK  ${name}`);
    } catch (error) {
        failures++;
        console.error(`FAIL ${name}\n     ${error.message}`);
    }
}

test("captureDegree: the roll must reach the difficulty", () => {
    assert.equal(captureDegree({ natural: 40, total: 60, dc: 60 }), "hit");
    assert.equal(captureDegree({ natural: 94, total: 59, dc: 60 }), "miss");
});

test("captureDegree: a natural 95 or more always captures", () => {
    assert.equal(captureDegree({ natural: 95, total: 95, dc: 500 }), "crit-hit");
    assert.equal(captureDegree({ natural: 100, total: 100, dc: 500 }), "crit-hit");
    assert.equal(captureDegree({ natural: 94, total: 94, dc: 500 }), "miss");
    assert.equal(captureDegree({ natural: 1, total: 1, dc: 500 }), "miss");
});

test("captureHpDifficulty: the healthier, the harder", () => {
    assert.deepEqual([[90, 90], [60, 60], [30, 30], [10, 10], [1, 1]].map(([v, p]) => captureHpDifficulty(v, p)),
        [30, 15, 0, -15, -30]);
});

// PTR's check, mirrored: d100 - level - ball <= 100 + ease. Every die face that succeeded
// has its mirror (101 - face) that succeeds now, so the chances are the same.
test("same chances as the former roll-under check", () => {
    for (let ease = -150; ease <= 100; ease += 7) {
        for (const bonus of [-10, 0, 3, 20, 45, 100]) {
            for (let face = 1; face <= 100; face++) {
                const before = face - bonus <= 100 + ease;
                const mirrored = 101 - face;
                const after = mirrored + bonus >= CAPTURE_BASE_DC - ease;
                assert.equal(after, before, `ease ${ease}, bonus ${bonus}, face ${face}`);
            }
        }
    }
});

test("flipValue: numbers, formulas and brackets", () => {
    assert.equal(flipValue(-25), 25);
    assert.equal(flipValue("-10"), 10);
    assert.equal(flipValue("@actor.system.skills.pokemonEd.value.total * -2"), "@actor.system.skills.pokemonEd.value.total * 2");
    assert.equal(flipValue("@actor.system.level.current"), "-1 * (@actor.system.level.current)");
    assert.deepEqual(flipValue({ field: "item|x", brackets: [{ start: 1, value: -5 }] }),
        { field: "item|x", brackets: [{ start: 1, value: 5 }] });
});

test("convertCaptureItem: balls and capture rules change sign, once", () => {
    const ball = {
        _id: "a",
        system: {
            subtype: "pokeball", modifier: -10, schema: { version: 0.11 },
            rules: [{ key: "FlatModifier", selectors: "{item|id}-capture-roll", value: -25 }],
        },
    };
    convertCaptureItem(ball);
    assert.equal(ball.system.modifier, 10);
    assert.equal(ball.system.rules[0].value, 25);
    ball.system.schema.version = 0.124;
    convertCaptureItem(ball);
    assert.equal(ball.system.modifier, 10);
});

test("convertCaptureItem: other rules are left alone", () => {
    const rules = [
        { key: "FlatModifier", selectors: ["attack-roll"], value: -2 },
        { key: "FlatModifier", selectors: ["all"], value: 2 },
        { key: "ActiveEffectLike", path: "x", value: -1 },
    ];
    const item = { _id: "b", system: { rules: structuredClone(rules) } };
    convertCaptureItem(item);
    assert.deepEqual(item.system.rules, rules);
});

test("convertCaptureItem: Capture Expert gives +5 to the throw", () => {
    const item = { _id: "x", system: { rules: [{ key: "FlatModifier", selectors: "pokeball-throw", value: 1 }] } };
    convertCaptureItem(item, "AlaVe40v8FCAz0yc");
    assert.equal(item.system.rules[0].value, 5);
});

test("ballSituationalBonus: the Balls of variable value", () => {
    assert.deepEqual([0, 1, 2].map(round => ballSituationalBonus("rapide-ball", { round })), [25, 25, 0]);
    assert.deepEqual([0, 1, 4].map(round => ballSituationalBonus("chrono-ball", { round })), [0, 0, 9]);
    assert.equal(ballSituationalBonus("masse-ball", { weightClass: 4 }), 20);
    assert.equal(ballSituationalBonus("niveau-ball", { allyLevel: 39, targetLevel: 10 }), 20);
    assert.equal(ballSituationalBonus("niveau-ball", { allyLevel: 5, targetLevel: 30 }), 0);
    assert.equal(ballSituationalBonus("super-ball", { round: 1, weightClass: 6 }), 0);
});

if (failures) {
    console.error(`\n${failures} test(s) failed.`);
    process.exit(1);
}
console.log("\nAll capture tests passed.");
