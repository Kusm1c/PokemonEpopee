import assert from "node:assert/strict";
import { resolveTier, hpFragment, speedFragment, sleepPenalty, sacrificeBonus } from "../src/module/statuses/roll.js";
import { STATUS_DEFINITIONS, TRAP_DEFINITIONS, COAT_DEFINITIONS, ALL_STATUS_DEFINITIONS, statusDefinition, whenReapplied } from "../src/module/statuses/definitions.js";
import { resolveStatusRoll, absorbByClone } from "../src/module/statuses/apply-effect.js";
import { resolveDecay, resolveTrapDuration } from "../src/module/statuses/duration.js";
import { SACRIFICE_ACTIONS, STATUS_TIERS } from "../src/module/statuses/config.js";

function test(name, fn) {
    fn();
    console.log(`OK  ${name}`);
}

const roll = (slug, total, state = {}) => resolveStatusRoll(statusDefinition(slug), total, { maxHp: 100, ...state });

test("tier thresholds", () => {
    assert.equal(resolveTier(-20).id, "aucune");
    assert.equal(resolveTier(50).id, "aucune");
    assert.equal(resolveTier(51).id, "faible");
    assert.equal(resolveTier(75).id, "faible");
    assert.equal(resolveTier(76).id, "moyenne");
    assert.equal(resolveTier(100).id, "moyenne");
    assert.equal(resolveTier(101).id, "forte");
    assert.equal(resolveTier(125).id, "forte");
    assert.equal(resolveTier(126).id, "tresForte");
    assert.equal(resolveTier(150).id, "tresForte");
    assert.equal(resolveTier(151).id, "complete");
});

test("Fragments and flat bonuses", () => {
    assert.equal(hpFragment(100), 5);
    assert.equal(hpFragment(101), 6);
    assert.equal(hpFragment(0), 0);
    assert.equal(speedFragment(30), 8);
    assert.equal(speedFragment(0), 0);
    assert.equal(sleepPenalty(5), -50);
    assert.equal(sleepPenalty(0), 0);
    assert.equal(sacrificeBonus(2), 50);
    assert.deepEqual(SACRIFICE_ACTIONS.pokemon, ["deplacement", "capacite"]);
    assert.deepEqual(SACRIFICE_ACTIONS.character, ["deplacement", "dresseur", "commandement"]);
});

test("every definition covers every tier exactly once", () => {
    for (const [slug, definition] of Object.entries(ALL_STATUS_DEFINITIONS)) {
        assert.equal(definition.slug, slug);
        for (const tier of STATUS_TIERS) {
            const bands = definition.bands.filter(b => b.tiers.includes(tier.id));
            assert.equal(bands.length, 1, `${slug} / ${tier.id}`);
        }
    }
});

test("Brûlure and Engelure", () => {
    for (const slug of ["burned", "frostbite"]) {
        // Rolled at the start of the turn, lost at its end.
        assert.equal(roll(slug, 100).changes.hpLoss, 0);
        assert.equal(roll(slug, 100).changes.hpLossAtTurnEnd, 5);
        assert.equal(roll(slug, 101).changes.hpLoss, 0);
        assert.equal(roll(slug, 101).changes.cured, false);
        assert.equal(roll(slug, 126).changes.cured, true);
    }
    assert.deepEqual(STATUS_DEFINITIONS.burned.typeImmunities, ["Fire"]);
    assert.deepEqual(STATUS_DEFINITIONS.frostbite.typeImmunities, ["Ice"]);
});

test("Empoisonnement: intensity", () => {
    const weak = roll("poisoned", 60, { intensity: 2 });
    assert.equal(weak.changes.hpLoss, 10);
    assert.deepEqual(weak.changes.intensity, { from: 2, to: 3 });
    const strong = roll("poisoned", 110, { intensity: 3 });
    assert.equal(strong.changes.hpLoss, 15);
    assert.equal(strong.changes.intensity, null);
    const fades = roll("poisoned", 130, { intensity: 6 });
    assert.equal(fades.changes.hpLoss, 0);
    assert.deepEqual(fades.changes.intensity, { from: 6, to: 2 });
    assert.equal(fades.changes.cured, false);
    assert.equal(roll("poisoned", 160, { intensity: 4 }).changes.cured, true);
});

test("Confusion: Modérée self-damage", () => {
    assert.equal(roll("confused", 40, { moderateDamage: 12 }).changes.hpLoss, 12);
    assert.equal(roll("confused", 90, { moderateDamage: 12 }).changes.hpLoss, 12);
    assert.equal(roll("confused", 101, { moderateDamage: 12 }).changes.cured, true);
});

test("Sommeil: intensity goes down, 101+ cures", () => {
    const asleep = roll("sleep", 100, { intensity: 5 });
    assert.deepEqual(asleep.changes.intensity, { from: 5, to: 4 });
    assert.equal(asleep.changes.cured, false);
    assert.equal(roll("sleep", 101, { intensity: 5 }).changes.cured, true);
    assert.equal(roll("sleep", 60, { intensity: 0 }).changes.intensity.to, 0);
});

test("Amoureux, Peur, Rage, Répression, Paralysie cure on their bands", () => {
    assert.equal(roll("infatuation", 75).changes.cured, false);
    assert.equal(roll("infatuation", 101).changes.cured, true);
    assert.equal(STATUS_DEFINITIONS.infatuation.pokemonOnly, true);
    for (const slug of ["fear", "rage", "suppressed", "paralysis"]) {
        assert.equal(roll(slug, 125).changes.cured, false, slug);
        assert.equal(roll(slug, 126).changes.cured, true, slug);
    }
});

test("Pièges: damage, escape, duration", () => {
    assert.equal(roll("magma-vortex", 125, { durationTotal: 5, durationRemaining: 3 }).changes.hpLoss, 10);
    assert.equal(roll("harassment", 10).changes.hpLoss, 15);
    assert.equal(roll("magma-vortex", 140).changes.hpLoss, 0);
    const loosens = roll("flame-dance", 160, { durationTotal: 5, durationRemaining: 5 });
    assert.equal(loosens.changes.hpLoss, 0);
    assert.deepEqual(loosens.changes.duration, { from: 5, to: 1, delta: -4 });
    assert.equal(loosens.changes.cured, false);
    assert.equal(roll("flame-dance", 160, { durationTotal: 5, durationRemaining: 3 }).changes.cured, true);
    // Barrage lasts the scene: nothing to shorten.
    assert.equal(roll("block", 160, { durationTotal: null }).changes.cured, false);
    assert.equal(TRAP_DEFINITIONS.secretion.trap.extendsOnReapply, 2);
    assert.equal(TRAP_DEFINITIONS["time-howl"].trap.rounds, 20);
});

test("Manteaux: countdown", () => {
    assert.deepEqual(resolveDecay(null, "start"), { value: 2, ended: false });
    assert.deepEqual(resolveDecay(2, "start"), { value: 1, ended: false });
    assert.deepEqual(resolveDecay(1, "start"), { value: 0, ended: true });
    assert.deepEqual(resolveDecay(1, "reset"), { value: null, ended: false });
    assert.deepEqual(roll("mist-coat", 60).changes.decay, { from: null, to: 2 });
    assert.deepEqual(roll("mist-coat", 110, { decay: 1 }).changes.decay, { from: 1, to: null });
    assert.equal(roll("mist-coat", 110).changes.decay, null);
    assert.equal(roll("mist-coat", 60, { decay: 1 }).changes.cured, true);
});

test("Racines and Anneau Hydro heal every turn", () => {
    for (const slug of ["roots", "aqua-ring"]) {
        assert.equal(roll(slug, 60).changes.heal, 5);
        assert.equal(roll(slug, 110).changes.heal, 5);
        assert.equal(roll(slug, 130).changes.heal, 10);
    }
});

test("Nuée de Poudre and Clonage", () => {
    assert.deepEqual(roll("powder-cloud", 60, { intensity: 1 }).changes.intensity, { from: 1, to: 2 });
    assert.equal(roll("powder-cloud", 130, { intensity: 1 }).changes.cured, true);
    assert.deepEqual(roll("substitute", 60, { clone: 26 }).changes.clone, { from: 26, to: 21 });
    assert.deepEqual(roll("substitute", 140, { clone: 26 }).changes.clone, { from: 26, to: 31 });
    assert.equal(roll("substitute", 60, { clone: 3 }).changes.cured, true);
    assert.deepEqual(absorbByClone(30, 10), { toBearer: 0, cloneHp: 0, absorbed: 10 });
    assert.deepEqual(absorbByClone(4, 10), { toBearer: 0, cloneHp: 6, absorbed: 4 });
    assert.deepEqual(absorbByClone(4, 0), { toBearer: 4, cloneHp: 0, absorbed: 0 });
});

test("categories merge without collisions", () => {
    const count = Object.keys(STATUS_DEFINITIONS).length + Object.keys(TRAP_DEFINITIONS).length + Object.keys(COAT_DEFINITIONS).length;
    assert.equal(Object.keys(ALL_STATUS_DEFINITIONS).length, count);
    assert.equal(count, 10 + 15 + 9);
    assert.equal(statusDefinition("toString"), null);
});

test("a status the bearer has already is not a second copy", () => {
    assert.equal(whenReapplied("burned", false), "keep");
    assert.equal(whenReapplied("poisoned", true), "increase");
    assert.equal(whenReapplied("sleep", true), "increase");
    assert.equal(whenReapplied("secretion", false), "extend");
    // The value of Clonage is the HP of the clone.
    assert.equal(whenReapplied("substitute", true), "keep");
    assert.equal(whenReapplied("vulnerable", false), "keep");
});

console.log("All status engine tests passed.");
