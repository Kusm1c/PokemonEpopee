import assert from "node:assert/strict";
import {
    LIVING_WEAPON_SLOTS, isLivingWeaponSlug, slotCount, resolveSlots, slotsToFlag, assignSlot, firstFreeSlot,
    wielderMoveName, planSync, LIVING_WEAPON_RULE, ruleSlotCount, cleanWielders, movesOfRule, ruleIndex, patchRules, signatureOf
} from "../src/module/actor/pokemon/living-weapon-slots.js";

let failures = 0;
async function test(name, fn) {
    try { await fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

const moves = (...slugs) => slugs.map((slug) => ({ slug }));

await test("the Aptitude is found by its French or English slug", () => {
    assert.ok(isLivingWeaponSlug("arme-vivante"));
    assert.ok(isLivingWeaponSlug("living-weapon"));
    assert.ok(!isLivingWeaponSlug("gonflement"));
});

await test("places by species: the line of Monorpale, in either language", () => {
    for (const [slug, count] of [["honedge", 1], ["monorpale", 1], ["doublade", 2], ["Dimoclès", 2], ["aegislash", 3], ["exagide", 3], ["aegislash-blade", 3]]) {
        assert.equal(slotCount({ speciesSlug: slug }), count, slug);
    }
});

await test("places of another species: its place in the line, 1 to 3", () => {
    assert.equal(slotCount({ speciesSlug: "other", stageIndex: 0 }), 1);
    assert.equal(slotCount({ speciesSlug: "other", stageIndex: 1 }), 2);
    assert.equal(slotCount({ speciesSlug: "other", stageIndex: 5 }), 3);
    assert.equal(slotCount({ speciesSlug: "other", stageIndex: -1 }), 1);
    assert.equal(slotCount({}), 1);
});

await test("nothing chosen yet: every place the species has is pending, the others are locked", () => {
    const { slots, pending } = resolveSlots({ count: 2, known: moves("a", "b", "c") });
    assert.equal(pending, 2);
    assert.deepEqual(slots.map((s) => s.locked), [false, false, true]);
    assert.deepEqual(LIVING_WEAPON_SLOTS, ["base", "quality", "complex"]);
});

await test("a chosen move keeps its place; a locked place holds nothing even if it names a move", () => {
    const { slots, pending } = resolveSlots({ count: 1, assigned: { base: "a", quality: "b" }, known: moves("a", "b") });
    assert.equal(slots[0].slug, "a");
    assert.equal(slots[1].slug, null);
    assert.equal(slots[1].lost, null);
    assert.equal(pending, 0);
});

await test("a move the Pokémon no longer has empties its place and is reported as lost", () => {
    const { slots, pending } = resolveSlots({ count: 2, assigned: { base: "a", quality: "gone" }, known: moves("a", "b") });
    assert.equal(slots[1].slug, null);
    assert.equal(slots[1].lost, "gone");
    assert.equal(pending, 1);
});

await test("evolving adds places: the new ones are pending, the old choice stays", () => {
    const assigned = { base: "a" };
    assert.equal(resolveSlots({ count: 1, assigned, known: moves("a") }).pending, 0);
    assert.equal(resolveSlots({ count: 3, assigned, known: moves("a", "b") }).pending, 2);
});

await test("a move fills one place at most", () => {
    const { slots, pending } = resolveSlots({ count: 2, assigned: { base: "a", quality: "a" }, known: moves("a") });
    assert.equal(slots[0].slug, "a");
    assert.equal(slots[1].slug, null);
    assert.equal(pending, 1);
});

await test("assigning: moves from another place, replaces, refuses locked places", () => {
    const { slots } = resolveSlots({ count: 2, assigned: { base: "a" }, known: moves("a", "b", "c") });
    assert.equal(firstFreeSlot(slots).key, "quality");
    assert.ok(assignSlot(slots, "quality", "a"), "moved from base");
    assert.equal(slots[0].slug, null);
    assert.equal(slots[1].slug, "a");
    assert.ok(assignSlot(slots, "quality", "b"), "replaced");
    assert.ok(!assignSlot(slots, "quality", "b"), "same move, nothing changes");
    assert.ok(!assignSlot(slots, "complex", "c"), "locked");
    assert.equal(firstFreeSlot(slots).key, "base");
});

await test("the stored choice has one entry per place, locked ones empty", () => {
    const { slots } = resolveSlots({ count: 2, assigned: { base: "a", quality: "b" }, known: moves("a", "b") });
    assert.deepEqual(slotsToFlag(slots), { base: "a", quality: "b", complex: null });
});
await test("the Wielder's copy is named after the Aptitude and the Pokémon", () => {
    assert.equal(wielderMoveName("Coupe", "Arme Vivante", "Balmung"), "Coupe [Arme Vivante - Balmung]");
});

const want = (slot, slug, name = `${slug} [AV - B]`) => ({ slot, slug, name });
const have = (id, slot, slug, name = `${slug} [AV - B]`) => ({ id, slot, slug, name });

await test("sync: nothing on the Wielder yet, everything is created", () => {
    const plan = planSync([want("base", "a"), want("quality", "b")], []);
    assert.deepEqual(plan.create.map((c) => c.slug), ["a", "b"]);
    assert.deepEqual(plan.remove, []);
    assert.deepEqual(plan.rename, []);
});

await test("sync: a second run changes nothing", () => {
    const plan = planSync([want("base", "a")], [have("1", "base", "a")]);
    assert.deepEqual(plan, { create: [], rename: [], remove: [], refresh: [] });
});

await test("sync: a changed Capacity replaces the copy; a removed one takes its copy off", () => {
    const plan = planSync([want("base", "c")], [have("1", "base", "a"), have("2", "quality", "b")]);
    assert.deepEqual(plan.create.map((c) => c.slug), ["c"]);
    assert.deepEqual(plan.remove.sort(), ["1", "2"]);
});

await test("sync: a renamed Pokémon renames the copies", () => {
    const plan = planSync([want("base", "a", "a [AV - New]")], [have("1", "base", "a", "a [AV - Old]")]);
    assert.deepEqual(plan.rename, [{ id: "1", name: "a [AV - New]" }]);
    assert.deepEqual(plan.create, []);
    assert.deepEqual(plan.remove, []);
});

await test("sync: not the Wielder any more (nothing desired), every copy leaves", () => {
    assert.deepEqual(planSync([], [have("1", "base", "a"), have("2", "quality", "b")]).remove, ["1", "2"]);
});

await test("rule: the number of places is the rule's own when it sets one, else the stage's", () => {
    assert.deepEqual(ruleSlotCount({}, 2), { count: 2, fixed: false });
    assert.deepEqual(ruleSlotCount({ slots: null }, 3), { count: 3, fixed: false });
    assert.deepEqual(ruleSlotCount({ slots: 1 }, 3), { count: 1, fixed: true });
    assert.deepEqual(ruleSlotCount({ slots: "2" }, 1), { count: 2, fixed: true });
    assert.deepEqual(ruleSlotCount({ slots: 9 }, 1), { count: 3, fixed: true });
    assert.deepEqual(ruleSlotCount({ slots: 0 }, 2), { count: 2, fixed: false });
    assert.deepEqual(ruleSlotCount({ slots: "" }, 9), { count: 3, fixed: false });
});

await test("rule: Wielders are text, trimmed, once each", () => {
    assert.deepEqual(cleanWielders([" Actor.a ", "Actor.b", "Actor.a", "", 5, null]), ["Actor.a", "Actor.b"]);
    assert.deepEqual(cleanWielders(undefined), []);
    assert.deepEqual(cleanWielders("Actor.a"), []);
});

await test("rule: the Capacities named, one entry per place", () => {
    assert.deepEqual(movesOfRule({ moves: { base: "coupe", quality: " ", other: "x" } }), { base: "coupe", quality: null, complex: null });
    assert.deepEqual(movesOfRule(undefined), { base: null, quality: null, complex: null });
});

await test("rule: patching keeps the other rules and fields, and creates the rule when missing", () => {
    const other = { key: "FlatModifier", value: 1 };
    const created = patchRules([other], { moves: { base: "a" }, wielders: ["Actor.a"] });
    assert.equal(created.length, 2);
    assert.deepEqual(created[0], other);
    assert.deepEqual(created[1], { key: LIVING_WEAPON_RULE, moves: { base: "a" }, wielders: ["Actor.a"] });
    assert.equal(ruleIndex(created), 1);

    const rules = [{ key: LIVING_WEAPON_RULE, slots: 2, wielders: ["Actor.a"] }, other];
    const patched = patchRules(rules, { moves: { base: "b" } });
    assert.deepEqual(patched[0], { key: LIVING_WEAPON_RULE, slots: 2, wielders: ["Actor.a"], moves: { base: "b" } });
    assert.deepEqual(rules[0], { key: LIVING_WEAPON_RULE, slots: 2, wielders: ["Actor.a"] }, "the original is not touched");
    assert.deepEqual(patchRules(undefined, { wielders: [] }), [{ key: LIVING_WEAPON_RULE, wielders: [] }]);
});

await test("signature: equal content, whatever the order of keys; another content, another signature", () => {
    assert.equal(signatureOf({ a: 1, b: { c: [1, 2], d: "x" } }), signatureOf({ b: { d: "x", c: [1, 2] }, a: 1 }));
    assert.notEqual(signatureOf({ a: 1 }), signatureOf({ a: 2 }));
    assert.notEqual(signatureOf({ a: [1, 2] }), signatureOf({ a: [2, 1] }));
});

await test("sync: a Capacity edited on the Pokémon refreshes its copy, and only that one", () => {
    const sig = (slot, slug, signature, name = `${slug} [AV - P]`) => ({ slot, slug, name, signature });
    const desired = [sig("base", "a", "NEW"), sig("quality", "b", "same")];
    const existing = [{ id: "1", ...sig("base", "a", "OLD") }, { id: "2", ...sig("quality", "b", "same") }];
    const plan = planSync(desired, existing);
    assert.deepEqual(plan.refresh.map((entry) => entry.id), ["1"]);
    assert.equal(plan.refresh[0].want.signature, "NEW");
    assert.deepEqual({ create: plan.create, remove: plan.remove, rename: plan.rename }, { create: [], remove: [], rename: [] });
});

await test("sync: a refresh also carries a new name; a copy without a stored signature is refreshed once", () => {
    const desired = [{ slot: "base", slug: "a", name: "a [AV - New]", signature: "S" }];
    const plan = planSync(desired, [{ id: "1", slot: "base", slug: "a", name: "a [AV - Old]", signature: "S0" }]);
    assert.equal(plan.refresh.length, 1);
    assert.equal(plan.rename.length, 0);
    assert.equal(planSync(desired, [{ id: "1", slot: "base", slug: "a", name: "a [AV - New]" }]).refresh.length, 1);
});

await test("sync: several Wielders each get the same plan", () => {
    const desired = [{ slot: "base", slug: "a", name: "a [AV - P]", signature: "S" }];
    const plans = ["x", "y"].map(() => planSync(desired, []));
    assert.deepEqual(plans[0], plans[1]);
    assert.equal(plans[0].create.length, 1);
});

if (failures) { console.error(`\n${failures} test(s) failed`); process.exit(1); }
console.log("\nAll Living Weapon tests passed");
