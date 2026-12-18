import assert from "node:assert/strict";
import { ABILITY_TIERS, abilitiesByTier, tierOccupants, duplicateTiers } from "../src/module/actor/pokemon/ability-tiers.js";

let failures = 0;
async function test(name, fn) {
    try { await fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

const ability = (id, slug, tier, extra = {}) => ({ id, slug, flags: { pe: { ...(tier ? { abilityChosen: tier } : {}), ...extra } } });
const matches = (item, entry) => item.slug === entry.slug;
const lists = {
    basic: [{ slug: "overgrow" }, { slug: "chlorophyll" }],
    advanced: [{ slug: "thick-fat" }, { slug: "leaf-guard" }],
    high: [{ slug: "harvest" }]
};

await test("tiers unlock at 0, 20 and 40", () => {
    assert.deepEqual({ ...ABILITY_TIERS }, { basic: 0, advanced: 20, high: 40 });
});

await test("an Ability with a tier holds it", () => {
    const a = ability("a", "overgrow", "basic");
    const { held, inferred } = abilitiesByTier([a], lists, matches);
    assert.equal(held.basic, a);
    assert.equal(inferred.size, 0);
});

await test("an Ability with no tier holds the tier of the list that names it (the reported bug)", () => {
    const basic = ability("a", "overgrow", "basic");
    const advanced = ability("b", "thick-fat", null);
    const { held, inferred } = abilitiesByTier([basic, advanced], lists, matches);
    assert.equal(held.advanced, advanced);
    assert.equal(inferred.get(advanced), "advanced");
    assert.equal(held.high, undefined, "a tier nothing names stays empty");
});

await test("an Ability named by two lists takes the first free tier, in unlock order", () => {
    const both = { basic: [{ slug: "x" }], advanced: [{ slug: "x" }], high: [] };
    const a = ability("a", "x", null);
    const b = ability("b", "x", null);
    const { held, inferred } = abilitiesByTier([a, b], both, matches);
    assert.equal(held.basic, a);
    assert.equal(held.advanced, b);
    assert.equal(inferred.size, 2);
});

await test("a tier already held is not taken by an Ability with no tier", () => {
    const held1 = ability("a", "overgrow", "basic");
    const stray = ability("b", "chlorophyll", null);
    const { held, inferred } = abilitiesByTier([held1, stray], lists, matches);
    assert.equal(held.basic, held1);
    assert.equal(inferred.has(stray), false);
});

await test("granted Abilities and Abilities named by no list hold nothing", () => {
    const granted = ability("a", "overgrow", null, { grantedBy: { id: "feat" } });
    const byHand = ability("b", "levitate", null);
    const { held, inferred } = abilitiesByTier([granted, byHand], lists, matches);
    assert.deepEqual(held, {});
    assert.equal(inferred.size, 0);
});

await test("two Abilities on one tier: the first holds it, the other is an extra", () => {
    const a = ability("a", "overgrow", "basic");
    const b = ability("b", "chlorophyll", "basic");
    const { held, extras } = abilitiesByTier([a, b], lists, matches);
    assert.equal(held.basic, a);
    assert.deepEqual(extras, [b]);
});

await test("tierOccupants: the Abilities the level-up removes or keeps do not count", () => {
    const old = ability("old", "overgrow", "basic");
    const other = ability("other", "thick-fat", "advanced");
    assert.equal(tierOccupants([old, other], "basic").length, 1);
    assert.equal(tierOccupants([old, other], "basic", new Set(["old"])).length, 0);
    assert.equal(tierOccupants([old, other], "basic", new Set(), item => item === old).length, 0);
    assert.equal(tierOccupants([old, other], "high").length, 0);
});

await test("tierOccupants ignores granted Abilities", () => {
    const granted = ability("g", "overgrow", "basic", { grantedBy: { id: "feat" } });
    assert.equal(tierOccupants([granted], "basic").length, 0);
});

await test("duplicateTiers lists the tiers with two Abilities", () => {
    const a = ability("a", "overgrow", "basic");
    const b = ability("b", "chlorophyll", "basic");
    const c = ability("c", "thick-fat", "advanced");
    const result = duplicateTiers([a, b, c]);
    assert.equal(result.length, 1);
    assert.equal(result[0].tier, "basic");
    assert.deepEqual(result[0].items, [a, b]);
    assert.deepEqual(duplicateTiers([c]), []);
});

/* Migration 0.129, with the few Foundry stand-ins it reads. */
globalThis.fromUuidSync = () => null;
const { Migration129AbilityTiers } = await import("../src/module/migration/migrations/129-ability-tiers.js");

const source = (_id, type, name, extra = {}) => ({ _id, type, name, flags: {}, system: {}, ...extra });
const species = (abilities) => source("sp", "species", "Bulbizarre", { system: { abilities } });

await test("migration 0.129: gives the tier to an Ability that has none", async () => {
    const actor = {
        type: "pokemon", name: "Test",
        items: [
            species({ basic: [{ slug: "overgrow" }], advanced: [{ slug: "chlorophyll" }], high: [] }),
            source("a", "ability", "Overgrow", { flags: { pe: { abilityChosen: "basic" } }, system: { slug: "overgrow" } }),
            source("b", "ability", "Chlorophyll", { system: { slug: "chlorophyll" } })
        ]
    };
    await new Migration129AbilityTiers().updateActor(actor);
    assert.equal(actor.items[1].flags.pe.abilityChosen, "basic");
    assert.equal(actor.items[2].flags.pe.abilityChosen, "advanced");
});

await test("migration 0.129: leaves granted Abilities, other actors and a tier already held alone", async () => {
    const migration = new Migration129AbilityTiers();
    const warns = [];
    const warn = console.warn;
    console.warn = (...args) => warns.push(args.join(" "));
    try {
        const actor = {
            type: "pokemon", name: "Doublon",
            items: [
                species({ basic: [{ slug: "overgrow" }, { slug: "chlorophyll" }], advanced: [], high: [] }),
                source("a", "ability", "Overgrow", { flags: { pe: { abilityChosen: "basic" } }, system: { slug: "overgrow" } }),
                source("b", "ability", "Chlorophyll", { system: { slug: "chlorophyll" } }),
                source("c", "ability", "Overgrow", { flags: { pe: { grantedBy: { id: "feat" } } }, system: { slug: "overgrow" } })
            ]
        };
        await migration.updateActor(actor);
        assert.equal(actor.items[2].flags.pe?.abilityChosen, undefined, "the tier is held: no second flag");
        assert.equal(actor.items[3].flags.pe.abilityChosen, undefined, "granted: untouched");
        assert.equal(warns.length, 1, "reported for the GM");
        assert.match(warns[0], /Doublon/);

        const character = { type: "character", name: "PJ", items: [] };
        await migration.updateActor(character);
        assert.deepEqual(character.items, []);
    } finally { console.warn = warn; }
});

await test("migration 0.129: is 0.129 and idempotent", async () => {
    assert.equal(Migration129AbilityTiers.version, 0.129);
    const actor = {
        type: "pokemon", name: "Test",
        items: [species({ basic: [{ slug: "overgrow" }], advanced: [], high: [] }), source("b", "ability", "Overgrow", { system: { slug: "overgrow" } })]
    };
    const migration = new Migration129AbilityTiers();
    await migration.updateActor(actor);
    const once = JSON.stringify(actor);
    await migration.updateActor(actor);
    assert.equal(JSON.stringify(actor), once);
});

if (failures) { console.error(`\n${failures} test(s) failed`); process.exit(1); }
console.log("\nAll ability-tier tests passed");
