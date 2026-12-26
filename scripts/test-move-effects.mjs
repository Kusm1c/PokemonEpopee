// What the move rules do, on made-up actors: runMoveEffects, chooseVariant, the undo.
// Run: node scripts/test-move-effects.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

/* A handful of Foundry, no more than what these modules touch. */
const getProperty = (o, p) => p.split(".").reduce((v, k) => v?.[k], o);
const setProperty = (o, p, v) => { const keys = p.split("."); const last = keys.pop(); keys.reduce((x, k) => x[k] ??= {}, o)[last] = v; };
const answers = [];
const cards = [];
globalThis.foundry = {
    utils: { getProperty, setProperty, deepClone: structuredClone, randomID: () => Math.random().toString(36).slice(2), escapeHTML: String },
    applications: { api: { DialogV2: {
        wait: async ({ buttons }) => { const wanted = answers.shift(); const b = buttons.find((x) => x.action === wanted || x.label === wanted) ?? null; return b ? b.callback() : null; },
        prompt: async () => answers.shift()
    } } }
};
const lang = JSON.parse(readFileSync(new URL("../static/lang/fr.json", import.meta.url), "utf8"));
globalThis.game = { i18n: { localize: (k) => { const v = getProperty(lang, k); return typeof v === "string" ? v : k; } }, settings: { get: () => true }, user: { id: "gm", isGM: true } };
globalThis.Handlebars = { escapeExpression: String };
globalThis.ChatMessage = { create: async (data) => cards.push(data), getSpeaker: () => ({}) };
globalThis.ui = { notifications: { warn() {}, info() {} } };
globalThis.CONFIG = { Dice: { randomUniform: () => 0 }, PTU: { rule: { elements: { builtin: {}, fromOwnedItem: () => [] } } } };
globalThis.Roll = class {
    constructor(formula) { this.formula = formula; this.dice = /\dd\d/.test(formula) ? [1] : []; }
    // Every die rolls 1.
    async evaluate() { this.total = Roll.safeEval(this.formula.replace(/(\d+)d\d+/g, "$1")); return this; }
    static safeEval(f) { return Function(...Object.getOwnPropertyNames(Math), `return ${f}`)(...Object.getOwnPropertyNames(Math).map((k) => Math[k])); }
};
const status = (slug) => ({ type: "condition", name: slug, system: { slug } });

const { STATUSES, runMoveEffects: run, undoMoveEffects, describe } = await import("../src/module/moves/outcomes.js");
const ko = (user, target) => target && target.system.health.value <= 0 ? ["target:ko"] : [];
const runMoveEffects = (params) => run({ ...params, helpers: { effectRangeBonus: () => 0, situationOptions: ko } });
const { rollDamageBase, previewDamageBase } = await import("../src/module/moves/damage-base.js");
const { PTUPredicate } = await import("../src/module/system/predication.js");

const world = new Map();
globalThis.fromUuid = async (uuid) => world.get(uuid) ?? (() => { const slug = Object.keys(STATUSES).find((s) => uuid.endsWith(STATUSES[s])); return slug ? { ...status(slug), flags: {}, toObject: () => status(slug) } : null; })();
globalThis.fromUuidSync = (uuid) => { const slug = Object.keys(STATUSES).find((s) => uuid.endsWith(STATUSES[s])); return slug ? { name: slug } : null; };

class FakeEffect {
    constructor(source, item) { Object.assign(this, { on: "hit", affects: "target", hpUnit: "max", tempHpUnit: "max", cure: [], label: item.name }, source); this.item = item; this.source = source; }
    get summary() { return describe(this); }
    resolveInjectedProperties(v) { return v; }
    test(options) { return !this.ignored && new PTUPredicate(...[this.source.predicate ?? []].flat()).test(options); }
}
CONFIG.PTU.rule.elements.builtin.MoveEffect = FakeEffect;

let n = 0;
function makeActor(name, { types = ["Normal"], hp = 100, max = 100, options = [] } = {}) {
    const actor = {
        uuid: `Actor.${name}`, name, type: "pokemon", isOwner: true, types, rules: [], iwr: { all: {} },
        system: { level: { current: 20 }, health: { value: hp, max }, tempHp: { value: 0, max: 0 }, stats: { atk: { total: 30, stage: { value: 0, mod: 0 } } }, modifiers: {} },
        items: new class extends Array { get(id) { return this.find((i) => i.id === id); } has(id) { return this.some((i) => i.id === id); } }(),
        getRollOptions: () => ["self:x"], getSelfRollOptions: (side) => [...types.map((t) => `${side}:types:${t.toLowerCase()}`), ...options],
        async update(data) { for (const [k, v] of Object.entries(data)) setProperty(this, k, v); },
        async createEmbeddedDocuments(_, data) { const made = data.map((d) => ({ ...structuredClone(d), id: `i${++n}`, toObject() { return structuredClone({ type: this.type, name: this.name, system: this.system }); } })); this.items.push(...made); return made; },
        async deleteEmbeddedDocuments(_, ids) { for (const id of ids) this.items.splice(this.items.findIndex((i) => i.id === id), 1); }
    };
    world.set(actor.uuid, actor);
    return actor;
}
function makeMove(actor, rules, system = {}) {
    const move = { id: "m1", type: "move", name: "Essai", slug: "essai", actor, system: { rules, type: "Normal", category: "Physical", ...system }, getRollOptions: () => ["move:x"], getRollOptionsWithTarget: () => [] };
    move.clone = (change) => makeMove(actor, rules, { ...move.system, ...change.system });
    actor.items = Object.assign(actor.items, {}); if (!actor.items.has("m1")) actor.items.push(move);
    actor.rules = rules.filter((r) => r.key === "MoveEffect").map((r) => new FakeEffect(r, move));
    return move;
}
const slugs = (actor) => Array.from(actor.items).filter((i) => i.type !== "move").map((i) => i.system.slug);
const E = (o) => ({ key: "MoveEffect", ...o });

test("a status on 70+: the die, the immune types, the switched off rule", async () => {
    const user = makeActor("A"), target = makeActor("B"), fire = makeActor("C", { types: ["Fire"] });
    const move = makeMove(user, [E({ status: "burned", range: 70 }), E({ status: "paralysis", ignored: true })]);
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: target }], roll: 69 });
    assert.deepEqual(slugs(target), []);
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: target }, { actor: fire }], roll: 70 });
    assert.deepEqual([slugs(target), slugs(fire)], [["burned"], []]);
    assert.match(cards.at(-1).content, /immunisé/);
});

test("a drain heals half of the damage, a recoil costs a third, once per card but for the damage", async () => {
    const user = makeActor("A", { hp: 40 }), target = makeActor("B");
    const move = makeMove(user, [E({ affects: "user", hp: 50, hpUnit: "damage" }), E({ affects: "user", stages: { atk: 1 } })]);
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: target, damage: 31 }], roll: 50 });
    assert.equal(user.system.health.value, 55);
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: target, damage: 10 }], roll: 50, skipUser: true });
    assert.equal(user.system.health.value, 60);
    assert.equal(slugs(user).length, 1);
    const recoil = makeMove(user, [E({ affects: "user", hp: "-@damage/3", hpUnit: "flat" })]);
    await runMoveEffects({ actor: user, move: recoil, on: "hit", targets: [{ actor: target, damage: 30 }], roll: 50 });
    assert.equal(user.system.health.value, 50);
});

test("Balance shares the HP, Destruction leaves -50 %, Faux-Chage leaves 1", async () => {
    const lot = JSON.parse(readFileSync(new URL("../packs/_import/pe-capacites-auto/moves/regles.patches.json", import.meta.url), "utf8"));
    const rules = (name) => lot.find((p) => p.name === name)._ops[0].set;
    const user = makeActor("A", { hp: 20 }), target = makeActor("B", { hp: 80 });
    await runMoveEffects({ actor: user, move: makeMove(user, rules("Pain Split")), on: "hit", targets: [{ actor: target }] });
    assert.deepEqual([user.system.health.value, target.system.health.value], [35, 65]);
    await runMoveEffects({ actor: user, move: makeMove(user, rules("Destruction")), on: "use" });
    assert.equal(user.system.health.value, -50);
    target.system.health.value = -12;
    await runMoveEffects({ actor: user, move: makeMove(user, rules("Faux-Chage")), on: "hit", targets: [{ actor: target, damage: 62 }] });
    assert.equal(target.system.health.value, 1);
});

test("one of several: the player's pick, the die's, or nothing", async () => {
    const user = makeActor("A"), target = makeActor("B");
    const rules = ["atk", "def"].map((s) => E({ choice: "Laquelle ?", stages: { [s]: 2 } }));
    const move = makeMove(user, rules);
    answers.push("pick-1");
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: target }] });
    assert.deepEqual(target.items[0].system.rules.map((r) => r.path), ["system.stats.def.stage.mod"]);
    answers.push("none");
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: target }] });
    assert.equal(target.items.length, 1);
    const random = makeMove(user, rules.map((r) => ({ ...r, random: true })));
    await runMoveEffects({ actor: user, move: random, on: "hit", targets: [{ actor: target }] });
    assert.deepEqual(target.items[1].system.rules.map((r) => r.path), ["system.stats.atk.stage.mod"]);
});

test("cures and cleared MdS, then Annuler puts everything back", async () => {
    const user = makeActor("A"), target = makeActor("B", { hp: 30 });
    await target.createEmbeddedDocuments("Item", [status("burned"), status("trapped")]);
    await runMoveEffects({ actor: user, move: makeMove(user, [E({ stages: { atk: -2 } })]), on: "hit", targets: [{ actor: target }] });
    await runMoveEffects({ actor: user, move: makeMove(user, [E({ cure: ["all"], clearStages: "all", hp: 50 })]), on: "hit", targets: [{ actor: target }] });
    assert.deepEqual([slugs(target), target.system.health.value], [["trapped"], 80]);
    const card = { flags: cards.at(-1).flags, isOwner: true, async update() { this.flags.pe.moveUndone = true; } };
    await undoMoveEffects(card);
    assert.equal(target.system.health.value, 30);
    assert.ok(slugs(target).includes("burned") && slugs(target).length === 3);
    await undoMoveEffects(card);
    assert.equal(slugs(target).length, 3);
});

test("types: gained, lost, set", async () => {
    const user = makeActor("A"), target = makeActor("B", { types: ["Fire"] });
    await runMoveEffects({ actor: user, move: makeMove(user, [E({ typeChange: "add", type: "Water", rounds: 5 }), E({ typeChange: "lose", type: "Fire" })]), on: "hit", targets: [{ actor: target }] });
    assert.deepEqual(Array.from(target.items).map((i) => i.system.rules[0].value), ["Fire,Water", "Normal"]);
});

test("K.O. en un coup: 30 + level - level, out of 100", async () => {
    const user = makeActor("A"), target = makeActor("B");
    const rule = { hp: "-@target.hp", hpUnit: "flat" };
    await runMoveEffects({ actor: user, move: makeMove(user, [E({ ...rule, chance: "0" })]), on: "hit", targets: [{ actor: target }] });
    assert.equal(target.system.health.value, 100);
    await runMoveEffects({ actor: user, move: makeMove(user, [E({ ...rule, chance: "30 + @user.level - @target.level" })]), on: "hit", targets: [{ actor: target }] });
    assert.equal(target.system.health.value, 0);
});

test("a computed Damage Base, with a question", async () => {
    const user = makeActor("A", { hp: 45 });
    const eruption = makeMove(user, [{ key: "MoveDamageBase", value: "15-floor(@user.hpLostPercent/10)" }]);
    assert.equal(previewDamageBase(eruption), 10);
    assert.equal((await rollDamageBase(eruption, { user, target: null, options: new Set() })).value, 10);
    answers.push(2);
    const round = makeMove(user, [{ key: "MoveDamageBase", value: "6+2*@ask", max: 12 }]);
    assert.equal((await rollDamageBase(round, { user, target: null, options: new Set() })).value, 10);
    assert.equal(await rollDamageBase(makeMove(user, []), { user, target: null, options: new Set() }), null);
});

/* -------------------------------------------- */
/*  Talents: struck, activate, turns, protections */
/* -------------------------------------------- */
const { runReactions: react, guardStages, guardStageEffects, resolveStages, stageEffect } = await import("../src/module/moves/outcomes.js");
const { moveImmunity, refusesStatus, hpLossGuarded } = await import("../src/module/environment/rules.js");
const talentLot = [JSON.parse(readFileSync(new URL("../packs/_import/pe-talents-auto/abilities/regles.patches.json", import.meta.url), "utf8"))].flat();
const talentRules = (name) => talentLot.find((p) => p.name === name)._ops[0].set;
const helpers = (extra = {}) => ({ effectRangeBonus: () => 0, situationOptions: (user, target) => [...ko(user, target), user.system.health.value <= user.system.health.max / 2 ? "self:hp:half" : null, ...(extra.situation ?? [])].filter(Boolean), gate: extra.gate ?? (async () => true), nearby: extra.nearby ?? (() => []) });
/** Give a Talent of the lot to an actor. */
function giveTalent(actor, name) {
    const item = { id: `t${++n}`, type: "ability", name, slug: name.toLowerCase(), actor, isOwner: true, system: { rules: talentRules(name) } };
    actor.items.push(item);
    actor.rules.push(...item.system.rules.filter((r) => r.key === "MoveEffect").map((r) => new FakeEffect(r, item)));
    actor.rollOptions = { all: Object.fromEntries(item.system.rules.filter((r) => r.key === "RollOption" && !r.toggleable && (r.domain ?? "all") === "all").map((r) => [r.option, true])) };
    return item;
}
const moveWith = (actor, options, rules = [], system = {}) => Object.assign(makeMove(actor, rules, system), { getRollOptions: () => options });
const kinds = (actor) => Array.from(actor.items).filter((i) => i.type === "condition").map((i) => i.system.slug);

test("Statik, Peau Dure: the one who is hit answers, on melee only", async () => {
    const attacker = makeActor("Att"), bearer = makeActor("Port");
    giveTalent(bearer, "Static"); giveTalent(bearer, "Rough Skin");
    const melee = moveWith(attacker, ["move:range:melee", "move:category:physical"]);
    await react({ actor: attacker, move: melee, targets: [{ actor: bearer, damage: 12 }], helpers: helpers() });
    assert.deepEqual(kinds(attacker), ["paralysis"]);
    assert.equal(attacker.system.health.value, 90);
    assert.equal(bearer.system.health.value, 100);
    const far = makeActor("Loin");
    await react({ actor: far, move: moveWith(far, ["move:category:special"]), targets: [{ actor: bearer, damage: 12 }], helpers: helpers() });
    assert.deepEqual([kinds(far), far.system.health.value], [[], 100]);
});

test("a Talent whose uses are spent, or refused, does nothing ; asked once for all its rules", async () => {
    const attacker = makeActor("Att"), bearer = makeActor("Port");
    giveTalent(bearer, "Static");
    let asked = 0;
    await react({ actor: attacker, move: moveWith(attacker, ["move:range:melee"]), targets: [{ actor: bearer, damage: 5 }], helpers: helpers({ gate: async () => { asked++; return false; } }) });
    assert.deepEqual([asked, kinds(attacker)], [1, []]);
});

test("Motorisé, Torche: the Type that hits, even for no damage ; a choice", async () => {
    const attacker = makeActor("Att"), bearer = makeActor("Port");
    giveTalent(bearer, "Torche");
    answers.push("pick-1");
    await react({ actor: attacker, move: moveWith(attacker, ["move:type:fire"]), targets: [{ actor: bearer, damage: 0 }], helpers: helpers() });
    assert.deepEqual(bearer.items.at(-1).system.rules.map((r) => [r.path, r.value]), [["system.stats.spatk.stage.mod", 1]]);
});

test("Acharné, Corps Sain, Simple, Contestation: what becomes of a change of MdS", () => {
    assert.deepEqual(guardStages({ atk: -1 }, { "stages:answer:atk:2": true }), { stages: { atk: -1 }, blocked: [], answer: { atk: 2 } });
    assert.deepEqual(guardStages({ atk: -1 }, { "stages:answer:atk:2": true }, { own: true }).answer, {});
    assert.deepEqual(guardStages({ atk: -1, def: 1 }, { "immunity:stages": true }), { stages: { def: 1 }, blocked: ["atk"], answer: {} });
    assert.deepEqual(guardStages({ atk: -1 }, { "immunity:stages": true }, { own: true }).stages, { atk: -1 });
    assert.deepEqual(guardStages({ atk: 1, def: -2 }, { "stages:double": true }, { own: true }).stages, { atk: 2, def: -4 });
    // Turned over, a loss from a foe is a gain: nothing to answer.
    assert.deepEqual(guardStages({ atk: -2 }, { "stages:invert": true, "stages:answer:atk:2": true }), { stages: { atk: 2 }, blocked: [], answer: {} });
    assert.deepEqual(guardStages({ spd: 2 }, { "stages:no-raise": true }, { own: true }).stages, {});
});

test("Intimidation on Acharné, on Corps Sain, through Brise Moule", async () => {
    const user = makeActor("Int"), defiant = makeActor("Ach"), clear = makeActor("Sain");
    const talent = giveTalent(user, "Intimidation"); giveTalent(defiant, "Defiant"); giveTalent(clear, "Clear Body");
    await runMoveEffects({ actor: user, move: talent, on: "activate", targets: [{ actor: defiant }, { actor: clear }] });
    const sums = (a) => Array.from(a.items).filter((i) => i.type === "effect").map((i) => i.system.rules[0].value);
    assert.deepEqual([sums(defiant), sums(clear)], [[-1, 2], []]);
    user.rollOptions.all["self:ignores:defensive"] = true;
    await runMoveEffects({ actor: user, move: talent, on: "activate", targets: [{ actor: clear }] });
    assert.deepEqual(sums(clear), [-1]);
});

test("the same protections for an Effect an ApplyEffect rule brings", () => {
    const user = makeActor("A"), clear = makeActor("B"), simple = makeActor("C");
    giveTalent(clear, "Clear Body"); giveTalent(simple, "Simple");
    const growl = stageEffect({ atk: -1 }, { name: "Effet : Rugissement", slug: "x" });
    assert.deepEqual(guardStageEffects([growl], clear, user), []);
    assert.equal(guardStageEffects([growl], simple, user)[0].system.rules[0].value, -2);
    assert.equal(guardStageEffects([growl], user, user)[0], growl);
});

test("Impudence: once per use, whichever target falls ; Boost Chimère: the best stat", async () => {
    const user = makeActor("Imp"), up = makeActor("B1"), down = makeActor("B2", { hp: 0 });
    const move = moveWith(user, []);
    giveTalent(user, "Impudence");
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: up, damage: 5 }, { actor: down, damage: 50 }] });
    assert.equal(Array.from(user.items).filter((i) => i.type === "effect").length, 1);
    const beast = { system: { stats: { atk: { total: 10 }, def: { total: 30 }, spatk: { total: 12 }, spdef: { total: 9 }, spd: { total: 28 } } } };
    assert.deepEqual(resolveStages({ highest: 1 }, { actor: beast }), { def: 1 });
    assert.deepEqual(resolveStages({ moveAttack: -2 }, { category: "Special" }), { spatk: -2 });
});

test("Ragelope: the rage it gives does not count for the rule next to it", async () => {
    const user = makeActor("Rag"), target = makeActor("B");
    const move = moveWith(user, ["move:category:physical"]);
    giveTalent(user, "Ragelope");
    user.getSelfRollOptions = () => []; user.getRollOptions = () => kinds(user).map((s) => `self:condition:${s}`);
    await runMoveEffects({ actor: user, move, on: "hit", targets: [{ actor: target, damage: 3 }], roll: 90 });
    assert.deepEqual(kinds(user), ["rage"]);
    assert.deepEqual(user.items.at(-1).system.rules.map((r) => r.path), ["system.stats.spd.stage.mod"]);
});

test("Synchro, Soufre: what the blow has just inflicted", async () => {
    const attacker = makeActor("Att"), bearer = makeActor("Syn");
    const move = moveWith(attacker, ["move:type:fire"], [E({ status: "burned" })]);
    giveTalent(bearer, "Synchronize"); giveTalent(attacker, "Brimstone");
    const inflicted = new Map(), targets = [{ actor: bearer, damage: 8 }];
    await runMoveEffects({ actor: attacker, move, on: "hit", targets, inflicted, roll: 50 });
    assert.deepEqual(kinds(bearer), ["burned", "poisoned"]);
    await react({ actor: attacker, move, targets, inflicted, helpers: helpers() });
    assert.deepEqual(kinds(attacker), ["burned", "poisoned"]);
});

test("around the bearer: the Ruin Talents, Mauvais Rêve on those who sleep", async () => {
    const user = makeActor("Ruine"), one = makeActor("U"), asleep = makeActor("D");
    giveTalent(user, "Sword of Ruin");
    await run({ actor: user, move: null, on: "enter", helpers: helpers({ nearby: (_a, who, radius) => who === "around" && radius === 5 ? [one, asleep] : [] }) });
    assert.deepEqual([one, asleep].map((a) => a.items[0]?.system.rules[0].path), ["system.stats.def.stage.mod", "system.stats.def.stage.mod"]);
    const dreams = giveTalent(user, "Bad Dreams");
    user.rules = user.rules.filter((r) => r.item === dreams);
    asleep.rollOptions = { all: { "condition:sleep": true } };
    await run({ actor: user, move: dreams, on: "activate", helpers: helpers({ nearby: () => [one, asleep] }) });
    assert.deepEqual([one, asleep].map((a) => a.system.health.value), [100, 90]);
});

test("Turbo ends its turn faster ; Garde Magik keeps its HP ; Tête de Roc feels no recoil", async () => {
    const user = makeActor("T");
    giveTalent(user, "Speed Boost");
    await run({ actor: user, move: null, on: "turn-end", helpers: helpers() });
    assert.equal(user.items.at(-1).system.rules[0].path, "system.stats.spd.stage.mod");
    const magic = makeActor("M"), rough = makeActor("R");
    giveTalent(magic, "Magic Guard"); giveTalent(rough, "Rough Skin");
    await react({ actor: magic, move: moveWith(magic, ["move:range:melee"]), targets: [{ actor: rough, damage: 3 }], helpers: helpers() });
    assert.equal(magic.system.health.value, 100);
    const rock = makeActor("K");
    giveTalent(rock, "Rock Head");
    await runMoveEffects({ actor: rock, move: makeMove(rock, [E({ affects: "user", hp: "-@damage/3", hpUnit: "flat" })]), on: "hit", targets: [{ actor: rough, damage: 30 }] });
    assert.equal(rock.system.health.value, 100);
});

test("Boost copies the MdS, Permugarde swaps them", async () => {
    const user = makeActor("A"), target = makeActor("B");
    user.system.stats = { def: { stage: { value: 0, mod: 1 } } }; target.system.stats = { def: { stage: { value: 0, mod: 3 } } };
    await runMoveEffects({ actor: user, move: makeMove(user, [E({ trade: "swap", tradeStats: ["def"] })]), on: "hit", targets: [{ actor: target }] });
    assert.deepEqual([user, target].map((a) => a.items.at(-1).system.rules[0].value), [2, -2]);
    const copy = makeActor("C");
    copy.system.stats = { def: { stage: { value: 0, mod: -1 } } };
    await runMoveEffects({ actor: copy, move: makeMove(copy, [E({ trade: "copy" })]), on: "hit", targets: [{ actor: target }] });
    assert.equal(copy.items.at(-1).system.rules[0].value, 4);
});

test("untouched by a kind of move, a condition, a loss of HP", () => {
    const bearer = { rollOptions: { all: { "immunity:move:sonic": true, "immunity:status:trapped": true, "immunity:hp-loss:burned": true } }, types: [] };
    assert.equal(moveImmunity(bearer, ["move:sonic"]), "immunity:move:sonic");
    assert.equal(moveImmunity(bearer, ["move:sonic", "origin:ignores:defensive"]), null);
    assert.equal(moveImmunity(bearer, ["move:powder"]), null);
    assert.deepEqual([refusesStatus(bearer, "trapped"), refusesStatus(bearer, "stuck")], [true, false]);
    assert.deepEqual([hpLossGuarded(bearer, "burned"), hpLossGuarded(bearer, "poisoned")], [true, false]);
});
