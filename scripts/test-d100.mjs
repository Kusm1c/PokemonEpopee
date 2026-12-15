/**
 * Migrations 116-117: the last d20 values of the data become d100 values, PTR's evasions
 * the Évasion (ÉVA); and which Trainer's party rules reach a Pokémon.
 * Run: node scripts/test-d100.mjs
 */
import assert from "node:assert/strict";
import {
    convertItemToD100, convertActorToD100, thresholdToD100,
    convertItemEvasionToEsquive, convertActorEvasionToEsquive, ESQUIVE_PATH
} from "../src/module/migration/d100.js";
import { resolvePartyTrainer } from "../src/module/actor/pokemon/party.js";
import { moveAc } from "../src/module/item/move/accuracy.js";
globalThis.foundry ??= { utils: { deepClone: (o) => structuredClone(o) } };
const { Migration118Accuracy, sameRules } = await import("../src/module/migration/migrations/118-accuracy.js");
const { ACCURACY_118 } = await import("../src/module/migration/data/accuracy-118.js");
const { Migration119Rules } = await import("../src/module/migration/migrations/119-rules.js");
const { RULES_119 } = await import("../src/module/migration/data/rules-119.js");
const { Migration120Rules } = await import("../src/module/migration/migrations/120-rules.js");
const { RULES_120 } = await import("../src/module/migration/data/rules-120.js");
const { Migration121Rules } = await import("../src/module/migration/migrations/121-rules.js");
const { RULES_121 } = await import("../src/module/migration/data/rules-121.js");
const { Migration126Rules } = await import("../src/module/migration/migrations/126-rules.js");
const { RULES_126 } = await import("../src/module/migration/data/rules-126.js");
const { Migration127Rules } = await import("../src/module/migration/migrations/127-rules.js");
const { RULES_127 } = await import("../src/module/migration/data/rules-127.js");
const { extractRemoveEffects } = await import("../src/module/rules/helpers.js");
const { PTUPredicate } = await import("../src/module/system/predication.js");

let failures = 0;
async function test(name, fn) {
    try { await fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

const move = (system, extra = {}) => ({ _id: "x", type: "move", name: "M", system: { rules: [], ...system }, ...extra });

await test("a d20 threshold t becomes 5t - 5", () => {
    assert.equal(thresholdToD100(18), 85);
    assert.equal(thresholdToD100(2), 5);
    assert.equal(thresholdToD100(20), 95);
});

await test("ApplyEffect thresholds 2-20 convert, keeping their type; 1, 'even' and d100 values stay", () => {
    const item = move({ rules: [
        { key: "ApplyEffect", range: "18" }, { key: "ApplyEffect", range: 15 }, { key: "ApplyEffect", range: "1" },
        { key: "ApplyEffect", range: "even" }, { key: "ApplyEffect", range: "85" }, { key: "ApplyEffect", range: "" }
    ] });
    convertItemToD100(item);
    assert.deepEqual(item.system.rules.map((r) => r.range), ["85", 70, "1", "even", "85", ""]);
});

await test("move AC 1-9 converts; 0 and 10+ stay", () => {
    for (const [from, to] of [["2", "5"], [5, 20], ["9", "40"], ["0", "0"], ["10", "10"], ["25", "25"], ["--", "--"]]) {
        const item = move({ ac: from });
        convertItemToD100(item);
        assert.equal(item.system.ac, to, `AC ${from}`);
    }
});

await test("crit range bonuses: d20 faces x5, d100 values left alone", () => {
    const rule = (value, extra = {}) => ({ key: "FlatModifier", selectors: ["{item|id}-crit-range"], value, ...extra });
    const item = move({ rules: [rule(2), rule("3"), rule(20), rule(10), rule(-1)] });
    convertItemToD100(item);
    assert.deepEqual(item.system.rules.map((r) => r.value), [10, "15", 100, 10, -5]);

    const chiStrike = move({ rules: [rule(5)] }, { _id: "mZiBrLEtR00cLTdz" });
    convertItemToD100(chiStrike);
    assert.equal(chiStrike.system.rules[0].value, 25);

    const ordre = { _id: "eJVB4rtFCpUrukL2", type: "effect", system: { rules: [{ key: "ActiveEffectLike", path: "system.modifiers.critRange.mod", value: 5 }] } };
    convertItemToD100(ordre);
    assert.equal(ordre.system.rules[0].value, 5);

    const copy = { _id: "own", type: "effect", flags: { core: { sourceId: "Compendium.pe.effects.Item.eJVB4rtFCpUrukL2" } }, system: { rules: [{ key: "ActiveEffectLike", path: "system.modifiers.critRange.mod", value: 5 }] } };
    convertItemToD100(copy);
    assert.equal(copy.system.rules[0].value, 5);
});

await test("effect range bonuses 1-4 x5", () => {
    const item = { _id: "e", type: "effect", system: { rules: [
        { key: "ActiveEffectLike", path: "system.modifiers.effectRange.mod", value: 2 },
        { key: "FlatModifier", selectors: ["poison-effect-range"], value: 1 },
        { key: "ActiveEffectLike", path: "system.modifiers.effectRange.mod", value: 5 }
    ] } };
    convertItemToD100(item);
    assert.deepEqual(item.system.rules.map((r) => r.value), [10, 5, 5]);
});

await test("Ordre : Résilience raises the Évasion (ÉVA)", () => {
    const item = { _id: "SgiJbGy3r8sNvZOt", type: "effect", system: { rules: [
        { key: "ActiveEffectLike", mode: "add", path: "system.modifiers.evasion.physical.mod", value: 5 },
        { key: "ActiveEffectLike", mode: "add", path: "system.modifiers.evasion.special.mod", value: 5 },
        { key: "ActiveEffectLike", mode: "add", path: "system.modifiers.evasion.speed.mod", value: 5 },
        { key: "FlatModifier", selectors: "save-check", value: 5 }
    ] } };
    convertItemToD100(item);
    assert.deepEqual(item.system.rules.map((r) => r.path ?? r.key), ["system.secondaryStats.esquive.mod.mod", "FlatModifier"]);
    assert.equal(item.system.rules[0].value, 5);
});

await test("a second run changes nothing", () => {
    const item = move({ ac: "2", rules: [{ key: "ApplyEffect", range: "18" }, { key: "FlatModifier", selectors: ["{item|id}-crit-range"], value: 2 }] });
    convertItemToD100(item);
    // A converted item is stamped 0.116 by the migration runner, which Migration116 skips;
    // run twice on purpose, the values that are now d100 no longer look like d20 values.
    const changes = convertItemToD100(item);
    assert.deepEqual(changes.filter((c) => c.why !== "ac"), []);
});

await test("an actor's own crit / effect range", () => {
    const actor = { system: { modifiers: { critRange: { value: 2, mod: 0 }, effectRange: { value: 1, mod: 0 } } } };
    convertActorToD100(actor);
    assert.equal(actor.system.modifiers.critRange.value, 10);
    assert.equal(actor.system.modifiers.effectRange.value, 5);
});

// --- Migration 117: PTR evasions -> Évasion (ÉVA)
const evasion = (kind, value, extra = {}) => ({ key: "ActiveEffectLike", mode: "add", path: `system.modifiers.evasion.${kind}.mod`, phase: "applyAEs", value, ...extra });

await test("three evasions +1 become one Évasion +5, in place of the first", () => {
    const item = { type: "ability", system: { rules: [
        { key: "RollOption", option: "a" }, evasion("physical", 1), evasion("special", 1), evasion("speed", 1), { key: "FlatModifier", selectors: ["x"], value: 1 }
    ] } };
    convertItemEvasionToEsquive(item);
    assert.deepEqual(item.system.rules.map((r) => r.path ?? r.key), ["RollOption", ESQUIVE_PATH, "FlatModifier"]);
    assert.equal(item.system.rules[1].value, 5);
    assert.equal(item.system.rules[1].mode, "add");
    assert.equal(item.system.rules[1].phase, "applyAEs");
});

await test("several evasions: the highest of them, not their sum", () => {
    const item = { system: { rules: [evasion("physical", 1), evasion("speed", 3), evasion("special", 2)] } };
    convertItemEvasionToEsquive(item);
    assert.equal(item.system.rules.length, 1);
    assert.equal(item.system.rules[0].value, 15);
});

await test("subtract becomes a negative add; one evasion alone converts too", () => {
    const item = { system: { rules: [evasion("physical", 2, { mode: "subtract" }), evasion("special", 2, { mode: "subtract" }), evasion("speed", 2, { mode: "subtract" })] } };
    convertItemEvasionToEsquive(item);
    assert.deepEqual(item.system.rules.map((r) => [r.mode, r.value]), [["add", -10]]);
    const single = { system: { rules: [evasion("speed", 2)] } };
    convertItemEvasionToEsquive(single);
    assert.deepEqual(single.system.rules.map((r) => [r.path, r.value]), [[ESQUIVE_PATH, 10]]);
});

await test("different predicates stay separate; values of 5 and more are already d100", () => {
    const p = { gte: ["{actor|system.health.injuries}", 3] };
    const item = { system: { rules: [
        evasion("physical", 1, { predicate: p }), evasion("special", 1, { predicate: p }),
        evasion("physical", 2, { predicate: ["species:gengar"] }), evasion("speed", 5)
    ] } };
    convertItemEvasionToEsquive(item);
    assert.deepEqual(item.system.rules.map((r) => [JSON.stringify(r.predicate ?? []), r.value]), [
        [JSON.stringify(p), 5], ['["species:gengar"]', 10], ["[]", 5]
    ]);
});

await test("formulas and other modes are left as they are; a second run changes nothing", () => {
    const item = { system: { rules: [evasion("physical", "@actor.level"), evasion("speed", 2, { mode: "override" }), evasion("special", 1)] } };
    convertItemEvasionToEsquive(item);
    assert.deepEqual(item.system.rules.map((r) => r.path), ["system.modifiers.evasion.physical.mod", "system.modifiers.evasion.speed.mod", ESQUIVE_PATH]);
    assert.deepEqual(convertItemEvasionToEsquive({ system: { rules: [{ key: "ActiveEffectLike", path: ESQUIVE_PATH, mode: "add", value: 5 }] } }), []);
});

await test("the evasions typed on an actor move to the Évasion (ÉVA) modifier", () => {
    const actor = { system: {
        modifiers: { evasion: { physical: { value: 1, mod: 0 }, special: { value: 2, mod: 0 }, speed: { value: 0, mod: 0 } } },
        secondaryStats: { esquive: { value: 0, mod: { value: 3, mod: 0 }, stage: { value: 0, mod: 0 } } }
    } };
    convertActorEvasionToEsquive(actor);
    assert.equal(actor.system.secondaryStats.esquive.mod.value, 13);
    assert.deepEqual(Object.values(actor.system.modifiers.evasion).map((e) => e.value), [0, 0, 0]);
    assert.deepEqual(convertActorEvasionToEsquive(actor), []);
});

// --- Party rules: which Trainer
const folder = (name, parent = null, contents = []) => ({ id: name + (parent?.id ?? ""), name, folder: parent, contents });
const trainer = (id, f = null) => ({ id, type: "character", folder: f });

await test("party: the folder decides - Party of a Trainer's folder, nobody in Box", () => {
    const ash = trainer("ash"); const misty = trainer("misty");
    const ashFolder = folder("Ash", null, [ash]); ash.folder = ashFolder;
    const party = folder("Party", ashFolder); const box = folder("Box", ashFolder);
    const ctx = { getActor: (id) => ({ ash, misty })[id] ?? null, getUser: () => null };
    // Flags still name Misty: the folder wins.
    assert.equal(resolvePartyTrainer({ folder: party, flags: { pe: { party: { trainer: "misty" } } } }, ctx), ash);
    assert.equal(resolvePartyTrainer({ folder: box, flags: { pe: { party: { trainer: "ash" } } } }, ctx), null);
});

await test("party: outside those folders, the flags, then the one player's character", () => {
    const ash = trainer("ash"); const brock = trainer("brock");
    const users = { u1: { isGM: false, character: ash }, u2: { isGM: false, character: brock }, gm: { isGM: true, character: brock } };
    const ctx = { getActor: (id) => ({ ash, brock })[id] ?? null, getUser: (id) => users[id] ?? null, ownerLevel: 3 };
    assert.equal(resolvePartyTrainer({ folder: folder("Route 1"), flags: { pe: { party: { trainer: "brock" } } } }, ctx), brock);
    assert.equal(resolvePartyTrainer({ flags: { pe: { party: { trainer: "brock", boxed: true } } } }, ctx), null);
    assert.equal(resolvePartyTrainer({ ownership: { default: 0, u1: 3, gm: 3 } }, ctx), ash);
    assert.equal(resolvePartyTrainer({ ownership: { u1: 3, u2: 3 } }, ctx), null);
    assert.equal(resolvePartyTrainer({ ownership: { u1: 2 } }, ctx), null);
});

// --- AC: a move with no AC makes no accuracy check
await test("AC: numbers are ACs; '--', 'None', blank and null are no accuracy check", () => {
    assert.deepEqual(["20", 0, "0", "5", 35].map(moveAc), [20, 0, 0, 5, 35]);
    assert.deepEqual(["--", "None", "See Effect", "", "  ", null, undefined].map(moveAc), [null, null, null, null, null, null, null]);
});

// --- Migration 118: accuracy rules of the copies on actors
await test("118: an unedited copy gets the compendium's new rules; an edited one is left", async () => {
    const [id, entry] = Object.entries(ACCURACY_118).find(([, e]) => e.name === "Effect: Mud-Slap");
    assert.equal(entry.to[0].path, "system.secondaryStats.precision.stage.mod");
    assert.equal(entry.to[0].value, -1);
    const migration = new Migration118Accuracy();
    const copy = { _id: "aaaaaaaaaaaaaaaa", flags: { core: { sourceId: `Compendium.pe.effects.Item.${id}` } }, system: { rules: structuredClone(entry.from).map((r) => ({ ...r, priority: undefined })) } };
    await migration.updateItem(copy);
    assert.ok(sameRules(copy.system.rules, entry.to));
    const edited = { flags: { core: { sourceId: `Compendium.pe.effects.Item.${id}` } }, system: { rules: [{ ...entry.from[0], value: 3 }] } };
    await migration.updateItem(edited);
    assert.equal(edited.system.rules[0].value, 3);
    const newer = { flags: { core: { sourceId: `Compendium.pe.effects.Item.${id}` } }, system: { schema: { version: 0.118 }, rules: structuredClone(entry.from) } };
    await migration.updateItem(newer);
    assert.ok(sameRules(newer.system.rules, entry.from));
});

await test("118: every entry changes its rules, and no MdS rule keeps a d20-sized flat bonus", () => {
    for (const [id, entry] of Object.entries(ACCURACY_118)) {
        assert.ok(!sameRules(entry.from, entry.to), entry.name);
        for (const rule of entry.to) {
            if (rule.path === "system.secondaryStats.precision.stage.mod") assert.ok(Math.abs(rule.value) <= 6, entry.name);
            if (rule.path === "system.modifiers.acBonus.mod") assert.fail(`${entry.name}: acBonus left`);
        }
    }
});

await test("119: an unedited Frost Slash copy gets its rules; an edited or newer one is left", async () => {
    const [id, entry] = Object.entries(RULES_119).find(([, e]) => e.name === "Frost Slash");
    const migration = new Migration119Rules();
    const copy = { flags: { core: { sourceId: `Compendium.pe.moves.Item.${id}` } }, system: { schema: { version: 0.118 }, rules: [] } };
    await migration.updateItem(copy);
    assert.ok(sameRules(copy.system.rules, entry.to));
    const edited = { flags: { core: { sourceId: `Compendium.pe.moves.Item.${id}` } }, system: { rules: [{ key: "FlatModifier", selectors: "x", value: 1 }] } };
    await migration.updateItem(edited);
    assert.equal(edited.system.rules.length, 1);
    const newer = { flags: { core: { sourceId: `Compendium.pe.moves.Item.${id}` } }, system: { schema: { version: 0.119 }, rules: [] } };
    await migration.updateItem(newer);
    assert.deepEqual(newer.system.rules, []);
});

await test("Frost Slash: crit +10 only as a Pass Move, Freeze only otherwise (and not on Ice types)", () => {
    const [, entry] = Object.entries(RULES_119).find(([, e]) => e.name === "Frost Slash");
    const [toggle, crit, freeze] = entry.to;
    assert.equal(toggle.key, "RollOption");
    assert.equal(toggle.toggleable, true);
    assert.equal(toggle.domain, "{item|id}-attack");
    const pass = [toggle.option];
    assert.equal(new PTUPredicate(crit.predicate).test(pass), true);
    assert.equal(new PTUPredicate(crit.predicate).test([]), false);
    assert.equal(crit.value, 10);
    assert.equal(new PTUPredicate(freeze.predicate).test([]), true);
    assert.equal(new PTUPredicate(freeze.predicate).test(pass), false);
    assert.equal(new PTUPredicate(freeze.predicate).test(["target:types:ice"]), false);
    assert.equal(freeze.range, "90");
});

await test("120: unedited Motivation Solaire and Atout copies get their rules; an edited or newer one is left", async () => {
    const migration = new Migration120Rules();
    for (const [id, entry] of Object.entries(RULES_120)) {
        assert.ok(!sameRules(entry.from, entry.to), entry.name);
        const copy = { flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system: { schema: { version: 0.119 }, rules: structuredClone(entry.from) } };
        await migration.updateItem(copy);
        assert.ok(sameRules(copy.system.rules, entry.to), entry.name);
        const edited = { flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system: { rules: [{ key: "FlatModifier", selectors: "x", value: 1 }] } };
        await migration.updateItem(edited);
        assert.equal(edited.system.rules.length, 1, entry.name);
        const newer = { flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system: { schema: { version: 0.120 }, rules: structuredClone(entry.from) } };
        await migration.updateItem(newer);
        assert.ok(sameRules(newer.system.rules, entry.from), entry.name);
    }
});

await test("Motivation Solaire: +20 on the [QUÊTE] trainings only, for the party, ticked by default", () => {
    const [, entry] = Object.entries(RULES_120).find(([, e]) => e.name === "Motivation Solaire");
    const [option, bonus] = entry.to;
    assert.equal(option.option, "trainer:motivation-solaire");
    assert.equal(option.scope, "party");
    assert.equal(bonus.key, "FlatModifier");
    assert.deepEqual(bonus.selectors, ["training-quest-check"]);
    assert.equal(bonus.value, 20);
    assert.equal(bonus.scope, "party");
    assert.ok(!JSON.stringify(bonus.predicate).includes("manual"), "not offered unticked");
    assert.ok(!bonus.label.includes(":"), "no colon in a label");
});

await test("Atout: a Compteur d'Atout on the user once the attack is resolved", () => {
    const [, entry] = Object.entries(RULES_120).find(([, e]) => e.name === "Atout");
    const [apply] = entry.to;
    assert.equal(apply.key, "ApplyEffect");
    assert.equal(apply.affects, "origin");
    assert.deepEqual(apply.selectors, ["{item|id}-resolved"]);
    assert.match(apply.uuid, /^Compendium\.pe\.effects\.Item\.[A-Za-z0-9]{16}$/);
});

await test("126: unedited copies of the moves with fixed secondary effects get their rules; an edited or newer one is left", async () => {
    const migration = new Migration126Rules();
    for (const [id, entry] of Object.entries(RULES_126)) {
        const copy = (system) => ({ flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system });
        const old = copy({ schema: { version: 0.119 }, rules: structuredClone(entry.from), effect: entry.effect?.from });
        await migration.updateItem(old);
        assert.ok(sameRules(old.system.rules, entry.to), entry.name);
        assert.equal(old.system.effect, entry.effect?.to, entry.name);
        const edited = copy({ rules: [{ key: "FlatModifier", selectors: "x", value: 1 }] });
        await migration.updateItem(edited);
        assert.equal(edited.system.rules.length, 1, entry.name);
        const newer = copy({ schema: { version: 0.126 }, rules: structuredClone(entry.from) });
        await migration.updateItem(newer);
        assert.ok(sameRules(newer.system.rules, entry.from), entry.name);
    }
});

await test("126: Springtide Storm raises the user, or lowers the target in Therian Forme, never both", () => {
    const rules = Object.values(RULES_126).find((e) => e.name === "Springtide Storm").to;
    const [origin, target] = rules.filter((r) => r.key === "ApplyEffect");
    const passes = (rule, options) => new PTUPredicate(rule.predicate).test(options);
    assert.ok(passes(origin, []) && !passes(target, []));
    assert.ok(!passes(origin, ["move:mode:therian"]) && passes(target, ["move:mode:therian"]));
});

await test("127: unedited copies with fixed critical / effect ranges get their rules and text; an edited or newer one is left", async () => {
    const migration = new Migration127Rules();
    for (const [id, entry] of Object.entries(RULES_127)) {
        const copy = (system) => ({ flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system });
        const old = copy({ schema: { version: 0.119 }, rules: structuredClone(entry.from), effect: entry.effect?.from });
        await migration.updateItem(old);
        assert.ok(sameRules(old.system.rules, entry.to), entry.name);
        assert.equal(old.system.effect, entry.effect?.to, entry.name);
        const edited = copy({ rules: [{ key: "FlatModifier", selectors: "x", value: 1 }] });
        await migration.updateItem(edited);
        assert.equal(edited.system.rules.length, 1, entry.name);
        const newer = copy({ schema: { version: 0.127 }, rules: structuredClone(entry.from) });
        await migration.updateItem(newer);
        assert.ok(sameRules(newer.system.rules, entry.from), entry.name);
    }
});

await test("127: Beam Cannon only counts ranged single-target moves, Trick Shot only ranged damaging ones", () => {
    const passes = (rule, options) => new PTUPredicate(rule.predicate).test(options);
    const rule = (name) => Object.values(RULES_127).find((e) => e.name === name).to[0];
    assert.ok(passes(rule("Effect: Beam Cannon"), ["move:range:6"]));
    assert.ok(!passes(rule("Effect: Beam Cannon"), ["move:range:melee"]));
    assert.ok(!passes(rule("Effect: Beam Cannon"), ["move:range:6", "move:area"]));
    assert.ok(passes(rule("Effect: Trick Shot"), ["move:range:6", "move:area", "move:category:special"]));
    assert.ok(!passes(rule("Effect: Trick Shot"), ["move:range:melee", "move:category:physical"]));
});

await test("127: Dragon Cheer gives +20 to Dragon types and +10 to the others, never both", () => {
    const rules = RULES_127.ocMZ5Ntq5UZkCUHI.to;
    const passes = (rule, options) => new PTUPredicate(rule.predicate).test(options);
    for (const affects of ["target", "origin"]) {
        const prefix = affects === "target" ? "target" : "self";
        const pair = rules.filter((r) => r.affects === affects);
        assert.equal(pair.filter((r) => passes(r, [`${prefix}:types:dragon`])).length, 1);
        assert.equal(pair.filter((r) => passes(r, [`${prefix}:types:fire`])).length, 1);
    }
});

await test("121: unedited copies of the moves with Damage Base choices / counters get their rules; an edited or newer one is left", async () => {
    const migration = new Migration121Rules();
    const entries = Object.entries(RULES_121);
    assert.ok(entries.length >= 30, "all the moves of the lot");
    for (const [id, entry] of entries) {
        assert.ok(!sameRules(entry.from, entry.to), entry.name);
        const copy = { flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system: { schema: { version: 0.120 }, rules: structuredClone(entry.from) } };
        await migration.updateItem(copy);
        assert.ok(sameRules(copy.system.rules, entry.to), entry.name);
        const edited = { flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system: { rules: [{ key: "FlatModifier", selectors: "x", value: 1 }] } };
        await migration.updateItem(edited);
        assert.equal(edited.system.rules.length, 1, entry.name);
        const newer = { flags: { core: { sourceId: `Compendium.pe.${entry.pack}.Item.${id}` } }, system: { schema: { version: 0.121 }, rules: structuredClone(entry.from) } };
        await migration.updateItem(newer);
        assert.ok(sameRules(newer.system.rules, entry.from), entry.name);
    }
});

await test("Damage Base choices: each toggle in the attack dialog has its modifier, annotated with the Damage Bases", () => {
    const choices = Object.values(RULES_121).filter((e) => e.to.some((r) => r.key === "RollOption"));
    assert.ok(choices.length >= 25);
    for (const entry of choices) {
        const added = entry.to.slice(entry.from.length);
        const toggles = added.filter((r) => r.key === "RollOption");
        const modifiers = added.filter((r) => r.key === "FlatModifier");
        assert.equal(toggles.length, modifiers.length, entry.name);
        for (const toggle of toggles) {
            assert.equal(toggle.domain, "{item|id}-attack", entry.name);
            assert.ok(toggle.toggleable, entry.name);
            assert.match(toggle.label, /^BDD \d+ \(au lieu de \d+\) — \S/, entry.name);
            const modifier = modifiers.find((m) => m.predicate.includes(toggle.option));
            assert.ok(modifier, `${entry.name}: ${toggle.option}`);
            assert.deepEqual(modifier.selectors, ["{item|id}-damage-base"], entry.name);
            assert.ok(!JSON.stringify(modifier.predicate).includes("manual"), "the toggle is the choice");
            // "BDD 8 (au lieu de 4)" : the modifier is the difference.
            const [, shown, base] = toggle.label.match(/^BDD (\d+) \(au lieu de (\d+)\)/);
            assert.equal(modifier.value, Number(shown) - Number(base), `${entry.name}: ${toggle.label}`);
            assert.ok(modifier.value > 0, entry.name);
            assert.ok(modifier.slug, "one slug: the best choice counts, they do not add up");
        }
        assert.equal(new Set(modifiers.map((m) => m.slug)).size, 1, entry.name);
    }
});

await test("Counters of Damage Base: an Effect on a hit, the counter read by the Damage Base, a reset when the move misses", () => {
    for (const name of ["Taillade", "Strafing"]) {
        const [, entry] = Object.entries(RULES_121).find(([, e]) => e.name === name);
        const [apply, modifier, remove] = entry.to;
        assert.equal(apply.key, "ApplyEffect");
        assert.deepEqual(apply.selectors, ["{item|id}-damage-dealt"]);
        assert.equal(apply.affects, "origin");
        assert.equal(modifier.key, "FlatModifier");
        assert.deepEqual(modifier.selectors, ["{item|id}-damage-base"]);
        assert.match(modifier.value, /^min\(max\(@actor\.flags\.pe\.\w+,0\), 3\) \* 4$/);
        assert.equal(remove.key, "RemoveEffect");
        assert.deepEqual(remove.selectors, ["{item|id}-missed"]);
        assert.match(remove.effect, /^effet-compteur-de-/);
    }
    for (const name of ["Rollout", "Ice Ball"]) {
        const [, entry] = Object.entries(RULES_121).find(([, e]) => e.name === name);
        assert.equal(entry.to.at(-1).key, "RemoveEffect", name);
    }
});

await test("RemoveEffect: the slugs of the rules of the domains that apply", () => {
    const rule = (domain, slug, ok = true) => (opts) => ok && opts.test.includes("attack") ? slug : null;
    const actor = {
        synthetics: { removeEffects: { "m-missed": [rule("m-missed", "a"), rule("m-missed", "b", false)], "m-resolved": [rule("m-resolved", "a")] } },
        getSelfRollOptions: () => ["origin:x"]
    };
    assert.deepEqual(extractRemoveEffects({ actor, domains: ["m-resolved", "m-missed", "other"], options: ["attack"] }), ["a"]);
    assert.deepEqual(extractRemoveEffects({ actor, domains: ["m-missed"], options: [] }), []);
    assert.deepEqual(extractRemoveEffects({ actor: { synthetics: {} }, domains: ["m-missed"], options: [] }), []);
});

if (failures > 0) {
    console.error(`\n${failures} test(s) failed.`);
    process.exit(1);
}
console.log("\nAll d100 / Évasion / party tests passed.");
