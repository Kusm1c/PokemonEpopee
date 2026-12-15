/**
 * Epopee: update the copies of compendium items (on actors, unlinked tokens and in the
 * world) from their source. Macro "Actualiser les objets liés aux compendiums", and the
 * "Actualiser" button of an owned item's sheet.
 */
import { sourceUuidOf, mergeFromCompendium, changedFields } from "../system/compendium-sync.js";
import { MigrationList } from "../migration/index.js";
import { MigrationRunner } from "../migration/runner/index.js";
import { sluggify } from "../../util/misc.js";
import { localize } from "../i18n.js";

const K = "PTU.Epopee.Setup.Refresh";

/** The types offered, and whether they are ticked. A species may be customised per actor. */
const TYPES = [
    ["item", true], ["move", true], ["ability", true], ["capability", true],
    ["feat", true], ["edge", true], ["pokeedge", true], ["species", false]
];

/** The compendium entry's data, migrated as when it is granted; null if there is none. */
async function latestSource(uuid, cache) {
    if (!cache.has(uuid)) {
        cache.set(uuid, (async () => {
            const entry = await fromUuid(uuid);
            if (!entry) return null;
            const copy = new entry.constructor(entry.toObject());
            const migrations = MigrationList.constructFromVersion(copy.schemaVersion);
            if (migrations.length) await MigrationRunner.ensureSchemaVersion(copy, migrations);
            return copy.toObject();
        })().catch((error) => {
            console.warn(`PTU | Cannot read ${uuid}`, error);
            return null;
        }));
    }
    return cache.get(uuid);
}

/** The update a copy needs, or null (no source, other type, already up to date). */
async function pendingUpdate(item, cache = new Map()) {
    const current = item.toObject();
    const uuid = sourceUuidOf(current);
    if (!uuid) return null;
    const latest = await latestSource(uuid, cache);
    if (!latest || latest.type !== current.type) return null;
    const data = mergeFromCompendium(current, latest, { sluggify });
    const fields = changedFields(current, data);
    return fields.length ? { item, data, fields } : null;
}

async function applyUpdate({ item, data }) {
    await item.update(data, { diff: false, recursive: false });
}

/** Every copy in scope, with the name of where it is. */
function copiesInScope(actors) {
    if (actors) return actors.flatMap(actor => actor.items.map(item => ({ item, owner: actor.name })));

    const copies = game.actors.contents.flatMap(actor => actor.items.map(item => ({ item, owner: actor.name })));
    copies.push(...game.items.contents.map(item => ({ item, owner: localize(`${K}.WorldItems`) })));
    // An unlinked token follows its actor, except for the items it has changed itself.
    for (const scene of game.scenes) {
        for (const token of scene.tokens) {
            if (token.actorLink || !token.actor) continue;
            for (const source of token.delta?._source?.items ?? []) {
                const item = token.actor.items.get(source._id);
                if (item) copies.push({ item, owner: `${token.name} (${scene.name})` });
            }
        }
    }
    return copies;
}

function ask({ title, content, label, width = 460 }, read) {
    return Dialog.prompt({ title, content, label, options: { width }, callback: read, rejectClose: false })
        .catch(() => null);
}

/** The dialog behind the macro: choose what, preview, apply. GM only. */
async function refreshItems() {
    if (!game.user.isGM) return ui.notifications.warn(localize(`${K}.GmOnly`));

    const selected = [...new Set((canvas?.tokens?.controlled ?? []).map(t => t.actor).filter(Boolean))];
    const scope = selected.length
        ? game.i18n.format(`${K}.ScopeSelected`, { names: selected.map(a => a.name).join(", ") })
        : localize(`${K}.ScopeAll`);

    const boxes = TYPES.map(([type, on]) =>
        `<label style="display:flex;gap:4px;align-items:center;"><input type="checkbox" name="type" value="${type}" ${on ? "checked" : ""}/>${localize(`TYPES.Item.${type}`)}</label>`
    ).join("");

    const types = await ask({
        title: localize(`${K}.Title`),
        content: `<p>${scope}</p><p>${localize(`${K}.Hint`)}</p><div style="display:grid;grid-template-columns:1fr 1fr;margin-bottom:8px;">${boxes}</div>`,
        label: localize(`${K}.Preview`)
    }, (html) => html.find("input[name=type]:checked").map((_, el) => el.value).get());
    if (!types?.length) return;

    const cache = new Map();
    const updates = [];
    for (const { item, owner } of copiesInScope(selected.length ? selected : null)) {
        if (!types.includes(item.type)) continue;
        const update = await pendingUpdate(item, cache);
        if (update) updates.push({ ...update, owner });
    }
    if (!updates.length) return ui.notifications.info(localize(`${K}.UpToDate`));

    const rows = updates.map(({ item, data, owner }) =>
        `<li><b>${foundry.utils.escapeHTML(owner)}</b> : ${foundry.utils.escapeHTML(item.name)}${data.name !== item.name ? ` → ${foundry.utils.escapeHTML(data.name)}` : ""}</li>`
    ).join("");
    const confirmed = await ask({
        title: localize(`${K}.Title`),
        content: `<p>${game.i18n.format(`${K}.Count`, { count: updates.length })}</p><ul style="max-height:400px;overflow-y:auto;">${rows}</ul>`,
        label: localize(`${K}.Apply`)
    }, () => true);
    if (!confirmed) return;

    let done = 0;
    for (const update of updates) {
        try {
            await applyUpdate(update);
            done++;
        } catch (error) {
            console.error(`PTU | Could not refresh ${update.item.name} (${update.owner})`, error);
        }
    }
    ui.notifications.info(game.i18n.format(`${K}.Done`, { count: done, total: updates.length }));
}

export { refreshItems, pendingUpdate, applyUpdate };
