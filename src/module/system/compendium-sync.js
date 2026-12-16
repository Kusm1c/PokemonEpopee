/**
 * Epopee: what a copy of a compendium item takes from its source and what it keeps.
 * Pure functions, tested by scripts/test-compendium-sync.mjs ; the Foundry side is
 * setup/compendium-refresh.js.
 */

/** `system` keys that belong to the copy (its state), not to the compendium entry. */
const KEPT_BY_ALL = ["enabled", "uses", "useCount", "origin", "schema"];
const KEPT_BY_TYPE = {
    item: ["quantity", "category", "heldSlot", "free", "container"],
    move: ["acquisition", "free"],
    ability: ["free"],
    feat: ["free"],
    edge: ["free"]
};

function keptKeys(type) {
    return [...KEPT_BY_ALL, ...(KEPT_BY_TYPE[type] ?? [])];
}

/** The compendium entry an item (source data) was copied from, or null. */
function sourceUuidOf(item) {
    const uuid = item?.flags?.core?.sourceId || item?._stats?.compendiumSource;
    if (typeof uuid !== "string" || !uuid.startsWith("Compendium.")) return null;
    return uuid.replace(/^Compendium\.ptu\./, "Compendium.pe.");
}

/**
 * The compendium's name, with what the copy added to it: the choice made ("(Feu)") and
 * what granted it ("[Pistolet à Fléchettes]").
 */
function mergedName(current, latest) {
    let own = String(current.name ?? "");
    let granter = "";
    if (current.flags?.pe?.grantedBy) {
        const match = own.match(/\s*\[[^\]]*\]$/);
        if (match && !latest.name.endsWith(match[0].trim())) {
            granter = ` ${match[0].trim()}`;
            own = own.slice(0, match.index);
        }
    }
    let choice = "";
    if (Object.keys(current.flags?.pe?.rulesSelections ?? {}).length) {
        const match = own.match(/\s*\([^()]*\)$/);
        if (match && !latest.name.endsWith(match[0].trim())) choice = ` ${match[0].trim()}`;
    }
    return { name: `${latest.name}${choice}${granter}`, granter };
}

/** The compendium's rules, keeping what was chosen or set when the copy was created. */
function mergedRules(current, latest) {
    const seen = {};
    return (latest ?? []).filter(rule => !rule.removeUponCreate).map(rule => {
        const key = String(rule.key);
        const nth = seen[key] = (seen[key] ?? -1) + 1;
        const own = (current ?? []).filter(r => String(r.key) === key)[nth];
        const merged = { ...rule };
        for (const field of ["selection", "flag"]) {
            if (merged[field] === undefined && own?.[field] !== undefined) merged[field] = own[field];
        }
        return merged;
    });
}

/**
 * @param {object} current  source data of the copy
 * @param {object} latest   source data of the compendium entry, already migrated
 * @param {object} options
 * @param {(text: string) => string} options.sluggify
 * @returns {{name: string, img: string, system: object}}
 */
function mergeFromCompendium(current, latest, { sluggify }) {
    const system = { ...latest.system };
    for (const key of keptKeys(current.type)) {
        if (current.system?.[key] !== undefined) system[key] = current.system[key];
    }
    system.rules = mergedRules(current.system?.rules, latest.system?.rules);

    const { name, granter } = mergedName(current, latest);
    if (system.stackSlugs && current.system?.slug) system.slug = current.system.slug;
    // A granted item keeps the slug of what it is, not of its suffixed name.
    else if (granter && !system.slug) system.slug = sluggify(latest.name);
    if ("name" in system) system.name = name;

    // An image of the user's own stays.
    const custom = current.img && !/^\/?(systems|icons)\/|\.svg$/i.test(current.img);
    return { name, img: custom ? current.img : latest.img, system };
}

/** Comparable form: sorted keys, empty values dropped. */
function normal(value) {
    if (Array.isArray(value)) return value.length ? value.map(normal) : undefined;
    if (value && typeof value === "object") {
        const out = {};
        for (const key of Object.keys(value).sort()) {
            const v = normal(value[key]);
            if (v !== undefined) out[key] = v;
        }
        return Object.keys(out).length ? out : undefined;
    }
    return value === null || value === "" ? undefined : value;
}

/** What an update would change: "name", "img" and `system` keys. Empty when up to date. */
function changedFields(current, merged) {
    const same = (a, b) => JSON.stringify(normal(a)) === JSON.stringify(normal(b));
    const fields = ["name", "img"].filter(key => !same(current[key], merged[key]));
    const keys = new Set([...Object.keys(current.system ?? {}), ...Object.keys(merged.system)]);
    for (const key of keys) {
        if (key === "schema" || key === "name") continue;
        if (!same(current.system?.[key], merged.system[key])) fields.push(key);
    }
    return fields;
}

/* -------------------------------------------- */
/*  Texts the players rewrite                    */
/* -------------------------------------------- */

/** What can be rewritten by hand, by column of the preview; every other field is "data". */
const GROUPS = {
    name: ["name"],
    description: ["effect", "snippet", "notes", "entry", "description"],
    img: ["img"]
};
const TEXT_FIELDS = Object.values(GROUPS).flat();
const RANK = { clean: 0, unknown: 1, custom: 2 };

const groupOf = (field) => Object.keys(GROUPS).find(group => GROUPS[group].includes(field)) ?? "data";
const valueOf = (source, field) => (field === "name" || field === "img" ? source[field] : source.system?.[field]);

/** A short hash of a text, blind to line endings and outer spaces. */
function hash(text) {
    const clean = String(text ?? "").replace(/\r\n?/g, "\n").trim();
    let value = 0x811c9dc5;
    for (let i = 0; i < clean.length; i++) value = Math.imul(value ^ clean.charCodeAt(i), 0x01000193);
    return (value >>> 0).toString(36);
}

/** The compendium's texts, kept on a copy (`flags.pe.synced`) to tell later what was rewritten. */
function fingerprint(latest) {
    return Object.fromEntries(TEXT_FIELDS.map(field => [field, hash(valueOf(latest, field))]));
}

/**
 * The columns of the preview for one copy. A text is "clean" (still what the compendium said,
 * so it can follow it), "custom" (rewritten since) or "unknown" (copied before texts were
 * recorded): only "clean" ones, and the values and rules, are ticked.
 * @param {object} current source data of the copy
 * @param {object} latest  source data of the compendium entry
 * @param {object} merged  mergeFromCompendium(current, latest)
 * @param {string[]} fields changedFields(current, merged)
 */
function changeGroups(current, latest, merged, fields) {
    const synced = current.flags?.pe?.synced;
    // "(Feu) [Pyromane]" is the copy's, not a rewritten name.
    const suffix = merged.name.startsWith(latest.name) ? merged.name.slice(latest.name.length) : "";
    const groups = {};
    for (const field of fields) {
        const group = groupOf(field);
        const entry = groups[group] ??= { fields: [], state: "clean" };
        entry.fields.push(field);
        if (group === "data") continue;

        let value = valueOf(current, field);
        if (field === "name" && suffix && value.endsWith(suffix)) value = value.slice(0, -suffix.length);
        let state = "clean";
        if (synced?.[field] !== undefined) state = synced[field] === hash(value) ? "clean" : "custom";
        else if (String(value ?? "").trim()) state = "unknown";
        if (RANK[state] > RANK[entry.state]) entry.state = state;
    }
    for (const [group, entry] of Object.entries(groups)) entry.selected = group === "data" || entry.state === "clean";
    return groups;
}

/**
 * The update of a copy, limited to the columns ticked.
 * @param {Set<string>} selected among "name", "description", "img", "data"
 * @returns {{name: string, img: string, system: object}|null} null when nothing is ticked
 */
function selectedData(current, latest, merged, selected, { sluggify }) {
    if (!selected.size) return null;
    const system = selected.has("data") ? { ...merged.system } : { ...current.system };

    const texts = selected.has("description") ? merged.system : current.system;
    for (const field of GROUPS.description) {
        if (texts?.[field] === undefined) delete system[field];
        else system[field] = texts[field];
    }

    const name = selected.has("name") ? merged.name : current.name;
    if ("name" in system) system.name = name;
    // A renamed copy keeps the slug of what it is: its rules look for it.
    if (selected.has("data") && name !== merged.name && !system.slug) system.slug = sluggify(latest.name);

    return { name, img: selected.has("img") ? merged.img : current.img, system };
}

export { sourceUuidOf, mergeFromCompendium, changedFields, keptKeys, fingerprint, changeGroups, selectedData };
