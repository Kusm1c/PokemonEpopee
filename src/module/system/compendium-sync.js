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

/* -------------------------------------------- */
/*  Variants made by a choice or a grant         */
/* -------------------------------------------- */

const isChoiceSet = (rule) => /(^|\.)ChoiceSet$/.test(String(rule?.key));

/**
 * Fields a rule holds that belong to the copy, not to the compendium: what a person or the game wrote there
 * (the Capacities and Wielders of an Arme Vivante). An update keeps them.
 */
const OWN_FIELDS = { LivingWeapon: ["slots", "moves", "wielders"], MoveVariant: ["selection"] };
const hasValue = (value) => value !== undefined && value !== null && value !== "";

/** The rules of the copy that was chosen or set when it was created, matched to the compendium's. */
function ownRule(current, rule, nth) {
    const same = (current ?? []).filter(r => String(r.key) === String(rule.key));
    // Several choices: by their flag when both name it, else in order.
    return (rule.flag && same.find(r => r.flag === rule.flag)) || same[nth];
}

/**
 * The compendium's rules, keeping what was chosen or set when the copy was created: the
 * choice, its flag and roll option, a rule switched off.
 * @param {object[]} current  the copy's rules
 * @param {object[]} latest   the compendium's rules
 * @param {object} [selections] `flags.pe.rulesSelections`, when the rule lost its choice
 * @param {{restore?: boolean}} [options] restore: a rule switched off by hand is switched on again
 */
function mergedRules(current, latest, selections = {}, { restore = false } = {}) {
    const seen = {};
    return (latest ?? []).filter(rule => !rule.removeUponCreate).map(rule => {
        const key = String(rule.key);
        const nth = seen[key] = (seen[key] ?? -1) + 1;
        const own = ownRule(current, rule, nth);
        const merged = { ...rule };
        for (const field of ["selection", "flag"]) {
            if (merged[field] === undefined && own?.[field] !== undefined) merged[field] = own[field];
        }
        if (isChoiceSet(merged) && !hasValue(merged.selection) && hasValue(selections[merged.flag])) {
            merged.selection = selections[merged.flag];
        }
        // "skill-enhancement" became "skill-enhancement:<choice>" when the choice was made.
        if (merged.rollOption && String(own?.rollOption ?? "").startsWith(`${merged.rollOption}:`)) {
            merged.rollOption = own.rollOption;
        }
        for (const field of OWN_FIELDS[key] ?? []) {
            if (own?.[field] !== undefined) merged[field] = own[field];
        }
        if (!restore && own?.ignored && (!hasValue(merged.selection) || key === "MoveVariant")) merged.ignored = true;
        return merged;
    });
}

/** A choice the compendium now asks for and the copy cannot answer: the item must be re-added. */
function brokenChoice(rules) {
    return (rules ?? []).filter(isChoiceSet).some(rule => {
        if (rule.ignored) return false;
        if (!hasValue(rule.selection)) return !rule.allowNoSelection;
        // Another list (a path, a query), or an entry dropped on the prompt: nothing to check.
        if (!Array.isArray(rule.choices) || rule.allowedDrops) return false;
        const values = rule.choices.map(c => c.value);
        return !values.includes(rule.selection) && !values.some(v => String(v).includes("{"));
    });
}

/** "(Feu) (Eau)" for the labels of the choices made, without doubling. */
function choiceSuffix(base, labels) {
    let suffix = "";
    for (const label of labels) {
        const part = ` (${label})`;
        if (!`${base}${suffix}`.toLowerCase().endsWith(part.toLowerCase())) suffix += part;
    }
    return suffix;
}

const sameName = (a, b) => String(a ?? "").normalize("NFC").trim().toLowerCase() === String(b ?? "").normalize("NFC").trim().toLowerCase();

/**
 * The compendium's name, with what the copy added to it: the choices made ("(Feu)") and
 * what granted it ("[Pistolet à Fléchettes]").
 * @param {object[]} rules the merged rules
 * @param {string[]|null} [choiceLabels] the choices' labels; null to keep those the name has
 * @param {string|null} [granterName] name of the item whose rule granted this one
 */
function mergedName(current, latest, rules, { choiceLabels = null, granterName = null } = {}) {
    let own = String(current.name ?? "");
    let granter = "";
    if (current.flags?.pe?.grantedBy) {
        const match = own.match(/\s*\[[^\]]*\]$/);
        if (match && !latest.name.endsWith(match[0].trim())) {
            granter = ` ${match[0].trim()}`;
            own = own.slice(0, match.index);
        } else if (!match && granterName && !sameName(granterName, latest.name)) {
            granter = ` [${granterName}]`;
        }
    }

    let choice = "";
    const chosen = rules.some(r => isChoiceSet(r) && hasValue(r.selection) && r.adjustName !== false)
        || Object.keys(current.flags?.pe?.rulesSelections ?? {}).length > 0;
    if (chosen && choiceLabels?.length) choice = choiceSuffix(latest.name, choiceLabels);
    else if (chosen) {
        const match = own.match(/(\s*\([^()]*\))+$/);
        if (match && !latest.name.endsWith(match[0].trim())) choice = ` ${match[0].trim()}`;
    }
    return { name: `${latest.name}${choice}${granter}`, granter };
}

/**
 * @param {object} current  source data of the copy
 * @param {object} latest   source data of the compendium entry, already migrated (and with the
 *                          granter's `overwrites`, if a rule granted the copy)
 * @param {object} options
 * @param {(text: string) => string} options.sluggify
 * @param {string[]|null} [options.choiceLabels] see mergedName
 * @param {string|null} [options.granterName]
 * @returns {{name: string, img: string, system: object}}
 */
function mergeFromCompendium(current, latest, { sluggify, choiceLabels, granterName }) {
    const system = { ...latest.system };
    for (const key of keptKeys(current.type)) {
        if (current.system?.[key] !== undefined) system[key] = current.system[key];
    }
    system.rules = mergedRules(current.system?.rules, latest.system?.rules, current.flags?.pe?.rulesSelections);

    const { name, granter } = mergedName(current, latest, system.rules, { choiceLabels, granterName });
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
GROUPS.rules = ["rules"];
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

/**
 * What the rules say, whatever was chosen when the copy was made: two copies with the same key have
 * the same automation. A rule written, edited or removed by hand changes it.
 */
function rulesKey(rules) {
    return JSON.stringify(normal((rules ?? []).filter(rule => !rule?.removeUponCreate).map(rule => {
        const { selection, flag, rollOption, ignored, label, ...rest } = rule ?? {};
        for (const field of OWN_FIELDS[rest.key] ?? []) delete rest[field];
        return rest;
    })) ?? []);
}

/** The compendium's texts, kept on a copy (`flags.pe.synced`) to tell later what was rewritten. */
function fingerprint(latest) {
    return { ...Object.fromEntries(TEXT_FIELDS.map(field => [field, hash(valueOf(latest, field))])), rules: hash(rulesKey(latest.system?.rules)) };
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
        if (group === "rules") {
            // Automations edited by hand are the copy's own: proposed, not ticked.
            const own = rulesKey(current.system?.rules);
            if (own !== rulesKey(latest.system?.rules)) entry.state = synced?.rules === undefined ? "unknown" : synced.rules === hash(own) ? "clean" : "custom";
            continue;
        }

        let value = valueOf(current, field);
        if (field === "name" && suffix && value.toLowerCase().endsWith(suffix.toLowerCase())) value = value.slice(0, -suffix.length);
        let state = "clean";
        // The compendium's own words are not a rewriting (a variant that lost its suffix).
        if (value === valueOf(latest, field)) state = "clean";
        else if (synced?.[field] !== undefined) state = synced[field] === hash(value) ? "clean" : "custom";
        else if (String(value ?? "").trim()) state = "unknown";
        if (RANK[state] > RANK[entry.state]) entry.state = state;
    }
    if (groups.rules && brokenChoice(merged.system.rules)) groups.rules.state = "choice";
    for (const [group, entry] of Object.entries(groups)) {
        // Rules never recorded are taken as untouched, as they always were ; a text is not.
        entry.selected = group === "data" ? true : group === "rules" ? ["clean", "unknown"].includes(entry.state) : entry.state === "clean";
    }
    return groups;
}

/**
 * The update of a copy, limited to the columns ticked.
 * @param {Set<string>} selected among "name", "description", "img", "data", "rules"
 * @returns {{name: string, img: string, system: object}|null} null when nothing is ticked
 */
function selectedData(current, latest, merged, selected, { sluggify }) {
    if (!selected.size) return null;
    const system = selected.has("data") ? { ...merged.system } : { ...current.system };

    const rules = selected.has("rules") ? merged.system.rules : current.system?.rules;
    if (rules !== undefined) system.rules = rules;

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

export { sourceUuidOf, mergeFromCompendium, mergedRules, changedFields, keptKeys, fingerprint, rulesKey, hash, changeGroups, selectedData };
