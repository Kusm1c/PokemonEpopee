/**
 * Which modifiers add up. Run: node scripts/test-modifier-stacking.mjs
 */
import assert from "node:assert/strict";

globalThis.game = { i18n: { localize: (s) => s, format: (s) => s } };
globalThis.foundry = { utils: {
    deepClone: (o) => structuredClone(o),
    duplicate: (o) => JSON.parse(JSON.stringify(o)),
} };

const { PTUModifier, StatisticModifier, pickStackingModifiers } = await import("../src/module/actor/modifiers.js");

let failures = 0;
function test(name, fn) {
    try { fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

const mod = (o) => new PTUModifier({ label: o.slug, ...o });

test("two copies of an Effect stack when their keys differ (no explicit slug)", () => {
    const stat = new StatisticModifier("attack", [
        mod({ slug: "focused-order", stackKey: "focused-order@A", modifier: 5 }),
        mod({ slug: "focused-order", stackKey: "focused-order@B", modifier: 5 }),
    ]);
    assert.equal(stat.totalModifier, 10);
    assert.equal(stat.suppressed.length, 0);
});

test("same key: the best applicable one counts, the other is reported", () => {
    const stat = new StatisticModifier("damage", [
        mod({ slug: "epopee-stab", modifier: 7 }),
        mod({ slug: "epopee-stab", modifier: 9 }),
    ]);
    assert.equal(stat.totalModifier, 9);
    assert.equal(stat.suppressed.length, 1);
    assert.equal(stat.suppressed[0].modifier, 7);
});

test("a modifier whose predicate fails no longer hides one that applies", () => {
    const stat = new StatisticModifier("attack", [
        mod({ slug: "bonus", modifier: 10, predicate: ["target:type:fire"] }),
        mod({ slug: "bonus", modifier: 5 }),
    ], ["self:anything"]);
    assert.equal(stat.totalModifier, 5);
});

test("Nature Combattante adds up with the type STAB", () => {
    const stat = new StatisticModifier("damage", [
        mod({ slug: "epopee-stab", modifier: 9 }),
        mod({ slug: "nature-combattante", modifier: 9 }),
    ]);
    assert.equal(stat.totalModifier, 18);
});

test("a manual modifier is never hidden, and the player's choice sticks", () => {
    const manual = mod({ slug: "pare-a-tout", modifier: 20, predicate: ["manual"], manual: true, hideIfDisabled: true });
    assert.equal(manual.hideIfDisabled, false);
    const stat = new StatisticModifier("skill", [manual], ["skill:survival"]);
    assert.equal(stat.totalModifier, 0);
    manual.setUserChoice(true);
    stat.calculateTotal(new Set(["skill:survival"]));
    assert.equal(stat.totalModifier, 20);
});

test("a variable modifier takes the typed value", () => {
    const variable = mod({ slug: "n-abandonne-pas", modifier: 10, predicate: ["manual"], manual: true, variable: true });
    const stat = new StatisticModifier("attack", [variable], ["x"]);
    variable.setValue(30);
    variable.setUserChoice(true);
    stat.calculateTotal();
    assert.equal(stat.totalModifier, 30);
});

test("penalties: the worst one counts when only penalties share a key", () => {
    const { kept } = pickStackingModifiers([mod({ slug: "p", modifier: -2 }), mod({ slug: "p", modifier: -5 })]);
    assert.equal(kept.length, 1);
    assert.equal(kept[0].modifier, -5);
});

test("exclusive choices (Calmant +10 / +20): both offered, only the best counts", () => {
    const ten = mod({ slug: "calmant", label: "+10", modifier: 10, predicate: ["manual"], manual: true });
    const twenty = mod({ slug: "calmant", label: "+20", modifier: 20, predicate: ["manual"], manual: true });
    const stat = new StatisticModifier("skill", [ten, twenty], ["skill:charm"]);
    assert.equal(stat.modifiers.length, 2);
    ten.setUserChoice(true);
    stat.calculateTotal();
    assert.equal(stat.totalModifier, 10);
    twenty.setUserChoice(true);
    stat.calculateTotal();
    assert.equal(stat.totalModifier, 20);
    assert.equal(ten.suppressed, true);
});

test("the same rule reached through two selectors counts once", () => {
    const a = mod({ slug: "teleguidage", modifier: 5, source: "Item.x" });
    const b = mod({ slug: "teleguidage", modifier: 5, source: "Item.x" });
    const stat = new StatisticModifier("attack", [a, b]);
    assert.equal(stat.modifiers.length, 1);
    assert.equal(stat.totalModifier, 5);
});

if (failures > 0) {
    console.error(`\n${failures} test(s) failed.`);
    process.exit(1);
}
console.log("\nAll modifier stacking tests passed.");
