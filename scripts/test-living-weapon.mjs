import assert from "node:assert/strict";
import {
    LIVING_WEAPON_SLOTS, isLivingWeaponSlug, slotCount, resolveSlots, slotsToFlag, assignSlot, firstFreeSlot,
    wielderMoveName, planSync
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
    assert.deepEqual(plan, { create: [], rename: [], remove: [] });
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

if (failures) { console.error(`\n${failures} test(s) failed`); process.exit(1); }
console.log("\nAll Living Weapon tests passed");
