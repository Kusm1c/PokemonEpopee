/**
 * Epopee: Arme Vivante (Living Weapon). The Capacities of the Pokémon that its Wielder may use.
 *
 * The Pokémon picks up to 3 of its Capacities, Natural or learnt Technical ones: Base, Quality and
 * Complex. How many it has depends on its evolutionary stage (Monorpale 1, Dimoclès 2, Exagide 3), unless
 * the rule says otherwise. All of it is data of a `LivingWeapon` rule on the Aptitude, so that a person
 * can edit it by hand on the item (rules/rule-element/living-weapon.js):
 *
 *     { "key": "LivingWeapon", "slots": null, "moves": {"base": "<slug>", ...}, "wielders": ["Actor.<id>"] }
 *
 * Pure functions, no Foundry dependency: tested by scripts/test-living-weapon.mjs.
 */

/** The three places, in the order they unlock. */
const LIVING_WEAPON_SLOTS = Object.freeze(["base", "quality", "complex"]);

const fold = (text) => String(text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const LIVING_WEAPON_SLUGS = new Set(["arme-vivante", "living-weapon"]);

/** The `key` of the rule that holds the Living Weapon's data. */
const LIVING_WEAPON_RULE = "LivingWeapon";

/** Places of the species whose line is known, whatever the language of its slug. */
const SPECIES_SLOTS = Object.freeze({
    honedge: 1, monorpale: 1,
    doublade: 2, dimocles: 2,
    aegislash: 3, exagide: 3
});

/** Is this the slug of the Living Weapon Aptitude? */
function isLivingWeaponSlug(slug) {
    return LIVING_WEAPON_SLUGS.has(fold(slug));
}

/**
 * How many places a species has: the table above, else its place in its line (first stage 1, second 2,
 * third 3), else 1.
 * @param {{speciesSlug?: string, stageIndex?: number}} species
 * @returns {number} 1 to 3
 */
function slotCount({ speciesSlug, stageIndex } = {}) {
    const slug = fold(speciesSlug);
    const known = Object.keys(SPECIES_SLOTS).find((name) => slug === name || slug.startsWith(`${name}-`));
    if (known) return SPECIES_SLOTS[known];
    if (Number.isInteger(stageIndex) && stageIndex >= 0) return Math.min(LIVING_WEAPON_SLOTS.length, stageIndex + 1);
    return 1;
}

/**
 * How many places the rule gives: its own `slots` (1 to 3) when it sets one, else what the stage gives.
 * @param {{slots?: number|string|null}|null|undefined} data the rule's data
 * @param {number} automatic slotCount() of the species
 * @returns {{count: number, fixed: boolean}} `fixed`: the rule decided it, not the stage
 */
function ruleSlotCount(data, automatic) {
    const wanted = Number(data?.slots);
    if (data?.slots !== null && data?.slots !== undefined && data?.slots !== "" && Number.isInteger(wanted) && wanted >= 1) {
        return { count: Math.min(LIVING_WEAPON_SLOTS.length, wanted), fixed: true };
    }
    return { count: Math.min(LIVING_WEAPON_SLOTS.length, Math.max(1, automatic)), fixed: false };
}

/** The UUIDs of the Wielders: text only, trimmed, once each, in order. */
function cleanWielders(list) {
    const seen = new Set();
    const out = [];
    for (const entry of Array.isArray(list) ? list : []) {
        const uuid = typeof entry === "string" ? entry.trim() : "";
        if (uuid && !seen.has(uuid)) {
            seen.add(uuid);
            out.push(uuid);
        }
    }
    return out;
}

/** The Capacities the rule names, one slug (or null) per place. */
function movesOfRule(data) {
    return Object.fromEntries(LIVING_WEAPON_SLOTS.map((key) => {
        const slug = data?.moves?.[key];
        return [key, typeof slug === "string" && slug.trim() ? slug.trim() : null];
    }));
}

/** Index of the Living Weapon rule among an item's rules, or -1. */
function ruleIndex(rules) {
    return (rules ?? []).findIndex((rule) => rule?.key === LIVING_WEAPON_RULE);
}

/**
 * The item's rules with the Living Weapon rule changed by `patch` (created when the item has none).
 * `patch` fields replace the rule's; the rest of the rule, and every other rule, stay.
 * @returns {object[]} a new array
 */
function patchRules(rules, patch) {
    const list = (rules ?? []).map((rule) => ({ ...rule }));
    const index = ruleIndex(list);
    if (index < 0) list.push({ key: LIVING_WEAPON_RULE, ...patch });
    else list[index] = { ...list[index], ...patch };
    return list;
}

/**
 * The places, with what each holds now.
 *
 * A place holds the move it names only while the Pokémon still has it (`known`): a move that was
 * removed, or that the species change took away, leaves its place empty. A move fills one place at most.
 *
 * @param {object} data
 * @param {number} data.count places of the species
 * @param {Record<string, string|null>} [data.assigned] the stored choice
 * @param {{slug: string}[]} [data.known] the Capacities the Pokémon can pick from
 * @returns {{slots: {key: string, index: number, locked: boolean, slug: string|null, lost: string|null}[], pending: number}}
 *   `lost` is the slug a place still names though the Pokémon no longer has the move.
 */
function resolveSlots({ count, assigned = {}, known = [] }) {
    const available = new Set(known.map((move) => move.slug));
    const used = new Set();

    const slots = LIVING_WEAPON_SLOTS.map((key, index) => {
        const locked = index >= count;
        const named = locked ? null : (assigned?.[key] ?? null);
        const valid = !!named && available.has(named) && !used.has(named);
        if (valid) used.add(named);
        return { key, index, locked, slug: valid ? named : null, lost: named && !valid ? named : null };
    });

    return { slots, pending: slots.filter((slot) => !slot.locked && !slot.slug).length };
}

/** The choice to store in the rule's `moves`: one slug (or null) per place, locked ones empty. */
function slotsToFlag(slots) {
    return Object.fromEntries(LIVING_WEAPON_SLOTS.map((key) => {
        const slot = slots.find((entry) => entry.key === key);
        return [key, slot && !slot.locked ? (slot.slug ?? null) : null];
    }));
}

/**
 * Put a move in a place. A move already in another place leaves it; the move that was in this place goes
 * back to the list. Locked places refuse.
 * @returns {boolean} whether anything changed
 */
function assignSlot(slots, key, slug) {
    const target = slots.find((slot) => slot.key === key);
    if (!target || target.locked || !slug || target.slug === slug) return false;
    for (const slot of slots) if (slot.slug === slug) slot.slug = null;
    target.slug = slug;
    return true;
}

/** The first empty place the Pokémon may use, or null. */
function firstFreeSlot(slots) {
    return slots.find((slot) => !slot.locked && !slot.slug) ?? null;
}

/**
 * The name of a Capacity given to the Wielder: what it comes from, then the Pokémon, as the other
 * automations name what they give ("Acupressure [Pistolet à Fléchettes]").
 * @param {string} moveName the Capacity's own name
 * @param {string} source the Aptitude's name ("Arme Vivante")
 * @param {string} pokemonName the name of the Pokémon that is the weapon ("Balmung")
 */
function wielderMoveName(moveName, source, pokemonName) {
    return `${moveName} [${source} - ${pokemonName}]`;
}

/** A short hash of a text. */
function hash(text) {
    let value = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
    return (value >>> 0).toString(36);
}

/** JSON with sorted keys, so that two equal objects give the same text. */
function stableStringify(value) {
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
    if (value && typeof value === "object") {
        return `{${Object.keys(value).sort().filter((key) => value[key] !== undefined)
            .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
    }
    return JSON.stringify(value) ?? "null";
}

/**
 * What identifies the content of a copy: if the Pokémon's Capacity changes, so does this. Compared with
 * the one stored on the copy to know that it must follow.
 * @param {object} content what the copy takes from the Capacity (name, image, data, flags)
 */
function signatureOf(content) {
    return hash(stableStringify(content));
}

/**
 * What to do on the Wielder so that it holds exactly the Capacities of the Living Weapon.
 *
 * `desired` and `existing` are matched on place and Capacity. A copy that no longer matches goes (the
 * Capacity was changed or removed, or the Wielder is no longer this actor: pass an empty `desired`); one
 * that matches but whose content differs (`signature`: the Pokémon's Capacity was edited) is refreshed;
 * one that only carries an old name (the Pokémon was renamed) is renamed; a missing one is created.
 *
 * @param {{slot: string, slug: string, name: string, signature?: string}[]} desired
 * @param {{id: string, slot: string, slug: string, name: string, signature?: string}[]} existing copies already on the actor
 * @returns {{create: object[], remove: string[], rename: {id: string, name: string}[], refresh: {id: string, want: object}[]}}
 */
function planSync(desired, existing) {
    const create = [];
    const rename = [];
    const refresh = [];
    const kept = new Set();

    for (const want of desired) {
        const have = existing.find((entry) => !kept.has(entry.id) && entry.slot === want.slot && entry.slug === want.slug);
        if (!have) {
            create.push(want);
            continue;
        }
        kept.add(have.id);
        if (want.signature !== undefined && have.signature !== want.signature) refresh.push({ id: have.id, want });
        else if (have.name !== want.name) rename.push({ id: have.id, name: want.name });
    }

    return { create, rename, refresh, remove: existing.filter((entry) => !kept.has(entry.id)).map((entry) => entry.id) };
}

export {
    LIVING_WEAPON_SLOTS, LIVING_WEAPON_RULE, isLivingWeaponSlug, slotCount, ruleSlotCount, cleanWielders, movesOfRule,
    ruleIndex, patchRules, resolveSlots, slotsToFlag, assignSlot, firstFreeSlot, wielderMoveName, signatureOf, planSync
};
