import { listenForLazyTooltips, registerLazyTooltip } from "../../module/item/move/tooltips.js";
import { speciesTooltipHtml, typeLabel } from "../../module/item/species/labels.js";
import { PTUDexSheet } from "../../module/apps/dex/sheet.js";
import { hiddenElements } from "../../module/apps/species-visibility/visibility.js";
import { localize } from "../../module/i18n.js";

/**
 * Epopee: hovering anything that points at an item shows that item's snippet (its effect
 * when it has no snippet): a link (@UUID) in a journal, a chat card or the GM behaviour of a
 * species, a Talent / Capacité / Aptitude / evolution in a species' lists. Species show
 * their types and snippet, in the Pokédex too once seen.
 *
 * The item is only loaded on the first hover, then remembered until it changes.
 */

const MAX_TEXT = 420;
/** uuid -> tooltip HTML, or null when the item has nothing to show. */
const cache = new Map();

const escape = (text) => foundry.utils.escapeHTML(String(text ?? ""));

/** An effect's text without its markup: "@UUID[…]{Brûlure}" reads "Brûlure". */
function plain(html) {
    const text = String(html ?? "")
        .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1")
        .replace(/@\w+\[[^\]]*\]/g, "")
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    const div = document.createElement("div");
    div.innerHTML = text;
    const decoded = div.textContent ?? text;
    return decoded.length > MAX_TEXT ? `${decoded.slice(0, decoded.lastIndexOf(" ", MAX_TEXT))}…` : decoded;
}

/** A species as a player may see it now (see species-visibility/visibility.js). */
function speciesHtml(species) {
    const hidden = hiddenElements(species);
    return speciesTooltipHtml({
        name: hidden.name ? localize("PTU.Epopee.SpeciesVisibility.Unknown") : species.name,
        system: { types: hidden.types ? [] : species.system?.types, snippet: hidden.snippet ? "" : species.system?.snippet }
    });
}

function itemHtml(item) {
    if (item.type === "species") return speciesHtml(item);
    const text = item.system?.snippet ? plain(item.system.snippet) : plain(item.system?.effect);
    if (!text) return null;
    const typeKey = `TYPES.Item.${item.type}`;
    const kind = game.i18n.localize(typeKey);
    const details = [];
    if (item.type === "move") {
        const system = item.system ?? {};
        if (system.type) details.push(`<span class="pe-type-chip type-${escape(String(system.type).toLowerCase())}">${escape(typeLabel(system.type))}</span>`);
        const parts = [system.category, system.damageBase && system.damageBase !== "--" ? `DB ${system.damageBase}` : "", system.frequency].filter(Boolean);
        if (parts.length) details.push(`<span class="pe-snippet-meta">${escape(parts.join(" · "))}</span>`);
    } else if (kind !== typeKey) {
        details.push(`<span class="pe-snippet-meta">${escape(kind)}</span>`);
    }
    return `<div class="pe-snippet-tip"><div class="pe-snippet-head"><b>${escape(item.name)}</b>${details.join("")}</div><div class="pe-snippet-text">${escape(text)}</div></div>`;
}

async function htmlForUuid(uuid) {
    if (!uuid) return null;
    // A species is remembered, not its tooltip: what a player may see follows the Pokédex.
    const cached = cache.get(uuid);
    if (cached instanceof Item) return speciesHtml(cached);
    if (cache.has(uuid)) return cached;
    let html = null;
    try {
        const doc = await fromUuid(uuid);
        if (doc instanceof Item) {
            if (doc.type === "species") {
                cache.set(uuid, doc);
                return speciesHtml(doc);
            }
            html = itemHtml(doc);
        }
    } catch (_error) { /* a broken link shows nothing */ }
    cache.set(uuid, html);
    return html;
}

export const SnippetTooltipHooks = {
    listen() {
        // Links to an item: journals, chat, item texts, the GM column of a species.
        registerLazyTooltip("a.content-link[data-uuid]", (tag) => htmlForUuid(tag.dataset.uuid));
        // Entries of a species' lists (Talents, Capacités, Aptitudes, evolutions).
        registerLazyTooltip("li[data-item-uuid] > .item-name", (tag) => htmlForUuid(tag.parentElement.dataset.itemUuid));
        // Anything else that names an item.
        registerLazyTooltip("[data-snippet-uuid]", (tag) => htmlForUuid(tag.dataset.snippetUuid));
        // The Pokédex: a species once seen or captured.
        registerLazyTooltip(".dex .dex-item.seen, .dex .dex-item.owned", (tag) => {
            const entry = PTUDexSheet.entries.get(tag.dataset.id);
            return entry ? speciesTooltipHtml({ name: entry.name, system: { types: entry.types, snippet: entry.snippet } }) : null;
        });

        Hooks.once("ready", () => listenForLazyTooltips());
        // An edited item shows its new text on the next hover.
        Hooks.on("updateItem", (item) => cache.delete(item.uuid));
    }
};
