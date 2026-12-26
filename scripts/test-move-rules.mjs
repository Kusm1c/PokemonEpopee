// The move rules (MoveEffect, MoveVariant, MoveDamageBase): their pure part, and the rules written
// in the import lots. Run: node scripts/test-move-rules.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { STAGE_STATS, fillFormula, formulaData, sideValues, stepValue } from "../src/module/moves/formula.js";
import { PRESETS, TYPES, changesOf, choicesOf, pickedIn, ruleKey } from "../src/module/moves/variants.js";
import { CURABLE, HP_UNITS, STATUSES, applyHp, BONUSES, MOMENTS, RECIPIENTS, VIRTUAL_STATS, cleanStages, groupChoices, hpAmount, stageEffect, stageSum } from "../src/module/moves/outcomes.js";
import { finish } from "../src/module/moves/damage-base.js";
import { PTUPredicate } from "../src/module/system/predication.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const actor = (over = {}) => ({ system: { level: { current: 20 }, health: { value: 30, max: 120 }, stats: { atk: { total: 40, preStage: 36, stage: { value: 1, mod: 2 } }, def: { total: 20, stage: { value: -1, mod: 0 } } }, loyalty: { checked: 4 }, ...over }, species: { system: { size: { weightClass: 5 } } } });

test("a formula reads the user and the target", () => {
    const data = formulaData({ user: actor(), target: actor({ level: { current: 7 } }), damage: 33 });
    assert.equal(fillFormula("2*@target.weight + @user.level - @target.level", data), "2*(5) + (20) - (7)");
    assert.equal(fillFormula("@damage/2", data), "(33)/2");
    assert.equal(fillFormula("@user.unknown", data), "(0)");
    const side = sideValues(actor());
    assert.deepEqual([side.hpPercent, side.hpLostPercent, side.atk, side.mdsUp, side.mdsDown], [25, 75, 36, 3, 1]);
});

test("steps: the highest one reached", () => {
    const steps = "0=20, 5=15, 10=10, 35=8, 70=4";
    assert.deepEqual([0, 4, 5, 34, 35, 100].map((v) => stepValue(steps, v)), [20, 20, 15, 10, 8, 4]);
    assert.equal(stepValue("10=5", 3), null);
    assert.equal(finish({ steps }, 72), 4);
    assert.equal(finish({ min: 4, max: 12 }, 30), 12);
    assert.equal(finish({}, 0), 1);
});

test("an amount of HP is rounded down, never to nothing", () => {
    const side = { hp: 30, hpMax: 125 };
    assert.equal(hpAmount(50, "max", side), 62);
    assert.equal(hpAmount(-25, "max", side), -31);
    assert.equal(hpAmount(50, "damage", side, 33), 16);
    assert.equal(hpAmount(50, "damage", side, 1), 1);
    assert.equal(hpAmount(50, "damage", side, 0), 0);
    assert.equal(hpAmount(-1, "tick", side), -12);
    assert.equal(hpAmount(1, "fragment", side), 7);
    assert.equal(hpAmount(-20, "flat", side), -20);
});

test("temporary HP are lost first, a heal stops at the maximum", () => {
    assert.deepEqual(applyHp({ hp: 30, hpMax: 40, temp: 5 }, 25), { hp: 40, temp: 5 });
    assert.deepEqual(applyHp({ hp: 30, hpMax: 40, temp: 5 }, -12), { hp: 23, temp: 0 });
    assert.deepEqual(applyHp({ hp: 30, hpMax: 40, temp: 20 }, -12), { hp: 30, temp: 8 });
    // Over the maximum already: a heal takes nothing away.
    assert.deepEqual(applyHp({ hp: 50, hpMax: 40, temp: 0 }, 5), { hp: 50, temp: 0 });
});

test("MdS become one Effect, that clearing the MdS recognises", () => {
    assert.deepEqual(cleanStages({ atk: "2", def: 0, spd: "", esquive: -1, other: 4 }), { atk: 2, esquive: -1 });
    const effect = stageEffect({ atk: 2, esquive: -1 }, { name: "x", slug: "x" });
    assert.deepEqual(effect.system.rules.map((r) => [r.path, r.value]), [["system.stats.atk.stage.mod", 2], ["system.secondaryStats.esquive.stage.mod", -1]]);
    assert.equal(stageSum(effect), 1);
    assert.equal(stageSum({ type: "effect", system: { rules: [{ key: "GrantItem" }] } }), null);
    assert.equal(stageEffect({ atk: 1 }, { rounds: 5 }).system.duration.unit, "rounds");
});

test("rules of a same choice are one question", () => {
    const groups = groupChoices([{ choice: "A" }, {}, { choice: "A" }, { choice: "B" }]);
    assert.deepEqual(groups.map((g) => [g.choice, g.rules.length]), [[true, 2], [false, 1], [true, 1]]);
});

test("variants: ready-made lists, own lists, and the option that carries the pick", () => {
    assert.deepEqual(choicesOf({ choices: "category" }).map((c) => c.category), ["Physical", "Special"]);
    assert.equal(choicesOf({ choices: "type" }).length, TYPES.length);
    assert.deepEqual(choicesOf({ choices: "weather", damageBase: 10 }, { active: ["rainy"] }).map(changesOf), [{ type: "Water", damageBase: 10 }]);
    assert.deepEqual(choicesOf({ choices: "terrain" }, { active: [] }), []);
    const own = choicesOf({ choices: [{ label: "Forme Été", type: "Fire", damageBase: "" }, {}] });
    assert.deepEqual(own.map((c) => c.value), ["forme-ete", "choice-2"]);
    assert.deepEqual(changesOf(own[0]), { type: "Fire" });
    assert.deepEqual(pickedIn(["move:variant:r0:special", "self:x"]), [{ key: "r0", value: "special", option: "move:variant:r0:special" }]);
    assert.equal(ruleKey({}, 2), "r2");
});

/* What the lots write: every rule must be one the editor could have made. */
const lots = join(root, "packs", "_import");
const RULE_KEYS = {
    MoveEffect: ["on", "range", "affects", "choice", "optional", "random", "chance", "typeChange", "type", "status", "ignoreImmunity", "stages", "rounds", "clearStages", "hp", "hpUnit", "tempHp", "tempHpUnit", "cure", "uuid", "endEnvironment", "hazard", "hazardCount", "note",
        "radius", "bonuses", "trade", "tradeStats"],
    MoveVariant: ["choices", "optional", "auto", "random", "remember", "selection", "damageBase"],
    MoveDamageBase: ["value", "steps", "min", "max"]
};
const COMMON = ["key", "label", "predicate", "slug", "ignored", "priority"];
const HAZARDS = ["sticky-web", "spikes", "toxic-spikes", "rock-trap", "sharp-trap", "reflect", "light-screen", "aurora-veil", "rune-protect", "mist", "smokescreen"];

function* lotRules() {
    if (!existsSync(lots)) return;
    for (const lot of readdirSync(lots)) {
        for (const pack of ["moves", "abilities", "effects"]) {
        const dir = join(lots, lot, pack);
        if (!existsSync(dir)) continue;
        for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
            for (const doc of [JSON.parse(readFileSync(join(dir, file), "utf8"))].flat()) {
                const rules = doc.system?.rules ?? doc._ops?.filter((op) => op.path === "system.rules").flatMap((op) => op.set ?? []) ?? [];
                for (const rule of rules) if (RULE_KEYS[rule.key]) yield { rule, name: `${lot}/${doc.name}` };
            }
        }
        }
    }
}

test("the rules of the import lots are well formed", () => {
    let count = 0;
    for (const { rule, name } of lotRules()) {
        count++;
        for (const key of Object.keys(rule)) assert.ok([...COMMON, ...RULE_KEYS[rule.key]].includes(key), `${name}: unknown field ${key}`);
        const predicates = [rule.predicate, ...(Array.isArray(rule.choices) ? rule.choices.map((c) => c.predicate) : [])].filter(Boolean);
        for (const p of predicates) assert.ok(PTUPredicate.isValid(new PTUPredicate(...[p].flat())), `${name}: bad predicate ${JSON.stringify(p)}`);
        if (rule.key === "MoveEffect") {
            if (rule.status) assert.ok(rule.status in STATUSES, `${name}: unknown status ${rule.status}`);
            for (const s of rule.cure ?? []) assert.ok(s in STATUSES || ["all", "persistent"].includes(s), `${name}: unknown cure ${s}`);
            for (const unit of [rule.hpUnit, rule.tempHpUnit].filter(Boolean)) assert.ok(HP_UNITS.includes(unit), `${name}: ${unit}`);
            for (const [stat, n] of Object.entries(rule.stages ?? {})) assert.ok([...STAGE_STATS, ...VIRTUAL_STATS].includes(stat) && Number.isInteger(n) && n !== 0, `${name}: bad stages ${stat} ${n}`);
            for (const [key, n] of Object.entries(rule.bonuses ?? {})) assert.ok(key in BONUSES && Number(n), `${name}: bad bonus ${key}`);
            assert.ok(MOMENTS.includes(rule.on ?? "hit"), `${name}: ${rule.on}`);
            assert.ok(RECIPIENTS.includes(rule.affects ?? "target"), `${name}: ${rule.affects}`);
            assert.equal(["allies", "foes", "around"].includes(rule.affects), rule.radius !== undefined, `${name}: radius`);
            // Nobody is targeted by a turn or an entry.
            if (["turn-start", "turn-end", "enter"].includes(rule.on)) assert.notEqual(rule.affects ?? "target", "target", `${name}: a target on ${rule.on}`);
            if (rule.range !== undefined) assert.ok(rule.range >= 1 && rule.range <= 100, `${name}: on ${rule.range}+`);
            if (rule.hazard) assert.ok(HAZARDS.includes(rule.hazard), `${name}: ${rule.hazard}`);
            assert.ok(["status", "stages", "hp", "tempHp", "cure", "clearStages", "uuid", "hazard", "typeChange", "endEnvironment", "note", "bonuses", "trade"].some((k) => rule[k] !== undefined), `${name}: does nothing`);
        }
        if (rule.key === "MoveVariant" && typeof rule.choices === "string") assert.ok(PRESETS.includes(rule.choices), `${name}: ${rule.choices}`);
        if (rule.key === "MoveDamageBase") assert.ok(!/@(?!user\.|target\.|damage|ask)/.test(String(rule.value)), `${name}: ${rule.value}`);
    }
    if (count) console.log(`# ${count} move rules read in the lots`);
});

test("every curable status is one the editor knows", () => {
    for (const slug of CURABLE) assert.ok(slug in STATUSES, slug);
});

test("the migration gives the new rules to untouched copies only", async () => {
    const { RULES_130, POWERFUL_130, MODERATE_130 } = await import("../src/module/migration/data/moves-130.js");
    const { Migration130Moves } = await import("../src/module/migration/migrations/130-moves.js");
    globalThis.foundry ??= { utils: { deepClone: structuredClone } };
    const [id, entry] = Object.entries(RULES_130).find(([key]) => MODERATE_130.has(key));
    const copy = (rules, keywords = []) => ({ type: "move", _stats: { compendiumSource: `Compendium.pe.moves.Item.${id}` }, system: { rules, keywords } });
    const migration = new Migration130Moves();

    const plain = copy(structuredClone(entry.from));
    await migration.updateItem(plain);
    assert.deepEqual([plain.system.rules, plain.system.keywords], [entry.to, ["Modéré"]]);

    const edited = copy([...entry.from, { key: "MoveEffect", note: "à moi" }], ["Puissant"]);
    await migration.updateItem(edited);
    assert.equal(edited.system.rules.at(-1).note, "à moi");
    assert.deepEqual(edited.system.keywords, ["Puissant"]);
    assert.ok([...POWERFUL_130].every((key) => !MODERATE_130.has(key)));
});
