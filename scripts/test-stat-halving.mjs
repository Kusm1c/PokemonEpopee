// Statistiques divisées par 2 (system.stats.<stat>.halved) : node scripts/test-stat-halving.mjs
// Checks that a halved stat reaches every reader: the whole stat of a Powerful attack, the
// Fragment of a Moderate one, the Fragment de Vitesse of a status roll, the initiative stat.
import assert from "node:assert/strict";

globalThis.foundry = { utils: { duplicate: (o) => JSON.parse(JSON.stringify(o)) } };
globalThis.game = { settings: { get: () => false } };
globalThis.CONFIG = { PTU: { data: { natureData: {} } } };
Math.clamp ??= (n, min, max) => Math.min(Math.max(n, min), max); // Foundry adds it

const { calculateStatTotal } = await import("../src/module/actor/helpers.js");
const { statForFormula } = await import("../src/module/combat-math/actor.js").catch(() => ({}));
const { attackTerm } = await import("../src/module/combat-math/formula.js");
const { speedFragment } = await import("../src/module/statuses/roll.js");

// statForFormula lives next to Foundry-only helpers (i18n); same reading as the module.
const readStat = statForFormula ?? ((actor, stat) => actor.system.stats[stat].preStage ?? actor.system.stats[stat].total);

function stat(value, { mod = 0, stage = 0, halved = 0 } = {}) {
    return { value, levelUp: 0, mod: { value: 0, mod }, stage: { value: stage, mod: 0 }, ...(halved ? { halved } : {}) };
}

function actorWith(stats) {
    const { stats: prepared } = calculateStatTotal({ level: 30, actorStats: stats, nature: null, isTrainer: false });
    return { system: { stats: prepared } };
}

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test("Puissante physique : l'ATQ entière est divisée par 2", () => {
    const normal = actorWith({ hp: stat(10), atk: stat(41), def: stat(10), spatk: stat(10), spdef: stat(10), spd: stat(10) });
    const halved = actorWith({ hp: stat(10), atk: stat(41, { halved: 1 }), def: stat(10), spatk: stat(10), spdef: stat(10), spd: stat(10) });
    assert.equal(attackTerm(readStat(normal, "atk"), false), 41);
    assert.equal(attackTerm(readStat(halved, "atk"), false), 20); // 41 / 2 arrondi à l'inférieur
});

test("Puissante spéciale : l'ATQ SPÉ entière est divisée par 2", () => {
    const halved = actorWith({ hp: stat(10), atk: stat(10), def: stat(10), spatk: stat(36, { mod: 4, halved: 1 }), spdef: stat(10), spd: stat(10) });
    assert.equal(attackTerm(readStat(halved, "spatk"), false), 20); // (36 + 4) / 2
});

test("Modérée physique : le Fragment est pris sur l'ATQ divisée", () => {
    const halved = actorWith({ hp: stat(10), atk: stat(41, { halved: 1 }), def: stat(10), spatk: stat(10), spdef: stat(10), spd: stat(10) });
    // Fragment de 20 = 5 ; pas Fragment de 41 (11) divisé par 2.
    assert.equal(attackTerm(readStat(halved, "atk"), true), 5);
});

test("Modérée spéciale : le Fragment est pris sur l'ATQ SPÉ divisée", () => {
    const halved = actorWith({ hp: stat(10), atk: stat(10), def: stat(10), spatk: stat(30, { halved: 1 }), spdef: stat(10), spd: stat(10) });
    assert.equal(attackTerm(readStat(halved, "spatk"), true), 4); // Fragment de 15
});

test("Jet de statut : Fragment de Vitesse sur la Vitesse divisée (Paralysie)", () => {
    const normal = actorWith({ hp: stat(10), atk: stat(10), def: stat(10), spatk: stat(10), spdef: stat(10), spd: stat(30) });
    const paralysed = actorWith({ hp: stat(10), atk: stat(10), def: stat(10), spatk: stat(10), spdef: stat(10), spd: stat(30, { halved: 1 }) });
    assert.equal(speedFragment(readStat(normal, "spd")), 8);
    assert.equal(speedFragment(readStat(paralysed, "spd")), 4); // Fragment de 15
    assert.equal(paralysed.system.stats.spd.total, 15); // initiative, fiche
});

test("Les MdS s'appliquent après la division, sans la compter deux fois", () => {
    const halved = actorWith({ hp: stat(10), atk: stat(40, { stage: 2, halved: 1 }), def: stat(10), spatk: stat(10), spdef: stat(10), spd: stat(10) });
    assert.equal(halved.system.stats.atk.preStage, 20); // lu par les dégâts (MdS en dés à part)
    assert.equal(halved.system.stats.atk.total, 24);    // affichage PTR : 20 + 2 × 10 %
});

test("Deux divisions : divisé par 4 ; jamais sous 1", () => {
    const twice = actorWith({ hp: stat(10), atk: stat(41, { halved: 2 }), def: stat(1, { halved: 1 }), spatk: stat(10), spdef: stat(10), spd: stat(10) });
    assert.equal(readStat(twice, "atk"), 10);
    assert.equal(readStat(twice, "def"), 1);
});

let failed = 0;
for (const [name, fn] of tests) {
    try { fn(); console.log(`OK  ${name}`); }
    catch (error) { failed += 1; console.error(`ÉCHEC  ${name}\n${error.message}`); }
}
if (failed) { console.error(`${failed} test(s) en échec.`); process.exit(1); }
console.log("All stat halving tests passed.");
