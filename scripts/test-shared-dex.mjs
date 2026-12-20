/**
 * Epopee: the shared Pokédex's states and the right-click cycle.
 * Run: node scripts/test-shared-dex.mjs
 */
import assert from "node:assert/strict";
import { DEX_STATES, dexState, nextDexState, withState } from "../src/module/apps/dex/shared-dex.js";

const { UNKNOWN, SEEN, OWNED } = DEX_STATES;
assert.equal(nextDexState(UNKNOWN), SEEN);
assert.equal(nextDexState(SEEN), OWNED);
assert.equal(nextDexState(OWNED), UNKNOWN);

let dex = { seen: [], owned: [] };
dex = withState(dex, "bulbizarre", SEEN);
assert.deepEqual(dex, { seen: ["bulbizarre"], owned: [] });
dex = withState(dex, "bulbizarre", OWNED);
assert.deepEqual(dex, { seen: [], owned: ["bulbizarre"] }, "captured is no longer only seen");
dex = withState(dex, "pikachu", SEEN);
dex = withState(dex, "bulbizarre", UNKNOWN);
assert.deepEqual(dex, { seen: ["pikachu"], owned: [] });
assert.deepEqual(withState(undefined, "x", OWNED), { seen: [], owned: ["x"] });

const sets = { seen: new Set(["a"]), owned: new Set(["b"]) };
assert.equal(dexState("a", sets), SEEN);
assert.equal(dexState("b", sets), OWNED);
assert.equal(dexState("c", sets), UNKNOWN);

console.log("test-shared-dex: ok");
