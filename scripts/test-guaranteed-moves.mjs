/**
 * Epopee: a wild Pokémon always knows its species' guaranteed move, when it can learn it.
 * Run: node scripts/test-guaranteed-moves.mjs
 */
import assert from "node:assert/strict";
import { learnableGuaranteedMoves, withGuaranteedMoves } from "../src/module/actor/pokemon/guaranteed-moves.js";

const m = (slug, level) => ({ uuid: `Compendium.pe.moves.Item.${slug}`, slug, level });
const species = {
    system: {
        moves: {
            level: [m("tackle", 1), m("growl", 3), m("vine-whip", 9), m("poison-powder", 13), m("razor-leaf", 19), m("wing-attack", "Evo")],
            tutor: [{ uuid: "Compendium.pe.moves.Item.seed-bomb", slug: "seed-bomb" }],
            machine: [],
            egg: []
        },
        gameplay: { guaranteedMoves: [{ uuid: "Compendium.pe.moves.Item.razor-leaf", slug: "razor-leaf" }] }
    }
};

// Too young: not learnable, nothing forced.
assert.deepEqual(learnableGuaranteedMoves(species, 10), []);
// Old enough: learnable by level.
assert.deepEqual(learnableGuaranteedMoves(species, 19).map((x) => x.slug), ["razor-leaf"]);

// Already among the four picked: unchanged.
const picked = [m("vine-whip", 9), m("poison-powder", 13), m("razor-leaf", 19), m("growl", 3)];
assert.deepEqual(withGuaranteedMoves(picked, learnableGuaranteedMoves(species, 20)).map((x) => x.slug).sort(), picked.map((x) => x.slug).sort());

// Four others: the oldest gives way.
const four = [m("tackle", 1), m("growl", 3), m("vine-whip", 9), m("poison-powder", 13)];
const out = withGuaranteedMoves(four, [m("razor-leaf", 19)]);
assert.equal(out.length, 4);
assert.ok(out.some((x) => x.slug === "razor-leaf"));
assert.ok(!out.some((x) => x.slug === "tackle"));

// Fewer than four: added.
assert.deepEqual(withGuaranteedMoves([m("tackle", 1)], [m("razor-leaf", 19)]).map((x) => x.slug), ["tackle", "razor-leaf"]);

// Not learned by level but a Maîtrise move: learnable at any level.
const tutorOnly = { system: { ...species.system, gameplay: { guaranteedMoves: [{ uuid: "Compendium.pe.moves.Item.seed-bomb", slug: "seed-bomb" }] } } };
assert.deepEqual(learnableGuaranteedMoves(tutorOnly, 5).map((x) => x.slug), ["seed-bomb"]);

// A move the species cannot learn at all is never forced.
const foreign = { system: { ...species.system, gameplay: { guaranteedMoves: [{ uuid: "Compendium.pe.moves.Item.surf", slug: "surf" }] } } };
assert.deepEqual(learnableGuaranteedMoves(foreign, 50), []);

// An evolution move counts as learnt.
const evo = { system: { ...species.system, gameplay: { guaranteedMoves: [{ uuid: "Compendium.pe.moves.Item.wing-attack", slug: "wing-attack" }] } } };
assert.deepEqual(learnableGuaranteedMoves(evo, 2).map((x) => x.slug), ["wing-attack"]);

// No species data: nothing.
assert.deepEqual(learnableGuaranteedMoves({}, 50), []);

console.log("test-guaranteed-moves: ok");
