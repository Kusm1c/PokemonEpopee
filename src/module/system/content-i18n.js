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
 * sheet, list, tooltip and chat card shows it. A text the client's language leaves empty shows the first
 * language that has one, field by field: English, then French, then any other block in the order it was
 * entered (see `languageChain`). Edits made in a sheet go back to the block they came from.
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

/**
 * The languages to read a text in, best first: the client's, then English, then French, then any other
 * block of the item in the order it was entered.
 * @param {object} block `flags.pe.i18n`
 * @param {string} [lang] the client's language
 * @returns {string[]}
 */
function languageChain(block, lang = contentLang()) {
    const chain = [lang, "en", "fr", ...Object.keys(block ?? {})];
    return chain.filter((key, index) => chain.indexOf(key) === index && isPlainObject(block?.[key]));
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
    for (const key of languageChain(block, lang)) {
        const name = block[key]?.name;
        if (typeof name === "string" && name.trim()) return name;
    }
    return base;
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
 * Lays over `target` the texts of a language chain: for each field, the first language of the chain that has
 * a non-empty string there. A field no language fills keeps its stored value.
 * @param {object} target `item.system`
 * @param {object[]} sources the `system` blocks of the languages, best first
 */
function layChain(target, sources) {
    if (!isPlainObject(target)) return;
    const keys = new Set(sources.flatMap((source) => (isPlainObject(source) ? Object.keys(source) : [])));
    for (const key of keys) {
        const values = sources.map((source) => source?.[key]).filter((value) => value !== undefined);
        if (values.some((value) => typeof value === "string")) {
            const text = values.find((value) => typeof value === "string" && value.trim());
            if (text !== undefined) target[key] = text;
        }
        const nested = values.filter(isPlainObject);
        if (nested.length) {
            if (!isPlainObject(target[key])) target[key] = {};
            layChain(target[key], nested);
        }
    }
}

/** The first language of the chain that has a non-empty text at `path` (`system.research.diet`), or null. */
function languageOf(block, path, lang = contentLang()) {
    for (const key of languageChain(block, lang)) {
        const value = foundry.utils.getProperty(block[key], path);
        if (typeof value === "string" && value.trim()) return key;
    }
    return null;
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
    const chain = languageChain(block);
    if (!chain.length) return;
    const name = localizedItemName(item._source?.name ?? item.name, block, { name: localizedName(item) });
    if (name) item.name = name;
    if (isPlainObject(item.system)) layChain(item.system, chain.map((key) => block[key]?.system));
}

/* -------------------------------------------- */
/*  Line breaks                                 */
/* -------------------------------------------- */

/**
 * The prose fields of an item (`system.<field>`, also inside `system.research` and `system.gameplay`).
 * HTML ones break their lines with <br>; the plain ones (shown as text, where a <br> would read as is) with
 * a real newline.
 */
const HTML_FIELDS = new Set([
    "effect", "referenceEffect", "entry", "dexentry", "behavior", "diet", "care", "caution", "didYouKnow", "etymology"
]);
const PLAIN_FIELDS = new Set(["snippet", "notes", "trigger"]);

const BLOCK_HTML = /<(p|div|ul|ol|li|br|h[1-6]|table|blockquote)[\s>/]/i;

/**
 * A text with its line breaks as <br>. The texts of the compendiums were typed or imported with a literal
 * "\n" (a backslash and an n, often followed by a stray backslash) or with real newlines, which HTML folds
 * into a space: both become <br>. A text that already has block markup (<p>, <br>, <ul>...) keeps the real
 * newlines of its source, which are only layout there.
 * @param {string} text
 * @returns {string}
 */
function normalizeBreaks(text, { html = true } = {}) {
    if (typeof text !== "string" || !text) return text;
    const lineBreak = html ? "<br>" : "\n";
    let out = text;
    if (out.includes("\\")) {
        // A real newline followed by a stray backslash ("...\n\ Text"): the backslash goes.
        out = out.replace(/(\r?\n)[ \t]*\\(?!n)[ \t]*/g, "$1");
        // A literal "\n", with the backslash that sometimes follows it ("\n\ ", "\n\- ").
        out = out.replace(/[ \t]*\\n[ \t]*(?:\\(?!n)[ \t]*)?/g, lineBreak);
    }
    if (!html) return out;
    if (!BLOCK_HTML.test(out.replace(/<br>/g, ""))) out = out.replace(/\r?\n/g, "<br>");
    else if (/\\n/.test(text)) out = out.replace(/(<br>)[ \t]*\r?\n/g, "$1");
    return out;
}

function normalizeSystemTexts(system) {
    if (!isPlainObject(system)) return;
    for (const [key, value] of Object.entries(system)) {
        if (typeof value === "string") {
            if (HTML_FIELDS.has(key)) system[key] = normalizeBreaks(value);
            else if (PLAIN_FIELDS.has(key)) system[key] = normalizeBreaks(value, { html: false });
        }
        else if (isPlainObject(value) && (key === "research" || key === "gameplay")) normalizeSystemTexts(value);
    }
}

/**
 * Called from PTUItem#prepareBaseData, after the language is laid over the item: the line breaks of its
 * texts are <br>, whatever way they were stored.
 * @param {Item} item
 */
function normalizeItemTexts(item) {
    // A species keeps its Pokédex entry and research notes as plain paragraphs (see paragraphsHtml).
    if (item?.type === "species") return;
    normalizeSystemTexts(item?.system);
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
    const chain = languageChain(block);
    if (!chain.length) return flat;
    const out = {};
    const shownName = localizedItemName(item._source?.name, block, { name: localizedName({ flags: { pe: { i18n: block } }, _source: item._source, name: item._source?.name }) });
    const nameLang = chain.find((key) => typeof block[key]?.name === "string" && block[key].name.trim()) ?? chain[0];
    for (const [key, value] of Object.entries(flat)) {
        if (key === "name") {
            // The name was shown localised: a change goes to the language block.
            if (shownName && value !== shownName) {
                if (shownName === block[nameLang]?.name) out[`flags.pe.i18n.${nameLang}.name`] = value;
                else out.name = value; // a suffixed copy: the user rewrote the whole name
            }
            else if (!shownName) out.name = value;
            continue;
        }
        // The text was shown from the first language of the chain that has one: the edit goes back to it.
        const from = key.startsWith("system.") ? languageOf(block, key) : null;
        if (from) {
            const localized = foundry.utils.getProperty(block[from], key);
            if (value !== localized) out[`flags.pe.i18n.${from}.${key}`] = value;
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
    LANGS, NAME_FIELDS, contentLang, languageChain, languageOf, i18nOf, localizedName, allNames, applyContentI18n,
    routeLocalizedUpdate, localizeEntry, normalizeBreaks, normalizeItemTexts, localizePackIndex, namesForUuid, foldText, registerContentI18n
};
