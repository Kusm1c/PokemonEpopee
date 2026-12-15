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

export { sourceUuidOf, mergeFromCompendium, changedFields, keptKeys };
