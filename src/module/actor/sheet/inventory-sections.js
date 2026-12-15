import { localize } from "../../i18n.js";

/**
 * Epopee: inventory sections a player can create, rename and delete.
 *
 * An inventory section is an item "category". A category is stored on each item by a
 * stable key (`item.system.category`) and placed in a column by the actor's
 * `flags.pe.itemColumns`. Renaming a section only changes the name that is *shown*: it is
 * kept in `flags.pe.itemCategoryLabels` (`{ [key]: "shown name" }`), so the items stay
 * attached to the section and the built-in sections keep their key (the sheet and the
 * drop rules know "Temporaire" and "Money" by it).
 *
 * That makes an expedition inventory possible: the GM sets a few empty sections and each
 * player renames one to their own name.
 *
 * A section can also *reference* another character's inventory
 * (`flags.pe.itemCategoryLinks`, `{ [key]: { actorId, showAll } }`): the section then shows
 * that character's own items - by default only those that take inventory slots - and what
 * is done with them (roll, edit, move) is done on the character they belong to.
 */

/** Inventory category a dropped item lands in when it is not dropped on one. */
export const DROP_CATEGORY = "Temporaire";

/** Actor flag holding the shown names, by section key. */
export const LABELS_FLAG = "itemCategoryLabels";

/** Actor flag holding the referenced inventories, by section key. */
export const LINKS_FLAG = "itemCategoryLinks";

/** Actor flag: the character's owner lets expedition inventories show their inventory. */
export const SHARE_FLAG = "shareInventory";

/** Longest shown name; a section title has to fit a sheet column. */
export const MAX_LABEL_LENGTH = 40;

const BUILT_IN_PREFIX = "PTU.Epopee.Inventory.Category.";

/** The name the system gives a section when the actor has not renamed it. */
export function defaultCategoryLabel(category) {
    const key = `${BUILT_IN_PREFIX}${category}`;
    return game.i18n.has(key) ? localize(key) : category;
}

/** Whether the system ships the section (so it cannot be deleted, only moved to "Disponibles"). */
export function isBuiltInCategory(category) {
    return game.i18n.has(`${BUILT_IN_PREFIX}${category}`);
}

/** The actor's renamed sections, `{ key: name }`. Never null. */
export function getCategoryLabels(actor) {
    const stored = actor?.getFlag?.("pe", LABELS_FLAG);
    return stored && typeof stored === "object" ? stored : {};
}

/** The name to show for a section: the actor's own name for it, else the default. */
export function categoryLabel(category, labels) {
    const custom = labels && typeof labels === "object" ? labels[category] : undefined;
    if (typeof custom === "string" && custom.trim()) return custom;
    return defaultCategoryLabel(category);
}

/**
 * A name as the user typed it, cleaned for use: no stray spaces, markup or line breaks,
 * and a bounded length.
 */
function cleanName(raw) {
    return String(raw ?? "")
        .replace(/[<>]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, MAX_LABEL_LENGTH);
}

/** Every section the actor knows: placed in a column, or carried by an item. */
function knownCategories(actor) {
    const columns = actor.getFlag("pe", "itemColumns") ?? {};
    const known = new Set([...(columns.one ?? []), ...(columns.two ?? []), ...(columns.available ?? [])]);
    for (const item of actor.itemTypes.item ?? []) known.add(item.system.category || "Misc");
    return known;
}

/**
 * Add an empty section. It goes in the shorter of the two columns, so it shows at once.
 *
 * @param {Actor} actor
 * @param {string} name what the user typed; also the section's key
 * @returns {Promise<string|null>} the new section's key, or null when the name is unusable
 */
export async function createSection(actor, name) {
    // A "." in a key would be read as a path by the flag update.
    const key = cleanName(name).replaceAll(".", " ").replace(/\s+/g, " ").trim();
    if (!key) return null;

    const taken = [...knownCategories(actor)].some(category => category.toLowerCase() === key.toLowerCase());
    if (taken) {
        ui.notifications.warn(localize("PTU.Epopee.Inventory.Sections.Exists", { name: key }));
        return null;
    }

    const columns = foundry.utils.duplicate(actor.getFlag("pe", "itemColumns") ?? { one: [], two: [], available: [] });
    columns.one ??= [];
    columns.two ??= [];
    columns.available ??= [];
    const target = columns.one.length <= columns.two.length ? "one" : "two";
    columns[target].push(key);

    await actor.setFlag("pe", "itemColumns", columns);
    return key;
}

/**
 * Delete a section the system does not ship. Its items are not lost: they go to the drop
 * section ("Temporaire"), which is where an item with no section lands anyway.
 *
 * @param {Actor} actor
 * @param {string} category the section's key
 * @returns {Promise<boolean>} whether the section was removed
 */
export async function deleteSection(actor, category) {
    if (isBuiltInCategory(category) || category === DROP_CATEGORY) return false;

    const items = (actor.itemTypes.item ?? []).filter(item => (item.system.category || "Misc") === category);
    if (items.length) {
        await actor.updateEmbeddedDocuments("Item", items.map(item => ({ _id: item.id, "system.category": DROP_CATEGORY })));
    }

    const columns = foundry.utils.duplicate(actor.getFlag("pe", "itemColumns") ?? {});
    for (const column of ["one", "two", "available"]) {
        if (Array.isArray(columns[column])) columns[column] = columns[column].filter(c => c !== category);
    }
    // A section that was emptied can still need the drop section to show.
    if (items.length && !["one", "two", "available"].some(column => columns[column]?.includes(DROP_CATEGORY))) {
        columns.one = [DROP_CATEGORY, ...(columns.one ?? [])];
    }
    await actor.setFlag("pe", "itemColumns", columns);

    const labels = foundry.utils.duplicate(getCategoryLabels(actor));
    const links = foundry.utils.duplicate(getCategoryLinks(actor));
    if (category in labels || category in links) {
        delete labels[category];
        delete links[category];
        await actor.update({
            [`flags.pe.==${LABELS_FLAG}`]: labels,
            [`flags.pe.==${LINKS_FLAG}`]: links
        });
    }
    return true;
}

/**
 * Set a section's shown name and the inventory it references, in one update.
 *
 * @param {Actor} actor
 * @param {string} category the section's key
 * @param {{label: string, actorId: string, showAll: boolean}} config `actorId` empty for a section of its own
 */
export async function configureSection(actor, category, { label, actorId, showAll }) {
    const labels = foundry.utils.duplicate(getCategoryLabels(actor));
    const links = foundry.utils.duplicate(getCategoryLinks(actor));

    const name = cleanName(label);
    if (!name || name === defaultCategoryLabel(category)) delete labels[category];
    else labels[category] = name;

    if (actorId) links[category] = { actorId, showAll: showAll === true };
    else delete links[category];

    // "==" replaces the whole object: a plain update would merge, and could not drop a key.
    await actor.update({
        [`flags.pe.==${LABELS_FLAG}`]: labels,
        [`flags.pe.==${LINKS_FLAG}`]: links
    });
}

/** Whether the owner of a character lets expedition inventories show their inventory. */
export function isInventoryShared(actor) {
    return actor?.getFlag?.("pe", SHARE_FLAG) === true;
}

/**
 * Whether the user may see a character's inventory in a section that references it.
 *
 * Seeing it takes no ownership level: the player of a character who wants their sheet
 * kept private says "I share my inventory" instead (and only the items of the section
 * show - nothing else of the character). The GM and the character's owners always see it.
 */
export function canViewInventory(actor) {
    return !!actor && (game.user.isGM || actor.isOwner || isInventoryShared(actor));
}

/** Share (or stop sharing) an actor's inventory with the expedition inventories. */
export async function setInventoryShared(actor, shared) {
    await actor.setFlag("pe", SHARE_FLAG, shared === true);
}

/** The characters an inventory can reference: the ones whose inventory the user may see. */
export function linkableActors(actor) {
    return game.actors
        .filter(other => other.type === "character"
            && other.id !== actor.id
            && !other.getFlag("pe", "sharedInventory")
            && canViewInventory(other))
        .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The "Configurer" window of a section: its shown name, and the inventory it references.
 * Resolves to true once saved, null if cancelled.
 */
export async function promptConfigureSection(actor, category) {
    const labels = getCategoryLabels(actor);
    const link = getCategoryLinks(actor)[category] ?? null;
    const defaultLabel = defaultCategoryLabel(category);
    const current = categoryLabel(category, labels);
    const ownCount = (actor.itemTypes.item ?? []).filter(item => (item.system.category || "Misc") === category).length;

    const candidates = linkableActors(actor);
    // A reference to an actor the user cannot list any more must survive a save.
    const kept = link?.actorId && !candidates.some(c => c.id === link.actorId) ? game.actors.get(link.actorId) : null;
    if (kept) candidates.push(kept);

    const esc = foundry.utils.escapeHTML;
    const options = candidates
        .map(c => `<option value="${c.id}"${c.id === link?.actorId ? " selected" : ""}>${esc(c.name)}</option>`)
        .join("");
    const T = key => localize(`PTU.Epopee.Inventory.Sections.${key}`);

    const content = `<form class="pe-section-config">`
        + `<div class="form-group"><label>${T("Name")}</label>`
        + `<input type="text" name="label" maxlength="${MAX_LABEL_LENGTH}" autocomplete="off"></div>`
        + `<p class="notes">${T("NameHint")}</p>`
        + `<div class="form-group"><label>${T("LinkedInventory")}</label>`
        + `<select name="actorId"><option value="">${T("LinkNone")}</option>${options}</select></div>`
        + `<p class="notes">${T("LinkHint")}</p>`
        + `<div class="form-group"><label>${T("ShowAll")}</label>`
        + `<input type="checkbox" name="showAll"${link?.showAll ? " checked" : ""}></div>`
        + `<p class="notes">${T("ShowAllHint")}</p>`
        + (ownCount ? `<p class="notes">${localize("PTU.Epopee.Inventory.Sections.OwnItemsHidden", { count: ownCount })}</p>` : "")
        + `</form>`;

    const result = await Dialog.prompt({
        title: T("ConfigureTitle"),
        content,
        label: T("Save"),
        render: html => {
            const name = html.find('input[name="label"]');
            const select = html.find('select[name="actorId"]');
            const showAll = html.find('input[name="showAll"]');
            let lastAuto = defaultLabel;

            name.val(current).trigger("select");
            const sync = () => showAll.prop("disabled", !select.val());
            sync();

            // Choosing an inventory names the section after its character, unless it was named by hand.
            select.on("change", () => {
                const chosen = game.actors.get(select.val());
                const typed = name.val().trim();
                if (chosen && (!typed || typed === lastAuto || typed === defaultLabel)) {
                    name.val(chosen.name);
                    lastAuto = chosen.name;
                }
                sync();
            });

            // Enter confirms, instead of submitting the dialog's own form and reloading it.
            name.on("keydown", event => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                html.closest(".app").find(".dialog-button").first().trigger("click");
            });
        },
        callback: html => ({
            label: html.find('input[name="label"]').val(),
            actorId: html.find('select[name="actorId"]').val(),
            showAll: html.find('input[name="showAll"]').prop("checked")
        })
    }).catch(() => null);

    if (!result) return null;
    await configureSection(actor, category, result);
    return true;
}

/** The actor's referenced inventories, `{ key: { actorId, showAll } }`. Never null. */
export function getCategoryLinks(actor) {
    const stored = actor?.getFlag?.("pe", LINKS_FLAG);
    return stored && typeof stored === "object" ? stored : {};
}

/**
 * The actor an element of the sheet belongs to: the one a section references when the
 * element sits inside an item of that section (`data-actor-id`), the sheet's own actor
 * otherwise. Everything that acts on an item from the sheet - roll it, edit it, change
 * its quantity - asks this first, so a Poke Ball shown in the expedition inventory is
 * thrown by the character who carries it.
 *
 * @param {Actor} sheetActor
 * @param {Element} element
 * @returns {Actor}
 */
export function ownerActor(sheetActor, element) {
    const id = element?.closest?.("[data-actor-id]")?.dataset?.actorId;
    if (!id || id === sheetActor.id) return sheetActor;
    return game.actors.get(id) ?? sheetActor;
}

/** Slots an actor's items take, against what its inventory holds. Same rule as the sheet's own counter. */
export function inventorySlots(actor) {
    const perItem = game.settings.get("pe", "inventoryCountMode") === "types";
    const used = (actor.itemTypes.item ?? []).reduce(
        (n, item) => n + (item.system.free ? 0 : (perItem ? 1 : (Number(item.system.quantity) || 1))),
        0
    );
    return { used, max: Number(actor.system.epopee?.itemSlots ?? 20) };
}

/**
 * Everything an item confers, down the chain: what it records as granted
 * (`flags.pe.itemGrants`) and what records it as its granter (`flags.pe.grantedBy`) - an
 * automation writes both, and either is enough. Goes through the actor's own items.
 *
 * @param {Item} item
 * @param {Map<string, Item[]>} byGranter the actor's items, by the id of the item that granted them
 * @param {Set<string>} [seen]
 * @returns {Item[]}
 */
function conferredItems(item, byGranter, seen = new Set()) {
    if (seen.has(item.id)) return [];
    seen.add(item.id);

    const direct = new Map();
    for (const grant of Object.values(item.flags?.pe?.itemGrants ?? {})) {
        const granted = grant?.id ? item.actor?.items.get(grant.id) : null;
        if (granted) direct.set(granted.id, granted);
    }
    for (const granted of byGranter.get(item.id) ?? []) direct.set(granted.id, granted);

    return [...direct.values()].flatMap(granted => [granted, ...conferredItems(granted, byGranter, seen)]);
}

/**
 * The items of a referenced inventory a section shows: those that take slots, or all of
 * them. An item that takes no slot still shows when its automations confer items that do
 * not take one either - a weapon that grants a move, a bag with something in it. An item
 * that has no free slot (a move, a capability) counts as one that takes a slot.
 */
function linkedItems(target, showAll) {
    const byGranter = new Map();
    for (const other of target.items) {
        const granter = other.flags?.pe?.grantedBy?.id;
        if (!granter) continue;
        if (!byGranter.has(granter)) byGranter.set(granter, []);
        byGranter.get(granter).push(other);
    }

    return (target.itemTypes.item ?? [])
        .filter(item => showAll
            || !item.system.free
            || conferredItems(item, byGranter).some(granted => !granted.system.free))
        .sort((a, b) => (a.sort || 0) - (b.sort || 0));
}

/**
 * What the sheet needs to draw the sections that reference another inventory.
 *
 * @param {Actor} actor
 * @returns {{items: object, labels: object, actorIds: object}} the referenced items by
 *          section, every section's shown name (the referenced character's slots appended),
 *          and the referenced character by section - only for one the user can see
 */
export function prepareLinkedSections(actor) {
    const labels = getCategoryLabels(actor);
    const result = { items: {}, labels: { ...labels }, actorIds: {} };

    for (const [category, link] of Object.entries(getCategoryLinks(actor))) {
        const target = game.actors.get(link?.actorId);
        const named = typeof labels[category] === "string" && labels[category].trim() ? labels[category] : null;
        const base = named ?? target?.name ?? defaultCategoryLabel(category);

        if (!canViewInventory(target)) {
            result.items[category] = [];
            const why = target ? "NotShared" : "Inaccessible";
            result.labels[category] = `${base} (${localize(`PTU.Epopee.Inventory.Sections.${why}`)})`;
            continue;
        }

        const { used, max } = inventorySlots(target);
        result.items[category] = linkedItems(target, link.showAll === true);
        result.labels[category] = `${base} (${used}/${max})`;
        result.actorIds[category] = target.id;
    }
    return result;
}

/** Ask before deleting a section, then delete it. */
export async function promptDeleteSection(actor, category) {
    if (isBuiltInCategory(category) || category === DROP_CATEGORY) return false;

    const label = categoryLabel(category, getCategoryLabels(actor));
    const count = (actor.itemTypes.item ?? []).filter(item => (item.system.category || "Misc") === category).length;
    const confirmed = await Dialog.confirm({
        title: localize("PTU.Epopee.Inventory.Sections.DeleteTitle"),
        content: `<p>${localize(count ? "PTU.Epopee.Inventory.Sections.DeleteWithItems" : "PTU.Epopee.Inventory.Sections.DeleteEmpty", {
            name: foundry.utils.escapeHTML(label),
            count
        })}</p>`
    });
    if (!confirmed) return false;
    return deleteSection(actor, category);
}
