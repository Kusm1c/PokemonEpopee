/**
 * Class Traits: numbering, the "Capacités de <Classe>" lists, migration 122.
 * Run: node scripts/test-classes.mjs
 */
import assert from "node:assert/strict";
import { stripTraitNumber } from "../src/module/item/feat/numbering.js";
import { needsElision, traitClassOf, splitClassMoves } from "../src/module/actor/class-moves.js";
globalThis.foundry ??= { utils: { deepClone: (o) => structuredClone(o) } };
const { Migration122Classes } = await import("../src/module/migration/migrations/122-classes.js");
const { Migration123ClassNames } = await import("../src/module/migration/migrations/123-class-names.js");
const { CLASSES_122 } = await import("../src/module/migration/data/classes-122.js");

let failures = 0;
async function test(name, fn) {
    try { await fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

const by = (id) => ({ flags: { pe: { grantedBy: { id } } } });
const items = new Map(Object.entries({
    cls: { type: "feat", name: "00 - Intello", isClass: true, system: { class: "" } },
    trait: { type: "feat", name: "01a - Lecture de combat", system: { class: "Intello" }, ...by("cls") },
    other: { type: "feat", name: "Trait hors Classe", system: { class: "" } },
    relay: { type: "feat", name: "Relais", system: {}, ...by("trait") },
    effect: { type: "effect", name: "Effet", system: {}, ...by("trait") },
    loopA: { type: "effect", ...by("loopB") },
    loopB: { type: "effect", ...by("loopA") }
}));
const get = (id) => items.get(id);

await test("the number of a Trait is stripped, other names are left", () => {
    assert.equal(stripTraitNumber("00 - Intello"), "Intello");
    assert.equal(stripTraitNumber("01a - Sous les feux des projecteurs"), "Sous les feux des projecteurs");
    assert.equal(stripTraitNumber("Carapace - 2"), "Carapace - 2");
    assert.equal(stripTraitNumber(undefined), "");
});

await test("the Class of a move is read up its grant chain, then from its flag", () => {
    assert.equal(traitClassOf(by("trait"), get), "Intello");
    assert.equal(traitClassOf(by("cls"), get), "Intello");
    assert.equal(traitClassOf(by("relay"), get), "Intello");
    assert.equal(traitClassOf(by("effect"), get), "Intello");
    assert.equal(traitClassOf(by("other"), get), null);
    assert.equal(traitClassOf(by("gone"), get), null);
    assert.equal(traitClassOf(by("loopA"), get), null);
    assert.equal(traitClassOf({}, get), null);
    assert.equal(traitClassOf({ flags: { pe: { traitClass: "Ranger" } } }, get), "Ranger");
});

await test("moves split into ordinary ones and one group per Class, in order", () => {
    const flagged = (name, traitClass) => ({ name, flags: { pe: { traitClass } } });
    const { ordinary, groups } = splitClassMoves(
        [flagged("b", "Ranger"), { name: "Charge" }, flagged("a", "Intello"), flagged("c", "Ranger")], get);
    assert.deepEqual(ordinary.map((m) => m.name), ["Charge"]);
    assert.deepEqual(groups.map((g) => [g.name, g.moves.map((m) => m.name)]), [["Intello", ["a"]], ["Ranger", ["b", "c"]]]);
    assert.deepEqual(splitClassMoves([{ name: "Charge" }], get).groups, []);
});

const copy = (id, type, name, system) => ({ type, name, flags: { core: { sourceId: `Compendium.pe.x.Item.${id}` } }, system: { schema: { version: 0.116 }, ...system } });
const entry = (kind, pick = () => true) => Object.entries(CLASSES_122).find(([, e]) => e.kind === kind && pick(e));

await test("122: copies on actors are numbered, made free and Untyped; edits are kept", async () => {
    const migration = new Migration122Classes();

    const [classId, cls] = entry("class");
    const classItem = copy(classId, "feat", cls.from, { free: false, slug: cls.slug, effect: cls.effectFrom });
    await migration.updateItem(classItem);
    assert.equal(classItem.name, cls.name);
    assert.equal(classItem.system.free, true);
    assert.equal(classItem.system.effect, cls.effectTo);

    const edited = copy(classId, "feat", "Mon Intello", { free: false, effect: "<p>maison</p>" });
    await migration.updateItem(edited);
    assert.equal(edited.name, "Mon Intello");
    assert.equal(edited.system.effect, "<p>maison</p>");

    const [traitId, trait] = entry("trait", (e) => e.from === "Sensibilité Esthétique");
    const chosen = copy(traitId, "feat", "Sensibilité Esthétique (Beauté)", {});
    await migration.updateItem(chosen);
    assert.equal(chosen.name, `${trait.name} (Beauté)`);

    const [moveId, move] = entry("move");
    const moveItem = copy(moveId, "move", "x", { type: "Normal" });
    await migration.updateItem(moveItem);
    assert.equal(moveItem.system.type, "Untyped");
    assert.equal(moveItem.flags.pe.traitClass, move.traitClass);

    const newer = copy(moveId, "move", "x", { type: "Normal" });
    newer.system.schema.version = 0.122;
    await migration.updateItem(newer);
    assert.equal(newer.system.type, "Normal");
});

await test("122: every Trait number matches the list in its Class", () => {
    const names = new Set(Object.values(CLASSES_122).filter((e) => e.kind !== "move").map((e) => e.name));
    for (const e of Object.values(CLASSES_122)) {
        if (e.kind !== "class") continue;
        const listed = [...e.effectTo.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
        assert.equal(listed.length, 5, e.name);
        for (const name of listed) assert.ok(names.has(name), name);
    }
});

await test("the Class title is elided before a vowel or a mute h", () => {
    for (const name of ["Intello", "Éleveur", "Herboriste", "Héroïne"]) assert.equal(needsElision(name), true, name);
    for (const name of ["Ranger", "Topdresseur", "Héros", "Yogi"]) assert.equal(needsElision(name), false, name);
    const [group] = splitClassMoves([{ flags: { pe: { traitClass: "Intello" } } }], get).groups;
    assert.equal(group.titleKey, "PTU.Epopee.Sheet.ClassMovesTitleElided");
});

await test("123: Class copies lose their number, Traits and renamed copies keep theirs", async () => {
    const chain = [new Migration122Classes(), new Migration123ClassNames()];
    const run = async (item) => { for (const m of chain) await m.updateItem(item); return item.name; };

    const [classId, cls] = entry("class");
    assert.equal(await run(copy(classId, "feat", cls.from, { effect: cls.effectFrom })), cls.from);
    const numbered = copy(classId, "feat", cls.name, {});
    numbered.system.schema.version = 0.122;
    assert.equal(await run(numbered), cls.from);
    assert.equal(await run(copy(classId, "feat", "00 - Maison", {})), "00 - Maison");

    const [traitId, trait] = entry("trait", (e) => e.name.startsWith("00 - "));
    assert.equal(await run(copy(traitId, "feat", trait.from, {})), trait.name);
});

if (failures) process.exit(1);
