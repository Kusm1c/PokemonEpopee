import { localize } from "../../i18n.js";
import { createItemsOn, deleteItemsOn, updateItemsOn } from "../../system/gm-relay.js";
import { DROP_CATEGORY } from "./inventory-sections.js";

/**
 * Epopee: moving items between the inventories an expedition inventory shows.
 *
 * Each character keeps their own copy of an item: two characters can both carry a
 * "Potion" and the sheet never mixes them up, because an item is always found by its
 * character *and* its id (see `ownerActor`). Moving an item merges it into a stack of
 * the same name the receiver already holds, as dropping an item on a sheet always has,
 * and otherwise gives them a copy; the source loses what was moved.
 *
 * Whoever does it does not have to own both characters: edits to one the user does not
 * own go through the GM (system/gm-relay.js).
 */

/** The section of the receiver an item lands in: the one it came from if they have it, else "Temporaire". */
function categoryFor(actor, wanted) {
    const columns = actor.getFlag("pe", "itemColumns");
    const placed = new Set([...(columns?.one ?? []), ...(columns?.two ?? []), ...(columns?.available ?? [])]);
    return wanted && placed.has(wanted) ? wanted : DROP_CATEGORY;
}

/** How many of an item there are: 1 for one without a quantity. */
function stackSize(item) {
    const quantity = Number(item.system.quantity);
    return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
}

/** Ask how many of a stack to move. Resolves to the number, or null if cancelled. */
async function askQuantity(item, max) {
    const T = key => localize(`PTU.Epopee.Inventory.Sections.${key}`);
    const value = await Dialog.prompt({
        title: localize("PTU.Epopee.Inventory.Sections.MoveTitle", { item: item.name }),
        content: `<form><div class="form-group"><label>${localize("PTU.Epopee.Inventory.Sections.MovePrompt", { max })}</label>`
            + `<input type="number" name="pe-move-quantity" min="1" max="${max}" step="1" value="${max}"></div></form>`,
        label: T("Move"),
        render: html => {
            const input = html.find('input[name="pe-move-quantity"]');
            input.trigger("select");
            input.on("keydown", event => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                html.closest(".app").find(".dialog-button").first().trigger("click");
            });
        },
        callback: html => Number(html.find('input[name="pe-move-quantity"]').val())
    }).catch(() => null);

    if (value === null || !Number.isFinite(value)) return null;
    return Math.min(max, Math.max(1, Math.floor(value)));
}

/**
 * Put `quantity` of an item in an actor's inventory: onto a stack of the same name if
 * there is one, as a new item otherwise.
 *
 * @param {Actor} actor the receiver
 * @param {object} itemData the item's source
 * @param {object} [options]
 * @param {number} [options.quantity] how many; the item's own quantity by default
 * @param {string} [options.category] the section it should land in
 * @returns {Promise<boolean>} whether it was added
 */
export async function giveItem(actor, itemData, { quantity, category } = {}) {
    const data = foundry.utils.deepClone(itemData);
    const amount = quantity ?? (Number(data.system?.quantity) > 0 ? Number(data.system.quantity) : 1);

    const existing = actor.itemTypes.item.find(owned => owned.name === data.name
        && !owned.grantedBy
        && owned.system.quantity !== undefined && owned.system.quantity !== null);
    if (existing) {
        const held = Number(existing.system.quantity) || 0;
        return updateItemsOn(actor, [{ _id: existing.id, "system.quantity": held + amount }]);
    }

    delete data._id;
    delete data.ownership;
    delete data.folder;
    data.system ??= {};
    data.system.category = categoryFor(actor, category ?? data.system.category);
    if (data.system.quantity !== undefined) data.system.quantity = amount;
    // Whatever tied it to a container or to granted items stays with the giver.
    if (data.flags?.pe) {
        delete data.flags.pe.grantedBy;
        delete data.flags.pe.itemGrants;
    }

    const created = await createItemsOn(actor, [data]);
    return created.length > 0;
}

/**
 * Move an item - or part of a stack - from the character who carries it to another.
 *
 * @param {Item} item the item, owned by an actor
 * @param {Actor} target the receiver
 * @param {object} [options]
 * @param {string} [options.category] the section it should land in, for a receiver that has it
 * @param {number} [options.quantity] how many to move; asked for when the stack has several
 * @returns {Promise<boolean>} whether it was moved
 */
export async function transferItem(item, target, { category, quantity } = {}) {
    const source = item?.actor;
    if (!source || !target || source.id === target.id) return false;

    // A container and what it holds, or an item granted by another, cannot be split up.
    if (item.flags?.pe?.grantedBy || Object.keys(item.flags?.pe?.itemGrants ?? {}).length) {
        ui.notifications.warn(localize("PTU.Epopee.Inventory.Sections.Unsupported", { item: item.name }));
        return false;
    }

    const total = stackSize(item);
    let moved = quantity ?? total;
    if (quantity === undefined && total > 1) {
        moved = await askQuantity(item, total);
        if (moved === null) return false;
    }

    // The receiver first, so a failure leaves the item where it was instead of nowhere.
    const given = await giveItem(target, item.toObject(), { quantity: moved, category });
    if (!given) return false;

    const taken = moved >= total
        ? await deleteItemsOn(source, [item.id])
        : await updateItemsOn(source, [{ _id: item.id, "system.quantity": total - moved }]);
    if (!taken) return false;

    ui.notifications.info(localize("PTU.Epopee.Inventory.Sections.Moved", {
        item: item.name, quantity: moved, from: source.name, to: target.name
    }));
    return true;
}
