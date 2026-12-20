/**
 * Localised content: names and texts of compendium items in French and English.
 *
 * The stored fields (`name`, `system.*`) are left as they were written, because slugs,
 * Pokédex entries and links are derived from them. The translations live beside them:
 *
 *   flags.pe.i18n.fr = { name, system: { dexentry, snippet, research: {...}, ... } }
 *   flags.pe.i18n.en = { ... same shape ... }
 *   flags.pe.i18nMachine = ["en.name", "fr.system.dexentry", ...]  // machine translations to review
 *
 * At data preparation the block of the client's language is laid over the item, so every
 * sheet, list, tooltip and chat card shows it. A language other than French falls back
 * to English. Edits made in a sheet go back to the block they came from.
 *
 * Compendium indexes are localised the same way and keep every name of an entry, so the
 * compendium sidebar, the Items directory, Quick Insert and the compendium browser find an
 * entry by its French or its English name.
 */

const LANGS = ["fr", "en"];
const NAME_FIELDS = LANGS.map((lang) => `flags.pe.i18n.${lang}.name`);

/** The content language of this client: French or English. */
function contentLang() {
    const lang = globalThis.game?.i18n?.lang;
    return LANGS.includes(lang) ? lang : "en";
}

function i18nOf(data) {
    const block = data?.flags?.pe?.i18n;
    return block && typeof block === "object" ? block : null;
}

/** The name of a document or index entry in a language (the client's by default). */
function localizedName(data, lang = contentLang()) {
    const block = i18nOf(data);
    const base = data?.peBaseName ?? data?._source?.name ?? data?.name ?? "";
    if (!block) return base;
    return block[lang]?.name || block.en?.name || block.fr?.name || base;
}

/** Every name a document or index entry answers to: stored, French and English. */
function allNames(data) {
    const names = new Set();
    const base = data?.peBaseName ?? data?._source?.name ?? data?.name;
    if (base) names.add(base);
    const block = i18nOf(data);
    for (const lang of LANGS) if (block?.[lang]?.name) names.add(block[lang].name);
    if (data?.name) names.add(data.name);
    return [...names];
}

function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Lays the non-empty strings of `source` over `target`, recursively. */
function layStrings(target, source) {
    if (!isPlainObject(target) || !isPlainObject(source)) return;
    for (const [key, value] of Object.entries(source)) {
        if (typeof value === "string") {
            if (value.trim()) target[key] = value;
        }
        else if (isPlainObject(value)) {
            if (!isPlainObject(target[key])) target[key] = {};
            layStrings(target[key], value);
        }
    }
}

/**
 * The name to show for a stored name. A copy on an actor may carry what it was given
 * ("Lance-Flammes (Feu) [Pyromane]"): the suffix stays. A name the user changed is kept.
 * @returns {string|null}
 */
function localizedItemName(stored, block, loc) {
    if (typeof loc?.name !== "string" || !loc.name.trim()) return null;
    stored = String(stored ?? "");
    const known = LANGS.map((lang) => block[lang]?.name).filter((n) => typeof n === "string" && n.trim())
        .sort((a, b) => b.length - a.length);
    for (const name of known) {
        if (stored === name) return loc.name;
        if (stored.startsWith(name) && /^[\s([]/.test(stored.slice(name.length))) return loc.name + stored.slice(name.length);
    }
    return null;
}

/**
 * Called from PTUItem#prepareBaseData: shows the item in the client's language.
 * @param {Item} item
 */
function applyContentI18n(item) {
    const block = i18nOf(item);
    if (!block) return;
    const lang = contentLang();
    const loc = block[lang] ?? (lang === "en" ? null : block.en);
    if (!loc) return;
    const name = localizedItemName(item._source?.name ?? item.name, block, loc);
    if (name) item.name = name;
    if (isPlainObject(loc.system) && isPlainObject(item.system)) layStrings(item.system, loc.system);
}

/**
 * Sends the fields a sheet edited to the language block they were read from, so that a
 * French GM editing a French text does not overwrite the stored text (or the English one).
 * @param {Item} item
 * @param {Record<string, unknown>} flat a flattened update
 * @returns {Record<string, unknown>}
 */
function routeLocalizedUpdate(item, flat) {
    const block = item?._source?.flags?.pe?.i18n;
    if (!isPlainObject(block)) return flat;
    const lang = contentLang();
    const loc = block[lang] ?? (lang === "en" ? null : block.en);
    if (!loc) return flat;
    const langKey = block[lang] ? lang : "en";
    const out = {};
    const shownName = localizedItemName(item._source?.name, block, loc);
    for (const [key, value] of Object.entries(flat)) {
        if (key === "name") {
            // The name was shown localised: a change goes to the language block.
            if (shownName && value !== shownName) {
                if (shownName === loc.name) out[`flags.pe.i18n.${langKey}.name`] = value;
                else out.name = value; // a suffixed copy: the user rewrote the whole name
            }
            else if (!shownName) out.name = value;
            continue;
        }
        const localized = key.startsWith("system.") ? foundry.utils.getProperty(loc, key) : undefined;
        if (typeof localized === "string" && localized.trim()) {
            if (value !== localized) out[`flags.pe.i18n.${langKey}.${key}`] = value;
            continue;
        }
        out[key] = value;
    }
    return out;
}

/* -------------------------------------------- */
/*  Compendium indexes                          */
/* -------------------------------------------- */

function localizeEntry(entry) {
    if (!entry || !i18nOf(entry)) return entry;
    entry.peBaseName ??= entry.name;
    entry.name = localizedName(entry);
    return entry;
}

function localizePackIndex(pack) {
    if (pack?.documentName !== "Item" || !pack.index) return;
    for (const entry of pack.index) localizeEntry(entry);
}

/** All names of the compendium entry or world document behind a uuid, or an empty list. */
function namesForUuid(uuid) {
    if (!uuid) return [];
    const parts = String(uuid).split(".");
    if (parts[0] === "Compendium") {
        const id = parts.at(-1);
        const pack = game.packs.get(`${parts[1]}.${parts[2]}`);
        const entry = pack?.index?.get(id);
        return entry ? allNames(entry) : [];
    }
    if (parts[0] === "Item" && parts.length === 2) {
        const item = game.items?.get(parts[1]);
        return item ? allNames(item) : [];
    }
    return [];
}

/** Lower case, accents removed: "Électhor" and "electhor" match. */
function foldText(text) {
    return String(text ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/* -------------------------------------------- */
/*  Search: sidebar directories                 */
/* -------------------------------------------- */

/**
 * The sidebar (Items directory and each compendium window) matches entries by their
 * displayed name only. After it has matched, the entries whose other name matches are
 * added, with the folders that contain them.
 */
function patchDirectorySearch() {
    const classes = [
        foundry.applications?.sidebar?.DocumentDirectory,
        foundry.applications?.sidebar?.apps?.Compendium
    ].filter((cls) => typeof cls?.prototype?._matchSearchEntries === "function");
    const seen = new Set();
    for (const cls of classes) {
        const proto = cls.prototype;
        if (seen.has(proto._matchSearchEntries) || proto._matchSearchEntries.peLocalized) continue;
        const original = proto._matchSearchEntries;
        const wrapped = function (query, entryIds, folderIds, autoExpandIds, options) {
            const result = original.call(this, query, entryIds, folderIds, autoExpandIds, options);
            try {
                addAlternateMatches(this, query, entryIds, folderIds, autoExpandIds);
            } catch (error) {
                console.warn("PokemonEpopee | localised search:", error);
            }
            return result;
        };
        wrapped.peLocalized = true;
        proto._matchSearchEntries = wrapped;
        seen.add(wrapped);
    }
}

function addAlternateMatches(app, query, entryIds, folderIds, autoExpandIds) {
    if (!(query instanceof RegExp) || !entryIds) return;
    const collection = app.collection;
    if (collection?.documentName !== "Item") return;
    const entries = collection.index ?? collection.contents ?? [];
    const clean = foundry.applications?.ux?.SearchFilter?.cleanQuery ?? ((s) => s);
    for (const entry of entries) {
        const id = entry._id ?? entry.id;
        if (!id || entryIds.has(id)) continue;
        const names = allNames(entry);
        if (names.length < 2) continue;
        query.lastIndex = 0;
        if (!names.some((name) => { query.lastIndex = 0; return query.test(clean(name)); })) continue;
        entryIds.add(id);
        let folder = entry.folder?.id ?? entry.folder?._id ?? entry.folder;
        while (folder && typeof folder === "string") {
            folderIds?.add(folder);
            autoExpandIds?.add(folder);
            const doc = collection.folders?.get?.(folder) ?? game.folders?.get(folder);
            folder = doc?.folder?.id ?? doc?._source?.folder ?? null;
        }
    }
}

/* -------------------------------------------- */
/*  Search: Quick Insert                        */
/* -------------------------------------------- */

/**
 * Quick Insert indexes the displayed name only. Its search is wrapped so that an entry
 * found by its other name (French or English) is added after its own results.
 */
function patchQuickInsert() {
    const lib = globalThis.QuickInsert?.searchLib;
    if (!lib || typeof lib.search !== "function" || lib.search.peLocalized) return;
    const original = lib.search.bind(lib);
    let cache = { size: -1, items: [] };
    const candidates = () => {
        const everything = lib.index?.everything ?? [];
        if (cache.size === everything.length) return cache.items;
        const items = [];
        for (const row of everything) {
            const item = row?.item ?? row;
            const names = namesForUuid(item?.uuid);
            if (names.length > 1) items.push({ item, names, folded: names.map(foldText) });
        }
        cache = { size: everything.length, items };
        return items;
    };
    const search = (text, filter, max) => {
        const results = original(text, filter, max) ?? [];
        const query = foldText(text).trim();
        if (query.length < 2 || results.length >= max) return results;
        try {
            const found = new Set(results.map((r) => r?.item?.uuid));
            const escape = foundry.utils.escapeHTML ?? ((s) => s);
            for (const candidate of candidates()) {
                if (found.has(candidate.item.uuid)) continue;
                const index = candidate.folded.findIndex((name) => name.includes(query));
                if (index < 0) continue;
                const shown = candidate.item.name;
                const other = candidate.names[index];
                const result = {
                    item: candidate.item,
                    formattedMatch: other === shown ? escape(shown) : `${escape(shown)} <em>(${escape(other)})</em>`
                };
                if (filter && !filter(result)) continue;
                results.push(result);
                found.add(candidate.item.uuid);
                if (results.length >= max) break;
            }
        } catch (error) {
            console.warn("PokemonEpopee | Quick Insert localised search:", error);
        }
        return results;
    };
    search.peLocalized = true;
    lib.search = search;
}

/* -------------------------------------------- */
/*  Set-up                                      */
/* -------------------------------------------- */

function registerContentI18n() {
    // Index the names in both languages, then show each entry in the client's language.
    CONFIG.Item.compendiumIndexFields = [...new Set([...(CONFIG.Item.compendiumIndexFields ?? []), ...NAME_FIELDS])];

    const Collection = foundry.documents?.collections?.CompendiumCollection ?? globalThis.CompendiumCollection;
    const proto = Collection?.prototype;
    if (proto && !proto.getIndex.peLocalized) {
        const getIndex = proto.getIndex;
        proto.getIndex = async function (...args) {
            const index = await getIndex.apply(this, args);
            localizePackIndex(this);
            return index;
        };
        proto.getIndex.peLocalized = true;

        if (typeof proto.indexDocument === "function") {
            const indexDocument = proto.indexDocument;
            proto.indexDocument = function (document, ...rest) {
                const result = indexDocument.call(this, document, ...rest);
                const entry = this.index?.get(document?.id);
                if (entry) {
                    entry.peBaseName = document?._source?.name ?? entry.peBaseName ?? entry.name;
                    entry.name = localizedName(entry);
                }
                return result;
            };
        }
    }

    patchDirectorySearch();
    Hooks.on("QuickInsert:IndexCompleted", patchQuickInsert);
    Hooks.once("ready", () => {
        for (const pack of game.packs) localizePackIndex(pack);
        patchQuickInsert();
    });
}

export {
    LANGS, NAME_FIELDS, contentLang, i18nOf, localizedName, allNames, applyContentI18n,
    routeLocalizedUpdate, localizeEntry, localizePackIndex, namesForUuid, foldText, registerContentI18n
};
