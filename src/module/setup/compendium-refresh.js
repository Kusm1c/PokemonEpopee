/**
 * Epopee: update the copies of compendium items (on actors, unlinked tokens and in the
 * world) from their source. Macro "Actualiser les objets liés aux compendiums", and the
 * "Actualiser" button of an owned item's sheet.
 */
import { sourceUuidOf, mergeFromCompendium, mergedRules, changedFields, fingerprint, changeGroups, selectedData } from "../system/compendium-sync.js";
import { stripTraitNumber } from "../item/feat/numbering.js";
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

/** The texts of an entry, to record on a copy of it being created; null if unreadable. */
async function sourceFingerprint(uuid, type) {
    const latest = await latestSource(uuid, new Map());
    return latest?.type === type ? fingerprint(latest) : null;
}

/** A choice's label as ChoiceSet wrote it in the name (skills are listed by their key). */
function choiceText(label) {
    return game.i18n.has(`PTU.Skills.${label}`) ? game.i18n.localize(`PTU.Skills.${label}`) : game.i18n.localize(label);
}

/** The labels of the choices made, in order; null if one cannot be told. */
async function choiceLabels(rules) {
    const labels = [];
    for (const rule of rules) {
        if (!/(^|\.)ChoiceSet$/.test(String(rule.key)) || rule.adjustName === false) continue;
        const { selection, choices } = rule;
        if (selection === undefined || selection === null || selection === "") continue;

        let label = Array.isArray(choices)
            ? choices.find(c => c.value === selection)?.label
            : typeof choices === "string" ? foundry.utils.getProperty(CONFIG.PTU, choices)?.[selection] : null;
        // A compendium entry chosen without a label of its own goes by its name.
        if (!label && /^(Compendium|Item)\./.test(String(selection))) label = (await fromUuid(selection))?.name;
        if (typeof label !== "string") return null;
        labels.push(choiceText(label));
    }
    return labels;
}

/** The GrantItem rule that made this copy, with the granting item's name; null otherwise. */
function grantOf(item) {
    const granter = item.parent?.items.get(item.flags.pe?.grantedBy?.id);
    if (!granter) return null;
    const [flag] = Object.entries(granter.flags.pe?.itemGrants ?? {}).find(([, grant]) => grant.id === item.id) ?? [];
    // A class Trait filed under its class is linked by its own id: no rule granted it.
    if (!flag || flag === item.id) return null;
    const rules = (granter.toObject().system.rules ?? []).filter(r => /(^|\.)GrantItem$/.test(String(r.key)));
    const rule = rules.find(r => r.flag === flag) ?? (rules.length === 1 ? rules[0] : null);
    if (rule?.replaceSelf) return null;
    return { name: stripTraitNumber(granter.name), overwrites: rule?.overwrites ?? null };
}

/** A copy against its compendium entry, or null (no source, or another type). */
async function compare(item, cache = new Map()) {
    // Epopee: a copy of a Pokémon's Capacity held by a Wielder (Arme Vivante) follows the Pokémon, not the compendium.
    if (item.flags?.pe?.livingWeaponFrom) return null;
    const current = item.toObject();
    const uuid = sourceUuidOf(current);
    if (!uuid) return null;
    let latest = await latestSource(uuid, cache);
    if (!latest || latest.type !== current.type) return null;

    // A granted copy may differ from the entry by what the granting rule overwrites.
    const grant = grantOf(item);
    if (grant?.overwrites) latest = foundry.utils.mergeObject(foundry.utils.deepClone(latest), foundry.utils.deepClone(grant.overwrites));

    const rules = mergedRules(current.system?.rules, latest.system?.rules, current.flags?.pe?.rulesSelections);
    const merged = mergeFromCompendium(current, latest, { sluggify, choiceLabels: await choiceLabels(rules), granterName: grant?.name });
    const fields = changedFields(current, merged);
    return { item, current, latest, merged, fields, groups: changeGroups(current, latest, merged, fields) };
}

async function applyUpdate({ item, current, latest, merged }, selected) {
    const data = selectedData(current, latest, merged, selected, { sluggify });
    if (!data) return false;
    await item.update(data, { diff: false, recursive: false });
    // The names and texts in French and English follow the compendium (content-i18n.js).
    const i18n = latest.flags?.pe?.i18n;
    if (i18n && (selected.has("name") || selected.has("description"))) {
        await item.update({ "flags.pe.i18n": foundry.utils.deepClone(i18n), "flags.pe.i18nMachine": latest.flags.pe.i18nMachine ?? [] });
    }
    return true;
}

/** Record on the copies what the compendium says today (`flags.pe.synced`). */
async function recordSynced(entries) {
    const byParent = new Map();
    for (const { item, latest } of entries) {
        // An item an unlinked token has not changed follows its actor: writing to it would end that.
        const token = item.parent?.isToken ? item.parent.token : null;
        if (token && !token.delta?._source?.items?.some(i => i._id === item.id)) continue;
        // Deleted while the preview was open (a grant replaced it): nothing left to write on.
        if (!(item.parent ? item.parent.items.has(item.id) : game.items.has(item.id))) continue;

        const synced = fingerprint(latest);
        if ((foundry.utils.equals ?? foundry.utils.objectsEqual)(item.flags.pe?.synced ?? {}, synced)) continue;
        if (!byParent.has(item.parent)) byParent.set(item.parent, []);
        byParent.get(item.parent).push({ _id: item.id, "flags.pe.synced": synced });
    }
    for (const [parent, updates] of byParent) {
        try {
            if (parent) await parent.updateEmbeddedDocuments("Item", updates);
            else await Item.updateDocuments(updates);
        } catch (error) {
            console.warn("PTU | Could not record the synced texts", error);
        }
    }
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

function ask({ title, content, label, width = 460, render }, read) {
    return Dialog.prompt({ title, content, label, render, options: { width, resizable: true }, callback: read, rejectClose: false })
        .catch(() => null);
}

/* -------------------------------------------- */
/*  Preview                                      */
/* -------------------------------------------- */

const COLUMNS = ["name", "description", "img", "data", "rules"];
const GRID = "display:grid;grid-template-columns:1fr 70px 90px 60px 70px 90px;gap:6px;align-items:center;";

const escape = (text) => foundry.utils.escapeHTML(String(text ?? ""));

/** A description as plain text. DOMParser: what a player wrote is not run. */
function plainText(html) {
    const spaced = String(html ?? "").replace(/<\/(p|li|blockquote|div|h\d)>|<br\s*\/?>/g, "$&\n");
    return new DOMParser().parseFromString(spaced, "text/html").body.textContent.trim();
}

/** "current → compendium", for each field that differs. */
function differences({ current, merged, fields }) {
    const value = (source, field) => (field === "name" || field === "img" ? source[field] : source.system?.[field]);
    return fields.map(field => {
        const [before, after] = [value(current, field), value(merged, field)];
        const simple = [before, after].every(v => v === null || v === undefined || typeof v !== "object");
        if (field === "img") return `<p><b>${localize(`${K}.Column.img`)}</b> : <img src="${escape(before)}" width="32"/> → <img src="${escape(after)}" width="32"/></p>`;
        if (field === "effect" || field === "snippet" || field === "notes" || field === "entry" || field === "description") {
            const block = (label, text) => `<div style="flex:1;white-space:pre-wrap;"><i>${localize(`${K}.${label}`)}</i>\n${escape(plainText(text)) || "—"}</div>`;
            return `<p><b>${localize(`${K}.Column.description`)}</b></p><div style="display:flex;gap:8px;">${block("Current", before)}${block("Compendium", after)}</div>`;
        }
        const label = field === "name" ? localize(`${K}.Column.name`) : escape(field);
        return `<p><b>${label}</b>${simple ? ` : ${escape(before ?? "—")} → ${escape(after ?? "—")}` : ""}</p>`;
    }).join("");
}

function previewRow(entry, index) {
    const cells = COLUMNS.map(column => {
        const group = entry.groups[column];
        if (!group) return `<span style="text-align:center;opacity:0.4;">—</span>`;
        const badge = group.state === "clean"
            ? ""
            : `<small title="${escape(localize(`${K}.State.${group.state}Hint`))}">${localize(`${K}.State.${group.state}`)}</small>`;
        return `<label style="display:flex;flex-direction:column;align-items:center;"><input type="checkbox" data-row="${index}" data-column="${column}" ${group.selected ? "checked" : ""}/>${badge}</label>`;
    }).join("");
    return `<div style="border-top:1px solid var(--color-border-light-2, #999);padding:4px 0;">
        <div style="${GRID}"><span><b>${escape(entry.owner)}</b> : ${escape(entry.item.name)}</span>${cells}</div>
        <details><summary>${localize(`${K}.Compare`)}</summary>${differences(entry)}</details>
    </div>`;
}

/**
 * The list of what differs, one box per copy and per column.
 * @returns {Promise<Set<string>[]|null>} the columns ticked for each entry; null if closed
 */
async function choose(entries) {
    const head = COLUMNS.map(column =>
        `<label style="display:flex;flex-direction:column;align-items:center;"><b>${localize(`${K}.Column.${column}`)}</b><input type="checkbox" data-all="${column}" title="${escape(localize(`${K}.All`))}"/></label>`
    ).join("");

    return ask({
        title: localize(`${K}.Title`),
        content: `<p>${game.i18n.format(`${K}.Count`, { count: entries.length })}</p><p>${localize(`${K}.PreviewHint`)}</p>
            <div style="${GRID}padding-right:12px;"><span></span>${head}</div>
            <div style="max-height:55vh;overflow-y:auto;margin-bottom:8px;">${entries.map(previewRow).join("")}</div>`,
        label: localize(`${K}.Apply`),
        width: 840,
        render: (html) => html.find("input[data-all]").on("change", (event) => {
            const { all } = event.currentTarget.dataset;
            html.find(`input[data-column="${all}"]`).prop("checked", event.currentTarget.checked);
        })
    }, (html) => entries.map((_, index) =>
        new Set(html.find(`input[data-row="${index}"]:checked`).toArray().map(box => box.dataset.column))
    ));
}

/** Preview the entries that differ, apply what is ticked, record the texts of all. */
async function review(entries) {
    const differing = entries.filter(e => e.fields.length);
    if (!differing.length) {
        await recordSynced(entries);
        return ui.notifications.info(localize(`${K}.UpToDate`));
    }

    const choices = await choose(differing);
    if (!choices) return;

    let done = 0;
    for (const [index, entry] of differing.entries()) {
        try {
            if (await applyUpdate(entry, choices[index])) done++;
        } catch (error) {
            console.error(`PTU | Could not refresh ${entry.item.name} (${entry.owner})`, error);
        }
    }
    await recordSynced(entries);
    ui.notifications.info(game.i18n.format(`${K}.Done`, { count: done, total: differing.length }));
}

/** The "Actualiser" button of an owned item's sheet. */
async function refreshItem(item) {
    const entry = await compare(item);
    if (!entry) return ui.notifications.warn(localize("PTU.Epopee.Notify.RefreshNoSource"));
    return review([{ ...entry, owner: item.actor?.name ?? localize(`${K}.WorldItems`) }]);
}

/**
 * "Rétablir les règles d'origine", in the Rules tab: the automations of the compendium entry come
 * back, edited, removed or switched off as they may be. The choices made stay.
 */
async function restoreRules(item) {
    const current = item.toObject();
    const latest = await latestSource(sourceUuidOf(current), new Map());
    if (!latest || latest.type !== current.type) return ui.notifications.warn(localize("PTU.Epopee.Notify.RefreshNoSource"));
    const rules = mergedRules(current.system?.rules, latest.system?.rules, current.flags?.pe?.rulesSelections, { restore: true });
    const sure = await foundry.applications.api.DialogV2.confirm({
        window: { title: localize("PTU.Epopee.Rules.Restore") },
        content: `<p>${localize("PTU.Epopee.Rules.RestoreConfirm", { name: escape(item.name), before: current.system?.rules?.length ?? 0, after: rules.length })}</p>`,
        rejectClose: false
    });
    if (!sure) return;
    await item.update({ "system.rules": rules, "flags.pe.synced.rules": fingerprint(latest).rules });
    ui.notifications.info(localize("PTU.Epopee.Rules.Restored", { name: item.name }));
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
    const entries = [];
    for (const { item, owner } of copiesInScope(selected.length ? selected : null)) {
        if (!types.includes(item.type)) continue;
        const entry = await compare(item, cache);
        if (entry) entries.push({ ...entry, owner });
    }
    return review(entries);
}

export { refreshItems, refreshItem, restoreRules, sourceFingerprint };
