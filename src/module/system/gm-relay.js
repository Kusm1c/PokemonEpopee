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

export { createItemsOn, updateActorOn };
