/**
 * Epopee: Arme Vivante (Living Weapon), the part that reads and writes the actors.
 * The places and their rules are in living-weapon-slots.js.
 *
 * What the Pokémon has to choose is derived each time from its Capacities, never stored as "to do":
 * a capture, an evolution, a move removed or a Capacity given by hand all end the same way, with a
 * place that names no move the Pokémon has. The sheet tags the Aptitude, and the window opens by
 * itself on capture, evolution and when a chosen Capacity is removed (scripts/hooks/living-weapon.js).
 *
 * The Wielder (a character, picked in the window) holds a copy of each chosen Capacity, named
 * "<Capacity> [Arme Vivante - <Pokémon>]" and marked `flags.pe.livingWeaponFrom`. The copies are
 * rebuilt from the Pokémon each time (`syncLivingWeapon`), by the GM's client when it is connected:
 * a player may only observe the Wielder, and could not write on it.
 */
import { splitClassMoves } from "../class-moves.js";
import { speciesStages } from "./species-helpers.js";
import { promptUserFor, queryUser, LIVING_WEAPON, LIVING_WEAPON_SYNC } from "../../system/prompts.js";
import { localize } from "../../i18n.js";
import {
    isLivingWeaponSlug, slotCount, resolveSlots, slotsToFlag, assignSlot, firstFreeSlot, wielderMoveName, planSync
} from "./living-weapon-slots.js";

/** The Living Weapon Aptitude of a Pokémon, or null. */
function livingWeaponItem(actor) {
    return actor?.itemTypes?.capability?.find((item) => isLivingWeaponSlug(item.slug)) ?? null;
}

/** The Capacities a place can hold: the Natural and Technical ones, not those a Class Trait gives. */
function eligibleMoves(actor) {
    const ordinary = splitClassMoves(actor.itemTypes.move ?? [], (id) => actor.items.get(id)).ordinary;
    return ordinary
        .filter((move) => !move.system?.isStruggle)
        .map((move) => ({
            id: move.id,
            slug: move.slug,
            name: move.name,
            img: move.img,
            technical: move.system?.acquisition === "technical"
        }));
}

/**
 * Where the Living Weapon stands for this Pokémon.
 * @returns {null|{item: object, species: object, stages: object[], count: number, moves: object[], slots: object[], pending: number}}
 *   null when it has no Living Weapon Aptitude
 */
function livingWeaponState(actor) {
    if (actor?.type !== "pokemon") return null;
    const item = livingWeaponItem(actor);
    const species = actor.species;
    if (!item || !species) return null;

    const stages = speciesStages(species);
    const count = slotCount({
        speciesSlug: species.slug,
        stageIndex: stages.findIndex((stage) => stage.slug === species.slug)
    });
    const moves = eligibleMoves(actor);
    const { slots, pending } = resolveSlots({ count, assigned: item.flags?.pe?.livingWeapon, known: moves });
    return { item, species, stages, count, moves, slots, pending };
}

/** Places left to fill. A wild Pokémon has no Wielder: nothing is asked of it. */
function livingWeaponPending(actor) {
    if (actor?.isWild) return 0;
    return livingWeaponState(actor)?.pending ?? 0;
}

/** The Wielder stored on the Aptitude (a character), or null. */
function livingWeaponWielder(item) {
    const uuid = item?.flags?.pe?.livingWeaponWielder;
    if (!uuid) return null;
    try { return fromUuidSync(uuid, { strict: false }) ?? null; }
    catch { return null; }
}

/**
 * The characters this user may name as the Wielder: those they own or at least observe. A GM sees them
 * all, and gives a player a character to wield with by letting them observe it. The Wielder already
 * chosen stays in the list.
 * @returns {{value: string, label: string}[]}
 */
function livingWeaponWielderChoices(item, user = game.user) {
    const current = livingWeaponWielder(item);
    const actors = game.actors.filter((actor) => actor.type === "character"
        && (actor === current || actor.testUserPermission(user, "OBSERVER")));
    if (current && !actors.includes(current)) actors.push(current);
    return actors
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((actor) => ({ value: actor.uuid, label: actor.name }));
}

/**
 * Keep the choice on the Aptitude, and give the Capacities to the Wielder.
 * @param {object[]} slots as resolveSlots gives them
 * @param {{wielder?: string|null}} [options] the Wielder's UUID; left as it is when not given
 */
async function saveLivingWeapon(actor, slots, { wielder } = {}) {
    const item = livingWeaponItem(actor);
    if (!item) return false;
    const update = { "flags.pe.livingWeapon": slotsToFlag(slots) };
    if (wielder !== undefined) update["flags.pe.livingWeaponWielder"] = wielder || null;
    await item.update(update);
    await requestLivingWeaponSync(actor.uuid);
    return true;
}

/**
 * A Capacity of the sheet dropped on the Aptitude: it takes the first free place. With none free, the
 * window opens so that the player picks which one it replaces.
 */
async function assignLivingWeaponMove(actor, move) {
    const state = livingWeaponState(actor);
    if (!state) return false;

    const entry = state.moves.find((candidate) => candidate.id === move.id);
    if (!entry) {
        ui.notifications.warn(localize("PTU.Epopee.LivingWeapon.NotEligible", { move: move.name }));
        return false;
    }
    if (state.slots.some((slot) => slot.slug === entry.slug)) return false;

    const free = firstFreeSlot(state.slots);
    if (!free) {
        await openLivingWeapon(actor);
        return false;
    }
    assignSlot(state.slots, free.key, entry.slug);
    return saveLivingWeapon(actor, state.slots);
}

/** The copy of a Pokémon's Capacity that the Wielder holds. */
function wielderCopy(pokemon, move, slot, name) {
    const source = move.toObject();
    delete source._id;
    source.name = name;
    // Pinned, so that rules and roll options keyed on the slug do not follow the new name.
    source.system.slug ||= move.slug;

    const pe = { ...(source.flags?.pe ?? {}) };
    // What granted it belongs to the Pokémon; the copy is granted by nothing on the Wielder.
    delete pe.grantedBy;
    delete pe.itemGrants;
    pe.livingWeaponFrom = { pokemon: pokemon.uuid, slot, slug: move.slug };
    source.flags = { ...(source.flags ?? {}), pe };
    return source;
}

/**
 * Make the Wielder hold exactly the Capacities of this Pokémon's Living Weapon, and nobody else:
 * copies made for a previous Wielder, for a place that changed or for a Pokémon that is gone leave.
 *
 * Reads everything from the Pokémon, so it can run again at any time, and on any client that may
 * write on the actors it touches.
 * @param {string} pokemonUuid
 */
async function syncLivingWeapon(pokemonUuid) {
    // Null once the Pokémon is deleted: nothing is wanted any more.
    const pokemon = await fromUuid(pokemonUuid).catch(() => null);
    const state = pokemon ? livingWeaponState(pokemon) : null;
    const wielder = state ? livingWeaponWielder(state.item) : null;

    const desired = [];
    if (state && wielder) {
        const source = state.item.baseName;
        for (const slot of state.slots) {
            const move = slot.slug && pokemon.itemTypes.move.find((candidate) => candidate.slug === slot.slug);
            if (!move) continue;
            desired.push({ slot: slot.key, slug: slot.slug, move, name: wielderMoveName(move._source?.name ?? move.name, source, pokemon.name) });
        }
    }

    for (const actor of game.actors.filter((entry) => entry.type === "character")) {
        const existing = actor.itemTypes.move
            .filter((move) => move.flags?.pe?.livingWeaponFrom?.pokemon === pokemonUuid)
            .map((move) => ({ id: move.id, slot: move.flags.pe.livingWeaponFrom.slot, slug: move.flags.pe.livingWeaponFrom.slug, name: move._source?.name ?? move.name }));
        const mine = wielder && actor.uuid === wielder.uuid;
        const plan = planSync(mine ? desired : [], existing);
        if (!plan.create.length && !plan.remove.length && !plan.rename.length) continue;

        try {
            if (plan.remove.length) await actor.deleteEmbeddedDocuments("Item", plan.remove);
            if (plan.rename.length) await actor.updateEmbeddedDocuments("Item", plan.rename.map(({ id, name }) => ({ _id: id, name })));
            if (plan.create.length) {
                await actor.createEmbeddedDocuments("Item", plan.create.map((want) => wielderCopy(pokemon, want.move, want.slot, want.name)));
            }
        }
        catch (error) {
            console.error(`PokemonEpopee | Living Weapon: ${actor.name} could not be updated.`, error);
            ui.notifications.warn(localize("PTU.Epopee.LivingWeapon.SyncDenied", { name: actor.name }));
        }
    }
}

/** `syncLivingWeapon`, on the GM's client when one is connected: a player may only observe the Wielder. */
async function requestLivingWeaponSync(pokemonUuid) {
    await queryUser(game.users.activeGM, LIVING_WEAPON_SYNC, { pokemonUuid }, () => syncLivingWeapon(pokemonUuid));
}

/** Open the choice window on this client. */
async function openLivingWeapon(actor) {
    // Loaded on demand: the window pulls in the application classes.
    const { LivingWeaponForm } = await import("../../apps/living-weapon-form/index.js");
    return LivingWeaponForm.open(actor);
}

/**
 * Open the choice window for whoever should see it (the owning player, else the GM), when a place
 * is empty.
 */
async function promptLivingWeapon(actor) {
    if (!livingWeaponPending(actor)) return;
    await queryUser(promptUserFor(actor), LIVING_WEAPON, { actorUuid: actor.uuid }, () => openLivingWeapon(actor));
}

const timers = new Map();

/**
 * Once the Pokémon has settled, once per Pokémon: give the Wielder what the places hold now, then ask
 * for the places left empty. An evolution removes and adds several Capacities in a row, and both should
 * read the result.
 */
function scheduleLivingWeaponCheck(actor, delay = 600) {
    if (!actor?.uuid) return;
    clearTimeout(timers.get(actor.uuid));
    timers.set(actor.uuid, setTimeout(async () => {
        timers.delete(actor.uuid);
        try {
            await requestLivingWeaponSync(actor.uuid);
            await promptLivingWeapon(actor);
        }
        catch (error) {
            console.error("PokemonEpopee | Living Weapon check failed:", error);
        }
    }, delay));
}

export {
    livingWeaponItem, eligibleMoves, livingWeaponState, livingWeaponPending, livingWeaponWielder,
    livingWeaponWielderChoices, saveLivingWeapon, assignLivingWeaponMove, syncLivingWeapon,
    requestLivingWeaponSync, openLivingWeapon, promptLivingWeapon, scheduleLivingWeaponCheck
};
