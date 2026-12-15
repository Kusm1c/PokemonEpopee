/**
 * Checks what a copy of a compendium item takes from its source and what it keeps.
 *
 *     node scripts/test-compendium-sync.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { sourceUuidOf, mergeFromCompendium, changedFields } from "../src/module/system/compendium-sync.js";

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
