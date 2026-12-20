/**
 * Epopee: one Pokédex for the whole table.
 *
 * PTR kept a "seen" and an "owned" list on every Trainer (`system.dex`), so each player had
 * their own Pokédex and the GM had to sync them by macro. The lists now live in a single
 * world setting that every client reads; a player's change goes through the active GM,
 * who alone may write world settings, and reaches every open Pokédex through the setting's
 * onChange.
 *
 * A species is identified by its `dexSlug` (sluggified name), as before, so the old
 * per-Trainer lists merge straight in (`migrateTrainerDexes`, run once by the GM).
 */
import { emitSocket, onSocket } from "../../travel/socket.js";
import { localize } from "../../i18n.js";

const SETTING = "pokedex";
const MIGRATED = "pokedexMigrated";
const SET = "dex.set";

/** Unknown, seen (scanned), owned (captured): the order a right click cycles through. */
export const DEX_STATES = Object.freeze({ UNKNOWN: 0, SEEN: 1, OWNED: 2 });

export function registerDexSettings() {
    game.settings.register("pe", SETTING, {
        name: "Pokédex partagé",
        scope: "world",
        config: false,
        type: Object,
        default: { seen: [], owned: [] },
        onChange: () => Hooks.callAll("pe.dexChanged", sharedDex())
    });
    game.settings.register("pe", MIGRATED, {
        name: "Pokédex des Dresseurs fusionnés",
        scope: "world",
        config: false,
        type: Boolean,
        default: false
    });
}

/** @returns {{seen: Set<string>, owned: Set<string>}} */
export function sharedDex() {
    let value;
    try {
        value = game.settings.get("pe", SETTING) ?? {};
    } catch (_error) {
        value = {};
    }
    return { seen: new Set(value.seen ?? []), owned: new Set(value.owned ?? []) };
}

/** @param {string} slug a species' dexSlug */
export function dexState(slug, dex = sharedDex()) {
    if (dex.owned.has(slug)) return DEX_STATES.OWNED;
    if (dex.seen.has(slug)) return DEX_STATES.SEEN;
    return DEX_STATES.UNKNOWN;
}

/** The state after a right click: unknown -> seen -> owned -> unknown. */
export function nextDexState(state) {
    return (Number(state) + 1) % 3;
}

/** The lists with one species moved to a state. Pure, for the GM's write and the tests. */
export function withState(value, slug, state) {
    const seen = new Set(value?.seen ?? []);
    const owned = new Set(value?.owned ?? []);
    seen.delete(slug);
    owned.delete(slug);
    if (state === DEX_STATES.SEEN) seen.add(slug);
    if (state === DEX_STATES.OWNED) owned.add(slug);
    return { seen: [...seen].sort(), owned: [...owned].sort() };
}

// The GM applies the changes one after another: two clicks arriving together must not
// each write a list that lacks the other.
let queue = Promise.resolve();
function enqueue(task) {
    queue = queue.then(task, task);
    return queue;
}

async function write(changes) {
    return enqueue(async () => {
        let value = game.settings.get("pe", SETTING) ?? {};
        for (const { slug, state } of changes) value = withState(value, slug, state);
        await game.settings.set("pe", SETTING, value);
    });
}

/**
 * Move species to a state, directly for a GM, through the active GM for a player.
 * @param {{slug: string, state: number}[]|{slug: string, state: number}} changes
 * @returns {Promise<boolean>} false when no GM can make the change
 */
export async function setDexStates(changes) {
    const list = (Array.isArray(changes) ? changes : [changes])
        .filter((c) => typeof c?.slug === "string" && c.slug && [0, 1, 2].includes(c.state));
    if (!list.length) return true;
    if (game.user.isGM) {
        await write(list);
        return true;
    }
    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications.warn(localize("PTU.Epopee.Apps.Dex.NoGm"));
        return false;
    }
    emitSocket(SET, { gmId: gm.id, userId: game.user.id, changes: list });
    return true;
}

onSocket(SET, async ({ gmId, changes }) => {
    if (game.user.id !== gmId || !game.user.isGM) return;
    const list = (changes ?? []).filter((c) => typeof c?.slug === "string" && [0, 1, 2].includes(c.state));
    if (list.length) await write(list);
});

/** Mark a species seen unless it already is (a scan, the Pokédex macro). Never lowers a state. */
export async function markSeen(slug) {
    if (dexState(slug) !== DEX_STATES.UNKNOWN) return true;
    return setDexStates({ slug, state: DEX_STATES.SEEN });
}

/**
 * Fold the old per-Trainer lists into the shared Pokédex: anything a Trainer owned is
 * owned, anything one had seen is seen. Run once by the GM; the Trainers' own lists are
 * left as they are, unused.
 * @param {{force?: boolean}} [options] force: run again (the "Dex Sync" macro)
 * @returns {Promise<number>} how many species the shared Pokédex gained
 */
export async function migrateTrainerDexes({ force = false } = {}) {
    if (!game.user.isGM) return 0;
    if (!force && game.settings.get("pe", MIGRATED)) return 0;
    const value = game.settings.get("pe", SETTING) ?? {};
    const seen = new Set(value.seen ?? []);
    const owned = new Set(value.owned ?? []);
    const before = seen.size + owned.size;
    for (const actor of game.actors.filter((a) => a.type === "character")) {
        for (const slug of actor.system?.dex?.owned ?? []) owned.add(slug);
        for (const slug of actor.system?.dex?.seen ?? []) seen.add(slug);
    }
    for (const slug of owned) seen.delete(slug);
    await game.settings.set("pe", SETTING, { seen: [...seen].sort(), owned: [...owned].sort() });
    await game.settings.set("pe", MIGRATED, true);
    return seen.size + owned.size - before;
}
