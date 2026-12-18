/**
 * Keywords in any language.
 *
 * Keywords are free text, so a compendium tagged in French ("À distance") and one tagged
 * in English ("Ranged") used to be two different keywords to the code. Each keyword the
 * code cares about now has a key under `PTU.Epopee.Keywords` in the locale files, and
 * every string listed for it - in **every** language the system ships, not only the
 * player's - counts as that keyword:
 *
 *     en.json  "ranged-launching-distance": "Ranged"
 *     fr.json  "ranged-launching-distance": "À distance"
 *
 * A value may list several spellings separated by "|" ("Modéré|Modere"). Matching ignores
 * case, accents and spacing. To make the code recognise a new spelling, add it there.
 */

const KEYWORDS_PATH = "PTU.Epopee.Keywords";

/**
 * The tags of a move (its ranges, keywords, frequencies and contest words) are read the
 * same way: every word of `PTU.Epopee.MoveTags`, in every language, stands for its key.
 * "Onde" is "burst", "Ruée" is "dash", "À volonté" is "at-will". See ./tags.js.
 */
const TAGS_PATH = "PTU.Epopee.MoveTags";

/** normalised text -> keyword key */
const aliases = new Map();

/** kind -> (normalised text -> key), for the words of TAGS_PATH */
const tagAliases = { Tag: new Map(), Frequency: new Map(), Contest: new Map(), Appeal: new Map() };

/** "À  Distance" -> "a-distance" */
function normalizeKeyword(text) {
    return String(text ?? "")
        .normalize("NFD").replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function addAliases(table) {
    if (!table || typeof table !== "object") return;
    for (const [key, text] of Object.entries(table)) {
        aliases.set(normalizeKeyword(key), key);
        for (const spelling of String(text ?? "").split("|")) {
            const normalized = normalizeKeyword(spelling);
            // "tradFR" is the translators' placeholder, not a spelling.
            if (normalized && normalized !== "tradfr") aliases.set(normalized, key);
        }
    }
}

/** @param {object} table the `PTU.Epopee.MoveTags` of one language */
function addTagAliases(table) {
    if (!table || typeof table !== "object") return;
    for (const [group, words] of Object.entries(table)) {
        // Ranges and keywords share their words: both are tags of the same list.
        const map = tagAliases[group === "Range" || group === "Keyword" ? "Tag" : group];
        if (!map || typeof words !== "object") continue;
        for (const [key, text] of Object.entries(words)) {
            map.set(normalizeKeyword(key), key);
            const normalized = normalizeKeyword(text);
            if (normalized) map.set(normalized, key);
        }
    }
    // A keyword written in either language also counts for the code (roll options).
    addAliases(table.Keyword);
}

/**
 * Build the table from every language file. The loaded translations go in at once, the
 * other languages as soon as they are fetched.
 */
async function loadKeywordAliases() {
    // Tag words first: where a spelling is listed in both, the keyword table wins.
    const load = (translations) => {
        addTagAliases(foundry.utils.getProperty(translations, TAGS_PATH));
        addAliases(foundry.utils.getProperty(translations, KEYWORDS_PATH));
    };
    load(game.i18n._fallback ?? {});
    load(game.i18n.translations ?? {});

    for (const language of game.system.languages ?? []) {
        try {
            // Foundry already gives the path from the data root in recent versions.
            const path = language.path.startsWith("systems/") ? language.path : `systems/${game.system.id}/${language.path}`;
            const response = await fetch(path);
            if (!response.ok) continue;
            load(await response.json());
        } catch (error) {
            console.warn(`PokemonEpopee | Could not read keywords from ${language.path}`, error);
        }
    }
}

/**
 * The keyword key a piece of text stands for, or null when it is no listed keyword.
 * @param {string} text
 * @returns {string|null}
 */
function keywordKey(text) {
    return aliases.get(normalizeKeyword(text)) ?? null;
}

/**
 * The key a tag word stands for, in whatever language it is written.
 * @param {"Tag"|"Frequency"|"Contest"|"Appeal"} kind
 * @param {string} text
 * @returns {string|null}
 */
function tagWordKey(kind, text) {
    return tagAliases[kind]?.get(normalizeKeyword(text)) ?? null;
}

/**
 * Whether a keyword list contains `key`, in any of its spellings. The key itself always
 * matches, so this also works before the tables are loaded.
 * @param {string[]} keywords
 * @param {string} key
 */
function hasKeyword(keywords, key) {
    if (!Array.isArray(keywords)) return false;
    const wanted = normalizeKeyword(key);
    return keywords.some((k) => keywordKey(k) === key || normalizeKeyword(k) === wanted);
}

export { KEYWORDS_PATH, TAGS_PATH, normalizeKeyword, addAliases, addTagAliases, loadKeywordAliases, keywordKey, tagWordKey, hasKeyword };
