/**
 * Epopee: create items on an actor the user does not own, through the active GM.
 *
 * Foundry only lets a user create embedded documents on an actor they own. A player whose
 * move hits an NPC (Calmant, Suggestion, a burn from Flamethrower) used to get a
 * permission error and the effect was lost. When the user is not an owner, the request
 * goes over the system socket to the active GM, whose client creates the items and
 * answers with what it created.
 */

import { emitSocket, onSocket } from "../travel/socket.js";
import { localize } from "../i18n.js";

const CREATE = "items.create";
const CREATED = "items.created";
const UPDATE = "actor.update";
const UPDATED = "actor.updated";
const TIMEOUT_MS = 15000;

/** requestId -> resolve */
const pending = new Map();

/**
 * Create items on an actor, directly when the user owns it, through the GM otherwise.
 *
 * @param {object} actor
 * @param {object[]} data item sources
 * @returns {Promise<object[]>} the created items (or, when the GM made them and this
 *          client cannot see them yet, `{id, name, uuid, link, actor}` stand-ins)
 */
async function createItemsOn(actor, data) {
    if (!actor || !Array.isArray(data) || data.length === 0) return [];
    if (actor.isOwner) return actor.createEmbeddedDocuments("Item", data);

    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications.warn(localize("PTU.Epopee.Notify.RelayNoGm", { actor: actor.name }));
        return [];
    }

    const requestId = foundry.utils.randomID();
    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            pending.delete(requestId);
            ui.notifications.warn(localize("PTU.Epopee.Notify.RelayTimeout", { actor: actor.name }));
            resolve([]);
        }, TIMEOUT_MS);

        pending.set(requestId, (created) => {
            clearTimeout(timer);
            resolve(created.map((entry) => actor.items.get(entry.id) ?? {
                ...entry,
                actor,
                link: `@UUID[${entry.uuid}]{${entry.name}}`
            }));
        });

        emitSocket(CREATE, { requestId, userId: game.user.id, gmId: gm.id, actorUuid: actor.uuid, data });
    });
}

onSocket(CREATE, async ({ requestId, userId, gmId, actorUuid, data }) => {
    if (game.user.id !== gmId) return;
    const actor = await fromUuid(actorUuid);
    const created = actor && Array.isArray(data) ? await actor.createEmbeddedDocuments("Item", data) : [];
    emitSocket(CREATED, {
        requestId,
        userId,
        created: created.map((item) => ({ id: item.id, name: item.name, uuid: item.uuid }))
    });
});

onSocket(CREATED, ({ requestId, userId, created }) => {
    if (game.user.id !== userId) return;
    const resolve = pending.get(requestId);
    pending.delete(requestId);
    resolve?.(created ?? []);
});

/**
 * Update an actor, directly when the user owns it, through the GM otherwise.
 *
 * Used by "Partager les Rations": the player sharing their food applies the shared
 * Fatigue to companions they do not own.
 *
 * @param {object} actor
 * @param {object} data the update
 * @returns {Promise<boolean>} whether the update was made
 */
async function updateActorOn(actor, data) {
    if (!actor || !data) return false;
    if (actor.isOwner) {
        await actor.update(data);
        return true;
    }

    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications.warn(localize("PTU.Epopee.Notify.RelayNoGm", { actor: actor.name }));
        return false;
    }

    const requestId = foundry.utils.randomID();
    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            pending.delete(requestId);
            ui.notifications.warn(localize("PTU.Epopee.Notify.RelayTimeout", { actor: actor.name }));
            resolve(false);
        }, TIMEOUT_MS);

        pending.set(requestId, (ok) => {
            clearTimeout(timer);
            resolve(ok === true);
        });

        emitSocket(UPDATE, { requestId, userId: game.user.id, gmId: gm.id, actorUuid: actor.uuid, data });
    });
}

onSocket(UPDATE, async ({ requestId, userId, gmId, actorUuid, data }) => {
    if (game.user.id !== gmId) return;
    const actor = await fromUuid(actorUuid);
    let ok = false;
    if (actor && data) {
        await actor.update(data);
        ok = true;
    }
    emitSocket(UPDATED, { requestId, userId, created: ok });
});

onSocket(UPDATED, ({ requestId, userId, created }) => {
    if (game.user.id !== userId) return;
    const resolve = pending.get(requestId);
    pending.delete(requestId);
    resolve?.(created === true);
});

/**
 * Update or delete items of an actor, directly when the user owns it, through the GM
 * otherwise.
 *
 * Used by the expedition inventory, which shows - and moves items between - the
 * inventories of several characters, most of which the user does not own.
 */
const ITEMS_EDIT = "items.edit";
const ITEMS_EDITED = "items.edited";

function relayItemEdit(actor, operation, payload) {
    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications.warn(localize("PTU.Epopee.Notify.RelayNoGm", { actor: actor.name }));
        return Promise.resolve(false);
    }

    const requestId = foundry.utils.randomID();
    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            pending.delete(requestId);
            ui.notifications.warn(localize("PTU.Epopee.Notify.RelayTimeout", { actor: actor.name }));
            resolve(false);
        }, TIMEOUT_MS);

        pending.set(requestId, (ok) => {
            clearTimeout(timer);
            resolve(ok === true);
        });

        emitSocket(ITEMS_EDIT, { requestId, userId: game.user.id, gmId: gm.id, actorUuid: actor.uuid, operation, payload });
    });
}

/**
 * @param {object} actor
 * @param {object[]} updates embedded item updates, each with its `_id`
 * @returns {Promise<boolean>} whether the update was made
 */
async function updateItemsOn(actor, updates) {
    if (!actor || !Array.isArray(updates) || updates.length === 0) return false;
    if (actor.isOwner) {
        await actor.updateEmbeddedDocuments("Item", updates);
        return true;
    }
    return relayItemEdit(actor, "update", updates);
}

/**
 * @param {object} actor
 * @param {string[]} ids ids of the actor's items
 * @returns {Promise<boolean>} whether the items were deleted
 */
async function deleteItemsOn(actor, ids) {
    if (!actor || !Array.isArray(ids) || ids.length === 0) return false;
    if (actor.isOwner) {
        await actor.deleteEmbeddedDocuments("Item", ids);
        return true;
    }
    return relayItemEdit(actor, "delete", ids);
}

onSocket(ITEMS_EDIT, async ({ requestId, userId, gmId, actorUuid, operation, payload }) => {
    if (game.user.id !== gmId) return;
    const actor = await fromUuid(actorUuid);
    // Only on a character the requester owns, or whose owner shares the inventory.
    const requester = game.users.get(userId);
    const allowed = !!actor && !!requester
        && (actor.testUserPermission(requester, "OWNER") || actor.getFlag("pe", "shareInventory") === true
            // A move that cures, or clears MdS, takes conditions and Effects off anyone (moves/outcomes.js).
            || (operation === "delete" && (payload ?? []).every(id => ["condition", "effect"].includes(actor.items.get(id)?.type))));
    let ok = false;
    if (allowed && Array.isArray(payload)) {
        if (operation === "update") {
            await actor.updateEmbeddedDocuments("Item", payload);
            ok = true;
        } else if (operation === "delete") {
            await actor.deleteEmbeddedDocuments("Item", payload);
            ok = true;
        }
    }
    emitSocket(ITEMS_EDITED, { requestId, userId, ok });
});

onSocket(ITEMS_EDITED, ({ requestId, userId, ok }) => {
    if (game.user.id !== userId) return;
    const resolve = pending.get(requestId);
    pending.delete(requestId);
    resolve?.(ok === true);
});

export { createItemsOn, updateActorOn, updateItemsOn, deleteItemsOn };
