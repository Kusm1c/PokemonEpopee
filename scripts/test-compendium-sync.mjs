/**
 * Checks what a copy of a compendium item takes from its source and what it keeps.
 *
 *     node scripts/test-compendium-sync.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { sourceUuidOf, mergeFromCompendium, changedFields, fingerprint, changeGroups, selectedData } from "../src/module/system/compendium-sync.js";

const sluggify = (text) => text.toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, "-").replace(/^-|-$/g, "");
const merge = (current, latest) => mergeFromCompendium(current, latest, { sluggify });

const item = (name, system, extra = {}) => ({ name, type: "item", img: "systems/pe/images/a.webp", flags: {}, system, ...extra });

test("the source is the sourceId, else the compendium source; old ids are translated", () => {
    assert.equal(sourceUuidOf({ flags: { core: { sourceId: "Compendium.ptu.items.Item.abc" } } }), "Compendium.pe.items.Item.abc");
    assert.equal(sourceUuidOf({ _stats: { compendiumSource: "Compendium.pe.items.Item.abc" } }), "Compendium.pe.items.Item.abc");
    assert.equal(sourceUuidOf({ flags: { core: { sourceId: "Item.abc" } } }), null);
    assert.equal(sourceUuidOf({}), null);
});

test("name and text follow the compendium; quantity, category and held slot stay", () => {
    const current = item("Great Ball", { effect: "old", quantity: 4, category: "Sac", heldSlot: "main", modifier: 0 });
    const latest = item("Super Ball", { effect: "new", quantity: 1, category: "", heldSlot: "", modifier: 0 });
    const merged = merge(current, latest);
    assert.equal(merged.name, "Super Ball");
    assert.deepEqual(merged.system, { effect: "new", quantity: 4, category: "Sac", heldSlot: "main", modifier: 0, rules: [] });
    assert.deepEqual(changedFields(current, merged).sort(), ["effect", "name"]);
});

test("an up-to-date copy has nothing to change", () => {
    const current = item("Basic Ball", { effect: "x", quantity: 2, cost: "250", slug: null, rules: [] });
    const latest = item("Basic Ball", { effect: "x", quantity: 1, cost: "250", slug: "", rules: [] });
    assert.deepEqual(changedFields(current, merge(current, latest)), []);
});

test("choices, grant suffixes and granted flags are kept", () => {
    const current = {
        name: "Affinité (Feu) [Pyromane]", type: "feat", img: "systems/pe/a.webp",
        flags: { pe: { grantedBy: { id: "x" }, rulesSelections: { element: "fire" } } },
        system: { slug: "affinité", rules: [{ key: "ChoiceSet", flag: "element", selection: "fire" }, { key: "GrantItem", flag: "move", uuid: "old" }] }
    };
    const latest = {
        name: "Affinité", type: "feat", img: "systems/pe/a.webp", flags: {},
        system: { slug: null, rules: [{ key: "ChoiceSet" }, { key: "GrantItem", uuid: "new" }, { key: "Note", removeUponCreate: true }] }
    };
    const merged = merge(current, latest);
    assert.equal(merged.name, "Affinité (Feu) [Pyromane]");
    assert.equal(merged.system.slug, "affinité");
    assert.deepEqual(merged.system.rules, [{ key: "ChoiceSet", selection: "fire", flag: "element" }, { key: "GrantItem", uuid: "new", flag: "move" }]);
});

test("a bracket that belongs to the compendium name is not doubled; custom images stay", () => {
    const current = item("Friend Ball [F&S Playtest]", {}, { flags: { pe: { grantedBy: {} } }, img: "worlds/teleta/ball.png" });
    const latest = item("Friend Ball [F&S Playtest]", {});
    const merged = merge(current, latest);
    assert.equal(merged.name, "Friend Ball [F&S Playtest]");
    assert.equal(merged.img, "worlds/teleta/ball.png");
});

/** What the preview offers, and what applying its ticks writes. */
function preview(current, latest) {
    const merged = merge(current, latest);
    const groups = changeGroups(current, latest, merged, changedFields(current, merged));
    const apply = (ticked = Object.keys(groups).filter(g => groups[g].selected)) =>
        selectedData(current, latest, merged, new Set(ticked), { sluggify });
    return { groups, apply };
}

const old = item("Great Ball", { effect: "<p>old</p>", modifier: 0, quantity: 3, slug: null });
const latest = item("Super Ball", { effect: "<p>new</p>", modifier: -15, quantity: 1, slug: null });
const synced = { flags: { pe: { synced: fingerprint(old) } } };

test("untouched texts follow the compendium", () => {
    const { groups, apply } = preview({ ...old, ...synced }, latest);
    assert.deepEqual(Object.values(groups).map(g => [g.state, g.selected]), [["clean", true], ["clean", true], ["clean", true]]);
    assert.equal(apply().name, "Super Ball");
    assert.equal(apply().system.effect, "<p>new</p>");
});

test("rewritten name and description are unticked and kept; values still update", () => {
    const current = { ...old, ...synced, name: "Porte-bonheur", system: { ...old.system, effect: "<p>Offerte par Mamie.</p>" } };
    const { groups, apply } = preview(current, latest);
    assert.deepEqual([groups.name.state, groups.name.selected, groups.description.state, groups.description.selected],
        ["custom", false, "custom", false]);
    const data = apply();
    assert.equal(data.name, "Porte-bonheur");
    assert.equal(data.system.effect, "<p>Offerte par Mamie.</p>");
    assert.equal(data.system.modifier, -15);
    assert.equal(data.system.quantity, 3);
    assert.equal(data.system.slug, "super-ball");
});

test("without a record the texts are unticked, an empty one is not at risk", () => {
    const { groups } = preview(old, latest);
    assert.deepEqual([groups.name.state, groups.description.state, groups.data.selected], ["unknown", "unknown", true]);
    const empty = preview({ ...old, system: { ...old.system, effect: "" } }, latest);
    assert.equal(empty.groups.description.selected, true);
});

test("a text added where the compendium has none counts as rewritten", () => {
    const current = { ...old, ...synced, system: { ...old.system, snippet: "note du joueur" } };
    const { groups, apply } = preview(current, latest);
    assert.equal(groups.description.state, "custom");
    assert.equal(apply().system.snippet, "note du joueur");
});

test("a choice suffix is not a rewritten name", () => {
    const base = { name: "Affinité", type: "feat", img: "systems/pe/a.webp", flags: {}, system: { slug: null, rules: [] } };
    const current = { ...base, name: "Affinité (Feu)", flags: { pe: { rulesSelections: { x: "fire" }, synced: fingerprint(base) } } };
    const { groups } = preview(current, { ...base, name: "Affinité élémentaire" });
    assert.deepEqual([groups.name.state, groups.name.selected], ["clean", true]);
});

test("only what is ticked is written; nothing ticked writes nothing", () => {
    const { apply } = preview({ ...old, ...synced }, latest);
    assert.equal(apply([]), null);
    const data = apply(["description"]);
    assert.deepEqual([data.name, data.system.effect, data.system.modifier], ["Great Ball", "<p>new</p>", 0]);
});
