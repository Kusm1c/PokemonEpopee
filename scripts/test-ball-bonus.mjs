import assert from "node:assert/strict";
import { BONUS_TYPES, ballBonusLines, ballBonuses, ballEffectHtml, evaluateBonus } from "../src/module/system/ball-bonus.js";
import { ballSituationalBonus } from "../src/module/system/capture.js";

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

const met = (bonus, facts) => evaluateBonus(bonus, facts).met;

test("yes/no conditions, accents and case apart", () => {
    assert.ok(met({ type: "target-type", value: 20, arg: "water,bug" }, { types: ["Bug"] }));
    assert.ok(!met({ type: "target-type", value: 20, arg: "water,bug" }, { types: ["Fire"] }));
    assert.ok(met({ type: "target-condition", value: 30, arg: "infatuation" }, { conditions: ["infatuation"] }));
    assert.ok(met({ type: "target-capability", value: 20, arg: "Aspirant" }, { capabilities: ["underdog"] }));
    assert.ok(met({ type: "target-capability", value: 20, arg: "Marche Murale" }, { capabilities: ["marche-murale"] }));
    assert.ok(met({ type: "species-in-party", value: 30 }, { speciesInParty: true }));
    assert.ok(met({ type: "weather", value: 20, arg: "rainy" }, { weather: "rainy" }));
    assert.ok(!met({ type: "weather", value: 20, arg: "rainy" }, {}));
    assert.ok(met({ type: "target-level-max", value: 20, arg: "10" }, { targetLevel: 10 }));
    assert.ok(!met({ type: "target-level-max", value: 20, arg: "" }, { targetLevel: 0 }));
    assert.ok(met({ type: "target-movement-min", value: 20, arg: 7 }, { movement: 8 }));
    assert.ok(met({ type: "roll-option", value: 20, arg: "target:gender:female" }, { options: new Set(["target:gender:female"]) }));
    assert.ok(!met({ type: "unknown", value: 20 }, {}));
});

test("scaled values: the four legacy Balls are unchanged", () => {
    assert.equal(ballSituationalBonus("rapide-ball", { round: 0 }), 25);
    assert.equal(ballSituationalBonus("rapide-ball", { round: 2 }), 0);
    assert.equal(ballSituationalBonus("chrono-ball", { round: 4 }), 9);
    assert.equal(ballSituationalBonus("masse-ball", { weightClass: 4 }), 20);
    assert.equal(ballSituationalBonus("niveau-ball", { allyLevel: 35, targetLevel: 10 }), 20);
    assert.equal(ballSituationalBonus("basic-ball", { round: 1 }), 0);
});

test("ball data wins over the old slug, only once it holds a list", () => {
    assert.equal(ballBonuses({ ball: { bonuses: [] } }, "rapide-ball").length, 0);
    assert.equal(ballBonuses({ ball: { capture: { loyalty: 0 } } }, "rapide-ball").length, 1);
    assert.equal(ballBonuses({}, "basic-ball").length, 0);
});

test("lines: applied, offered to tick, or absent", () => {
    const bonuses = [
        { type: "manual", value: 30 },
        { type: "species-in-party", value: 30, manual: true },
        { type: "target-type", value: 20, arg: "water" },
        { type: "per-round", value: 3, manual: true }
    ];
    assert.deepEqual(ballBonusLines(bonuses, { round: 1, types: ["Fire"] }).map(l => [l.bonus.type, l.value, l.manual]),
        [["manual", 30, true], ["species-in-party", 30, true]]);
    assert.deepEqual(ballBonusLines(bonuses, { round: 3, types: ["Water"], speciesInParty: true }).map(l => [l.value, l.manual]),
        [[30, true], [30, false], [20, false], [6, false]]);
});

test("effect text: modifier, bonuses, capture, craft quote", () => {
    assert.equal(ballEffectHtml({ modifier: 0 }), "<p>+0 au jet de capture.</p>");
    assert.equal(
        ballEffectHtml({
            modifier: -15, bonuses: [{ type: "target-type", value: 20, arg: "water,bug" }],
            capture: { loyalty: 5, heal: true }, craft: "500 ₽ + 3 Noigrumes <Bleus>\nDeux lignes",
            name: (_kind, slug) => ({ water: "Eau", bug: "Insecte" })[slug]
        }),
        "<p>-15 au jet de capture ; +20 à la place sur un Pokémon de type Eau ou Insecte. Le Pokémon capturé gagne immédiatement +5 Loyauté. Le Pokémon capturé est entièrement soigné.</p>"
        + "<blockquote><p>500 ₽ + 3 Noigrumes &lt;Bleus&gt;</p><p>Deux lignes</p></blockquote>"
    );
    for (const type of Object.keys(BONUS_TYPES)) assert.ok(!ballEffectHtml({ bonuses: [{ type, value: 5 }] }).includes("undefined"), type);
});

if (failures) process.exit(1);
console.log("All ball bonus tests passed.");
