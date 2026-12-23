/**
 * Epopee: Arme Vivante (Living Weapon). The Capacities of the Pokémon that its Wielder may use.
 *
 * The Pokémon picks up to 3 of its Capacities, Natural or learnt Technical ones: Base, Quality and
 * Complex. How many it has depends on its species (Monorpale 1, Dimoclès 2, Exagide 3). The choice is
 * kept on the Aptitude item, as the slug of each move: `flags.pe.livingWeapon = {base, quality, complex}`.
 *
 * Pure functions, no Foundry dependency: tested by scripts/test-living-weapon.mjs.
 */

/** The three places, in the order they unlock. */
const LIVING_WEAPON_SLOTS = Object.freeze(["base", "quality", "complex"]);

const fold = (text) => String(text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const LIVING_WEAPON_SLUGS = new Set(["arme-vivante", "living-weapon"]);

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

/** The choice to store for these places: one slug (or null) per place, locked ones empty. */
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

/**
 * What to do on the Wielder so that it holds exactly the Capacities of the Living Weapon.
 *
 * `desired` and `existing` are matched on place and Capacity. A copy that no longer matches goes (the
 * Capacity was changed or removed, or the Wielder is no longer this actor: pass an empty `desired`); one
 * that matches but carries an old name (the Pokémon was renamed) is renamed; a missing one is created.
 *
 * @param {{slot: string, slug: string, name: string}[]} desired
 * @param {{id: string, slot: string, slug: string, name: string}[]} existing copies already on the actor
 * @returns {{create: object[], remove: string[], rename: {id: string, name: string}[]}}
 */
function planSync(desired, existing) {
    const create = [];
    const rename = [];
    const kept = new Set();

    for (const want of desired) {
        const have = existing.find((entry) => !kept.has(entry.id) && entry.slot === want.slot && entry.slug === want.slug);
        if (!have) {
            create.push(want);
            continue;
        }
        kept.add(have.id);
        if (have.name !== want.name) rename.push({ id: have.id, name: want.name });
    }

    return { create, rename, remove: existing.filter((entry) => !kept.has(entry.id)).map((entry) => entry.id) };
}

export {
    LIVING_WEAPON_SLOTS, isLivingWeaponSlug, slotCount, resolveSlots, slotsToFlag, assignSlot, firstFreeSlot,
    wielderMoveName, planSync
};
