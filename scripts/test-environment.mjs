// Weather, fields and zones: what they forbid (src/module/environment/rules.js) and how long
// they last (src/module/environment/global-effects.js). Run: node scripts/test-environment.mjs
import assert from "node:assert/strict";

globalThis.foundry ??= { utils: {} };
const { isGrounded, refusesStatus, blockedMove } = await import("../src/module/environment/rules.js");
const { defaultDuration, defaultMode } = await import("../src/module/environment/global-effects.js");

let failures = 0;
function test(name, fn) {
    try { fn(); console.log(`OK  ${name}`); }
    catch (e) { failures++; console.error(`FAIL ${name}\n     ${e.message}`); }
}

const actor = ({ types = ["Normal"], options = [], levitate = 0, items = [], alliance = "party" } = {}) => ({
    types,
    alliance,
    system: { capabilities: { levitate } },
    rollOptions: { all: Object.fromEntries(options.map((o) => [o, true])) },
    items
});

test("on the ground: not Flying, no Levitate, not in the sky", () => {
    assert.equal(isGrounded(actor()), true);
    assert.equal(isGrounded(actor({ types: ["Normal", "Flying"] })), false);
    assert.equal(isGrounded(actor({ levitate: 4 })), false);
    assert.equal(isGrounded(actor({ options: ["ability:levitate"] })), false);
    assert.equal(isGrounded(actor({ options: ["self:location:sky"] })), false);
});

test("Gravité grounds everyone", () => {
    assert.equal(isGrounded(actor({ types: ["Flying"], levitate: 4, options: ["environment:gravity"] })), true);
});

test("Champ Brumeux refuses every status on the ground only", () => {
    const misty = ["environment:field:misty"];
    assert.equal(refusesStatus(actor({ options: misty }), "burned"), true);
    assert.equal(refusesStatus(actor({ options: misty }), "sleep"), true);
    assert.equal(refusesStatus(actor({ options: misty, types: ["Flying"] }), "burned"), false);
    // Not a status: Effects and other conditions are not refused.
    assert.equal(refusesStatus(actor({ options: misty }), "substitute"), false);
});

test("Champ Électrifié refuses Sommeil only", () => {
    const electric = ["environment:field:electric"];
    assert.equal(refusesStatus(actor({ options: electric }), "sleep"), true);
    assert.equal(refusesStatus(actor({ options: electric }), "paralysis"), false);
    assert.equal(refusesStatus(actor({ options: electric, levitate: 3 }), "sleep"), false);
});

test("immunity options refuse statuses anywhere", () => {
    assert.equal(refusesStatus(actor({ options: ["immunity:status:poisoned"], types: ["Flying"] }), "poisoned"), true);
    assert.equal(refusesStatus(actor({ options: ["immunity:status:poisoned"] }), "burned"), false);
    assert.equal(refusesStatus(actor({ options: ["immunity:status"] }), "fear"), true);
});

test("Champ Psychique blocks Interrupt and Reaction moves on the ground", () => {
    const psychic = actor({ options: ["environment:field:psychic"] });
    const move = (keywords, user = psychic) => ({ type: "move", actor: user, system: { keywords } });
    assert.equal(blockedMove(move(["Interrupt"])), "psychic-terrain");
    assert.equal(blockedMove(move(["Reaction"])), "psychic-terrain");
    assert.equal(blockedMove(move(["Blast"])), null);
    assert.equal(blockedMove(move(["Interrupt"], actor({ options: ["environment:field:psychic"], types: ["Flying"] }))), null);
    assert.equal(blockedMove(move(["Interrupt"], actor())), null);
    assert.equal(blockedMove({ type: "ability", actor: psychic, system: { keywords: ["Interrupt"] } }), null);
});

const sunny = { kind: "weather", key: "sunny", duration: 5, extendedDuration: 8, extenders: ["roche-chaude"] };
const rock = (slug, quantity = 1) => ({ type: "item", slug, system: { quantity } });

test("duration: until removed when the GM drops it, 5 from a move or ability", () => {
    assert.equal(defaultDuration(sunny, null), null);
    assert.equal(defaultDuration(sunny, actor()), 5);
});

test("duration: 8 when the one who starts it holds the matching Roche", () => {
    assert.equal(defaultDuration(sunny, actor({ items: [rock("roche-chaude")] })), 8);
    assert.equal(defaultDuration(sunny, actor({ items: [rock("roche-humide")] })), 5);
    assert.equal(defaultDuration(sunny, actor({ items: [rock("roche-chaude", 0)] })), 5);
    // Not an item (a feat of the same slug): no extension.
    assert.equal(defaultDuration(sunny, actor({ items: [{ type: "feat", slug: "roche-chaude", system: {} }] })), 5);
});

test("Vent Arrière helps the side of the one who starts it", () => {
    const tailwind = { kind: "zone", key: "tailwind", side: "caster" };
    assert.equal(defaultMode(tailwind, actor({ alliance: "party" })), "players");
    assert.equal(defaultMode(tailwind, actor({ alliance: "opposition" })), "opposition");
    assert.equal(defaultMode(sunny, actor({ alliance: "opposition" })), "all");
});

if (failures) {
    console.error(`\n${failures} test(s) failed`);
    process.exit(1);
}
console.log("\nAll environment tests passed");
