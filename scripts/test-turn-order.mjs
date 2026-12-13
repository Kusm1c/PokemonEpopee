/** Turn order markers (src/module/combat/turn-order.js). node scripts/test-turn-order.mjs */
import assert from "node:assert/strict";
import { activeMarker, addMarker, createComparator, effectiveValue, isReversed, nextIndex } from "../src/module/combat/turn-order.js";

let count = 0;
const test = (name, fn) => {
    try { fn(); count++; }
    catch (error) { console.error(`FAIL ${name}\n`, error); process.exitCode = 1; }
};

const make = (id, initiative, extra = {}) => ({ id, initiative, markers: [], ...extra });
const order = (entries, round = 1, reversed = false) =>
    [...entries].sort(createComparator({ entries, round, reversed })).map((e) => e.id).join("");
const mark = (entry, marker, round = 1) => { entry.markers = addMarker(entry.markers, marker, round); };
const value = (v, extra = {}) => ({ mode: "value", value: v, from: 1, until: null, stamp: 1, ...extra });

test("values, highest first, unknown last", () => {
    assert.equal(order([make("a", 10), make("b", 30), make("c", null), make("d", 20)]), "bdac");
});
test("value 0 for the round, then back", () => {
    const [a, b] = [make("a", 30), make("b", 20)];
    mark(a, value(0, { until: 1 }));
    assert.equal(order([a, b], 1), "ba");
    assert.equal(order([a, b], 2), "ab");
});
test("a short marker over a permanent one gives it back", () => {
    const a = make("a", 30);
    mark(a, value(5, { stamp: 1 }));
    mark(a, value(0, { until: 2, stamp: 2 }), 2);
    assert.equal(effectiveValue(a, 2), 0);
    assert.equal(effectiveValue(a, 3), 5);
});
test("a permanent marker drops what it hides", () => {
    const a = make("a", 30);
    mark(a, value(0, { until: 1, stamp: 1 }));
    mark(a, value(7, { stamp: 2 }));
    assert.equal(a.markers.length, 1);
});
test("delayed turn: nothing this round, 0 the next, nothing after", () => {
    const a = make("a", 30);
    mark(a, value(0, { from: 2, until: 2 }));
    assert.deepEqual([1, 2, 3].map((r) => effectiveValue(a, r)), [30, 0, 30]);
});
test("after: right behind the anchor, whatever the values", () => {
    const [a, b, c, d] = [make("a", 40), make("b", 30), make("c", 20), make("d", 10)];
    mark(d, { mode: "after", anchorId: "a", from: 1, until: 1, stamp: 1 });
    assert.equal(order([a, b, c, d], 1), "adbc");
    assert.equal(order([a, b, c, d], 2), "abcd");
});
test("after: two on one anchor in declaration order, and a chain", () => {
    const [a, b, c, d] = [make("a", 40), make("b", 30), make("c", 20), make("d", 10)];
    mark(c, { mode: "after", anchorId: "a", from: 1, until: 1, stamp: 2 });
    mark(d, { mode: "after", anchorId: "a", from: 1, until: 1, stamp: 1 });
    assert.equal(order([a, b, c, d]), "adcb");
    mark(b, { mode: "after", anchorId: "d", from: 1, until: 1, stamp: 3 });
    assert.equal(order([a, b, c, d]), "adbc");
});
test("after: a loop is ignored", () => {
    const [a, b, c] = [make("a", 40), make("b", 30), make("c", 20)];
    mark(a, { mode: "after", anchorId: "b", from: 1, until: 1, stamp: 1 });
    mark(b, { mode: "after", anchorId: "a", from: 1, until: 1, stamp: 2 });
    mark(c, { mode: "after", anchorId: "b", from: 1, until: 1, stamp: 3 });
    assert.equal(order([a, b, c]), "abc");
});
test("after: a missing anchor is ignored", () => {
    const [a, b] = [make("a", 40), make("b", 30)];
    mark(b, { mode: "after", anchorId: "zz", from: 1, until: 1, stamp: 1 });
    assert.equal(order([a, b]), "ab");
});
test("first, last, and Stall behind everyone", () => {
    const [a, b, c, d] = [make("a", 40, { alwaysLast: true }), make("b", 30), make("c", 20), make("d", 10)];
    mark(d, { mode: "first", from: 1, until: 1, stamp: 1 });
    mark(b, { mode: "last", from: 1, until: 1, stamp: 2 });
    assert.equal(order([a, b, c, d]), "dcba");
    mark(a, { mode: "after", anchorId: "d", from: 1, until: 1, stamp: 3 });
    assert.equal(order([a, b, c, d]), "dcba");
});
test("Trick Room reverses values, not positions", () => {
    const [a, b, c, d] = [make("a", 1040), make("b", 30), make("c", 20), make("d", null)];
    assert.equal(order([a, b, c, d], 1, true), "cbad");
    mark(a, { mode: "first", from: 1, until: 1, stamp: 1 });
    mark(c, { mode: "last", from: 1, until: 1, stamp: 2 });
    assert.equal(order([a, b, c, d], 1, true), "abdc");
});
test("Trick Room: rounds", () => {
    const room = { from: 2, until: 6 };
    assert.deepEqual([1, 2, 6, 7].map((r) => isReversed(room, r)), [false, true, true, false]);
});
test("next: whoever is due after the current one, else the first who has not played", () => {
    const entries = [make("a", 40), make("b", 30), make("c", 20), make("d", 10)];
    mark(entries[3], { mode: "after", anchorId: "c", from: 1, until: 1, stamp: 1 });
    const acted = new Set();
    const next = (currentId) => entries[nextIndex(entries, { currentId, round: 1, hasActed: (e) => acted.has(e.id) })]?.id;
    assert.equal(next("c"), "d");
    assert.equal(next("a"), "b");
    acted.add("c");
    assert.equal(next("a"), "d");
    ["a", "b", "d"].forEach((id) => acted.add(id));
    assert.equal(next(null), undefined);
});
test("latest marker wins", () => {
    const markers = [value(1, { stamp: 5 }), { mode: "last", from: 1, until: 1, stamp: 9 }];
    assert.equal(activeMarker(markers, 1).mode, "last");
    assert.equal(activeMarker(markers, 2).mode, "value");
});
test("the comparator is a consistent order", () => {
    let seed = 7;
    const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
    for (let run = 0; run < 3000; run++) {
        const entries = Array.from({ length: 6 }, (_, i) =>
            make(String.fromCharCode(97 + i), rnd(5) ? rnd(4) * 10 : null, { alwaysLast: rnd(8) === 0 }));
        entries.forEach((e, i) => {
            const kind = rnd(5);
            if (kind === 1) mark(e, { mode: "after", anchorId: String.fromCharCode(97 + rnd(6)), from: 1, until: 1, stamp: i + 1 });
            if (kind === 2) mark(e, { mode: rnd(2) ? "first" : "last", from: 1, until: 1, stamp: i + 1 });
            if (kind === 3) mark(e, value(rnd(4) * 10, { stamp: i + 1 }));
        });
        const cmp = createComparator({ entries, round: 1, reversed: !!rnd(2) });
        for (const a of entries) for (const b of entries) {
            assert.equal(Math.sign(cmp(a, b)) + Math.sign(cmp(b, a)), 0, "antisymmetry");
            for (const c of entries) if (cmp(a, b) < 0 && cmp(b, c) < 0) assert.ok(cmp(a, c) < 0, `transitivity run ${run}`);
        }
    }
});

globalThis.foundry ??= { utils: {} };
foundry.utils.deepClone ??= structuredClone;
const { Migration125TurnOrder } = await import("../src/module/migration/migrations/125-turn-order.js");
const { TURN_ORDER_125 } = await import("../src/module/migration/data/turn-order-125.js");
const copyOf = (id, system = {}) => ({ _id: "x", flags: { core: { sourceId: `Compendium.pe.moves.Item.${id}` } }, system: { schema: { version: 0.124 }, ...system } });

for (const [id, entry] of Object.entries(TURN_ORDER_125)) {
    const item = copyOf(id, {
        effect: entry.effect?.from ?? "réécrit à la main",
        rules: structuredClone(entry.rules?.from ?? []),
    });
    await new Migration125TurnOrder().updateItem(item);
    test(`125: ${id}`, () => {
        assert.equal(item.flags.pe?.turnAction, entry.turnAction);
        if (entry.effect) assert.equal(item.system.effect, entry.effect.to);
        if (entry.rules) assert.deepEqual(item.system.rules, entry.rules.to);
        if (entry.referenceEffect) assert.equal(item.system.referenceEffect, entry.referenceEffect);
    });
}
{
    const id = Object.keys(TURN_ORDER_125).find((key) => TURN_ORDER_125[key].turnAction && TURN_ORDER_125[key].effect);
    const edited = copyOf(id, { effect: "mon texte", rules: [] });
    await new Migration125TurnOrder().updateItem(edited);
    test("125: an edited text is left alone", () => assert.equal(edited.system.effect, "mon texte"));
}

console.log(`test-turn-order: ${count} tests passed`);
