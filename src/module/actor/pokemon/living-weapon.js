/**
 * Epopee: Arme Vivante (Living Weapon), the part that reads and writes the actors.
 * The places and their rules are in living-weapon-slots.js.
 *
 * Everything the Aptitude does is data of its `LivingWeapon` rule (rules/rule-element/living-weapon.js):
 * the places, the Capacities chosen and the Wielders. A person edits it by hand on the item; the window
 * that picks the Capacities writes the same fields. An Aptitude that has no such rule yet (a copy made
 * before it existed) behaves as one with an empty rule, and gets it on its first change.
 *
 * What the Pokémon has to choose is derived each time from its Capacities, never stored as "to do":
 * a capture, an evolution, a move removed or a Capacity given by hand all end the same way, with a
 * place that names no move the Pokémon has. The sheet tags the Aptitude, and the window opens by
 * itself on capture, evolution and when a chosen Capacity is removed (scripts/hooks/living-weapon.js).
 *
 * Each Wielder (a character, any number) holds a copy of each chosen Capacity, named
 * "<Capacity> [Arme Vivante - <Pokémon>]" and marked `flags.pe.livingWeaponFrom`. The copies are
 * rebuilt from the Pokémon each time (`syncLivingWeapon`), and follow it when its Capacity is edited:
 * by the GM's client when it is connected, a player may only observe the Wielder, and could not write on it.
 */
import { splitClassMoves } from "../class-moves.js";
import { speciesStages, entryName } from "./species-helpers.js";
import { promptUserFor, queryUser, LIVING_WEAPON, LIVING_WEAPON_SYNC } from "../../system/prompts.js";
import { localize } from "../../i18n.js";
import { keptKeys } from "../../system/compendium-sync.js";
import {
    isLivingWeaponSlug, slotCount, ruleSlotCount, cleanWielders, movesOfRule, ruleIndex, patchRules, resolveSlots,
    slotsToFlag, assignSlot, firstFreeSlot, wielderMoveName, signatureOf, planSync
} from "./living-weapon-slots.js";

/** The Living Weapon Aptitude of a Pokémon (it has the rule, or the slug of Arme Vivante), or null. */
function livingWeaponItem(actor) {
    const capabilities = actor?.itemTypes?.capability ?? [];
    return capabilities.find((item) => ruleIndex(item.system?.rules) >= 0)
        ?? capabilities.find((item) => isLivingWeaponSlug(item.slug))
        ?? null;
}

/**
 * The data of the Aptitude's rule: what it gives, to whom. Empty when it has none yet.
 * @returns {{slots: number|null, moves: Record<string, string|null>, wielders: string[], active: boolean}}
 *   `active` false when the item is disabled: nothing is given then
 */
function livingWeaponData(item) {
    const rules = item?.system?.rules ?? [];
    const rule = rules[ruleIndex(rules)] ?? {};
    return {
        slots: rule.slots ?? null,
        moves: movesOfRule(rule),
        wielders: cleanWielders(rule.wielders),
        active: item?.enabled !== false && !rule.ignored
    };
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
 * @returns {null|{item: object, data: object, species: object, stages: object[], count: number, fixed: boolean, moves: object[], slots: object[], pending: number}}
 *   `fixed`: the number of places is set by the rule, not by the stage
 *   null when it has no Living Weapon Aptitude
 */
function livingWeaponState(actor) {
    if (actor?.type !== "pokemon") return null;
    const item = livingWeaponItem(actor);
    const species = actor.species;
    if (!item || !species) return null;

    const stages = speciesStages(species);
    const data = livingWeaponData(item);
    const { count, fixed } = ruleSlotCount(data, slotCount({
        speciesSlug: species.slug,
        stageIndex: stages.findIndex((stage) => stage.slug === species.slug)
    }));
    const moves = eligibleMoves(actor);
    const { slots, pending } = resolveSlots({ count, assigned: data.moves, known: moves });
    return { item, data, species, stages, count, fixed, moves, slots, pending };
}

/** Places left to fill. A wild Pokémon has no Wielder: nothing is asked of it. */
function livingWeaponPending(actor) {
    if (actor?.isWild) return 0;
    return livingWeaponState(actor)?.pending ?? 0;
}

/** Why a place is locked: the stage that opens it, the rule that limits it, or the species that lacks it. */
function livingWeaponLockReason(state, slot) {
    if (!slot.locked) return "";
    if (state.fixed) return localize("PTU.Epopee.LivingWeapon.LockedRule");
    return state.stages[slot.index]
        ? localize("PTU.Epopee.LivingWeapon.LockedFrom", { name: entryName(state.stages[slot.index]) })
        : localize("PTU.Epopee.LivingWeapon.LockedSpecies", { name: state.species.name });
}

/**
 * What the Aptitude shows under its description once unfolded: its Wielders and the Capacities it gives,
 * as links to open their sheets (enriched by the caller: `@UUID[...]`).
 * @returns {string} HTML, empty when this is not a Pokémon's Living Weapon
 */
function livingWeaponSummaryHtml(item) {
    const state = item?.actor?.type === "pokemon" ? livingWeaponState(item.actor) : null;
    if (!state) return "";
    const escape = (text) => foundry.utils.escapeHTML(String(text ?? ""));
    const link = (uuid, name) => `@UUID[${uuid}]{${String(name ?? "").replace(/[{}\]]/g, "")}}`;
    const key = (name) => `PTU.Epopee.LivingWeapon.${name}`;

    const wielders = livingWeaponWielders(item).map(({ uuid, actor }) => actor
        ? link(actor.uuid, actor.name)
        : `<span class="pe-muted">${escape(uuid)}</span>`);

    const rows = state.slots.map((slot) => {
        const label = escape(localize(key(`Slot.${slot.key}`)));
        const move = slot.slug && state.item.parent.itemTypes.move.find((candidate) => candidate.slug === slot.slug);
        let text;
        if (slot.locked) text = `<span class="pe-muted">${escape(livingWeaponLockReason(state, slot))}</span>`;
        else if (move) text = link(move.uuid, move.name);
        else text = `<span class="pe-pending-tag">${escape(localize(key("Tag")))}</span>`;
        return `<li><b>${label}</b> : ${text}</li>`;
    });

    return `<hr><div class="pe-living-weapon-summary">`
        + `<p><b>${escape(localize(key("Wielders")))}</b> : ${wielders.length ? wielders.join(", ") : `<span class="pe-muted">${escape(localize(key("NoWielder")))}</span>`}</p>`
        + `<p class="mb-0"><b>${escape(localize(key("Capacities")))}</b></p><ul class="mt-0">${rows.join("")}</ul></div>`;
}

/** The Wielders written in the rule, as documents (null for one that cannot be found). */
function livingWeaponWielders(item) {
    return livingWeaponData(item).wielders.map((uuid) => {
        let actor = null;
        try { actor = fromUuidSync(uuid, { strict: false }) ?? null; }
        catch { actor = null; }
        return { uuid, actor };
    });
}

/**
 * The characters this user may add as Wielder: those they own or at least observe, and that are not one
 * yet. A GM sees them all, and gives a player a character to wield with by letting them observe it.
 * @returns {{value: string, label: string}[]}
 */
function livingWeaponWielderChoices(item, user = game.user) {
    const already = new Set(livingWeaponData(item).wielders);
    return game.actors
        .filter((actor) => actor.type === "character" && !already.has(actor.uuid) && actor.testUserPermission(user, "OBSERVER"))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((actor) => ({ value: actor.uuid, label: actor.name }));
}

/**
 * Change the rule's data on the Aptitude: the one place the Living Weapon is stored. The item update is
 * what the hooks watch to give the Wielders their copies.
 * @param {object} patch fields of the rule: `moves`, `wielders`, `slots`
 */
async function writeLivingWeapon(item, patch) {
    const rules = patchRules(item.toObject().system.rules, patch);
    await item.update({ "system.rules": rules });
}

/**
 * Keep the choice on the Aptitude's rule. The Wielders' copies follow by themselves (hooks).
 * @param {object[]} slots as resolveSlots gives them
 * @param {{wielders?: string[]}} [options] the Wielders' UUIDs; left as they are when not given
 */
async function saveLivingWeapon(actor, slots, { wielders } = {}) {
    const item = livingWeaponItem(actor);
    if (!item) return false;
    const patch = { moves: slotsToFlag(slots) };
    if (wielders !== undefined) patch.wielders = cleanWielders(wielders);
    await writeLivingWeapon(item, patch);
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

/** What a copy takes from the Pokémon's Capacity and keeps in step with it (not its own state: uses, enabled...). */
function copyContent(source) {
    const kept = new Set(keptKeys("move"));
    const system = Object.fromEntries(Object.entries(source.system ?? {}).filter(([key]) => !kept.has(key)));
    const { livingWeaponFrom: _from, grantedBy: _by, itemGrants: _grants, synced: _synced, ...pe } = source.flags?.pe ?? {};
    return { name: source.name, img: source.img, system, pe };
}

/**
 * The copy of a Pokémon's Capacity that a Wielder holds, with the signature of what it was made from:
 * when the Pokémon's Capacity changes, the signature does, and the copy is refreshed.
 */
function wielderCopy(pokemon, move, slot, name) {
    const source = move.toObject();
    delete source._id;
    source.name = name;
    // Pinned, so that rules and roll options keyed on the slug do not follow the new name.
    source.system.slug ||= move.slug;
    // What the Pokémon's Capacity granted belongs to the Pokémon, not to its Wielder.
    source.system.rules = (source.system.rules ?? []).filter((rule) => rule?.key !== "GrantItem");

    const pe = { ...(source.flags?.pe ?? {}) };
    delete pe.grantedBy;
    delete pe.itemGrants;
    pe.livingWeaponFrom = { pokemon: pokemon.uuid, slot, slug: move.slug, signature: signatureOf(copyContent({ ...source, flags: { pe } })) };
    source.flags = { ...(source.flags ?? {}), pe };
    return source;
}

/**
 * The update that brings a copy back in step with what it is made from, keeping its own state (uses,
 * whether it is enabled...): name, image, the data of the Capacity, its translations.
 */
function copyRefresh(copy, fresh) {
    const kept = new Set(keptKeys("move"));
    const update = { _id: copy.id, name: fresh.name, img: fresh.img, system: {} };
    for (const [key, value] of Object.entries(fresh.system ?? {})) if (!kept.has(key)) update.system[key] = value;
    // A key the Capacity no longer has.
    for (const key of Object.keys(copy._source.system ?? {})) {
        if (!kept.has(key) && !(key in (fresh.system ?? {}))) update.system[`-=${key}`] = null;
    }
    update["flags.pe.livingWeaponFrom"] = fresh.flags.pe.livingWeaponFrom;
    if (fresh.flags?.pe?.i18n !== undefined) update["flags.pe.i18n"] = fresh.flags.pe.i18n;
    return update;
}

/**
 * Make each Wielder hold exactly the Capacities of this Pokémon's Living Weapon, and nobody else:
 * copies made for a previous Wielder, for a place that changed or for a Pokémon that is gone leave; those
 * whose Capacity was edited on the Pokémon since follow it.
 *
 * Reads everything from the Pokémon, so it can run again at any time, and on any client that may
 * write on the actors it touches.
 * @param {string} pokemonUuid
 */
async function syncLivingWeapon(pokemonUuid) {
    // Null once the Pokémon is deleted: nothing is wanted any more.
    const pokemon = await fromUuid(pokemonUuid).catch(() => null);
    const state = pokemon ? livingWeaponState(pokemon) : null;
    const given = state?.data.active ? state.data.wielders : [];

    const desired = [];
    if (given.length) {
        const source = state.item.baseName;
        for (const slot of state.slots) {
            const move = slot.slug && pokemon.itemTypes.move.find((candidate) => candidate.slug === slot.slug);
            if (!move) continue;
            const name = wielderMoveName(move._source?.name ?? move.name, source, pokemon.name);
            const copy = wielderCopy(pokemon, move, slot.key, name);
            desired.push({ slot: slot.key, slug: slot.slug, name, copy, signature: copy.flags.pe.livingWeaponFrom.signature });
        }
    }

    for (const actor of game.actors.filter((entry) => entry.type === "character")) {
        const existing = actor.itemTypes.move
            .filter((move) => move.flags?.pe?.livingWeaponFrom?.pokemon === pokemonUuid)
            .map((move) => {
                const from = move.flags.pe.livingWeaponFrom;
                return { id: move.id, slot: from.slot, slug: from.slug, signature: from.signature, name: move._source?.name ?? move.name };
            });
        const mine = given.includes(actor.uuid);
        const plan = planSync(mine ? desired : [], existing);
        if (!plan.create.length && !plan.remove.length && !plan.rename.length && !plan.refresh.length) continue;

        try {
            if (plan.remove.length) await actor.deleteEmbeddedDocuments("Item", plan.remove);
            const updates = [
                ...plan.rename.map(({ id, name }) => ({ _id: id, name })),
                ...plan.refresh.map(({ id, want }) => copyRefresh(actor.items.get(id), want.copy))
            ];
            if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
            if (plan.create.length) await actor.createEmbeddedDocuments("Item", plan.create.map((want) => foundry.utils.deepClone(want.copy)));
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
 * Once the Pokémon has settled, once per Pokémon: give the Wielders what the places hold now and, with
 * `prompt`, ask for the places left empty. An evolution removes and adds several Capacities in a row, and
 * both should read the result. A hand edit of the rule or of a Capacity only gives (`prompt: false`): the
 * person is already there.
 */
function scheduleLivingWeaponCheck(actor, { delay = 600, prompt = true } = {}) {
    if (!actor?.uuid) return;
    const previous = timers.get(actor.uuid);
    clearTimeout(previous?.timer);
    const wantsPrompt = prompt || previous?.prompt === true;
    const timer = setTimeout(async () => {
        timers.delete(actor.uuid);
        try {
            await requestLivingWeaponSync(actor.uuid);
            if (wantsPrompt) await promptLivingWeapon(actor);
        }
        catch (error) {
            console.error("PokemonEpopee | Living Weapon check failed:", error);
        }
    }, delay);
    timers.set(actor.uuid, { timer, prompt: wantsPrompt });
}

/** The slugs of the Capacities the Aptitude gives, to tell if a change on a Capacity concerns it. */
function livingWeaponMoveSlugs(actor) {
    const item = livingWeaponItem(actor);
    return item ? Object.values(livingWeaponData(item).moves).filter(Boolean) : [];
}

export {
    livingWeaponItem, livingWeaponData, eligibleMoves, livingWeaponState, livingWeaponPending, livingWeaponWielders,
    livingWeaponWielderChoices, livingWeaponLockReason, livingWeaponSummaryHtml, livingWeaponMoveSlugs, saveLivingWeapon, writeLivingWeapon, assignLivingWeaponMove,
    syncLivingWeapon, requestLivingWeaponSync, openLivingWeapon, promptLivingWeapon, scheduleLivingWeaponCheck
};
