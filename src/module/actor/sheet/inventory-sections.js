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
 */

/** Inventory category a dropped item lands in when it is not dropped on one. */
export const DROP_CATEGORY = "Temporaire";

/** Actor flag holding the shown names, by section key. */
export const LABELS_FLAG = "itemCategoryLabels";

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
 * Set a section's shown name. An empty name goes back to the default one.
 *
 * @param {Actor} actor
 * @param {string} category the section's key
 * @param {string} name
 */
export async function renameSection(actor, category, name) {
    const label = cleanName(name);
    const labels = foundry.utils.duplicate(getCategoryLabels(actor));

    if (!label || label === defaultCategoryLabel(category)) delete labels[category];
    else labels[category] = label;

    // "==" replaces the whole object: a plain update would merge, and could not drop a key.
    await actor.update({ [`flags.pe.==${LABELS_FLAG}`]: labels });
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
    if (category in labels) {
        delete labels[category];
        await actor.update({ [`flags.pe.==${LABELS_FLAG}`]: labels });
    }
    return true;
}

/** Ask for a section's new name, then apply it. Resolves to the name, or null if cancelled. */
export async function promptRenameSection(actor, category) {
    const labels = getCategoryLabels(actor);
    const current = categoryLabel(category, labels);

    const name = await Dialog.prompt({
        title: localize("PTU.Epopee.Inventory.Sections.RenameTitle"),
        content: `<form><div class="form-group"><label>${localize("PTU.Epopee.Inventory.Sections.RenamePrompt")}</label>`
            + `<input type="text" name="pe-section-name" maxlength="${MAX_LABEL_LENGTH}" autofocus></div></form>`,
        label: localize("PTU.Epopee.Inventory.Sections.Rename"),
        render: html => {
            const input = html.find('input[name="pe-section-name"]');
            input.val(current).trigger("select");
            // Enter confirms, instead of submitting the dialog's own form and reloading it.
            input.on("keydown", event => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                html.closest(".app").find(".dialog-button").first().trigger("click");
            });
        },
        callback: html => html.find('input[name="pe-section-name"]').val()
    }).catch(() => null);

    if (name === null || name === undefined) return null;
    await renameSection(actor, category, name);
    return name;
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
