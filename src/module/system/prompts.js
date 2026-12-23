/**
 * Epopee: who gets an automatic pop-up.
 *
 * The pop-ups nobody opened by hand (status rolls, level-up window, hazard, joining the
 * encounter) go to a connected player who owns the actor; to a GM only when there is
 * none. A single user is asked, so that nothing is rolled or applied twice.
 *
 * The client that detects the event keeps running it, and asks the other user through a
 * Foundry query (CONFIG.queries), waiting for the answer.
 */

import { localize } from "../i18n.js";

const CONFIRM = "pe.confirm";
const STATUS_ROLLS = "pe.statusRolls";
const LEVEL_UP = "pe.levelUp";
const LIVING_WEAPON = "pe.livingWeapon";
const LIVING_WEAPON_SYNC = "pe.livingWeaponSync";

/**
 * The user to show an automatic pop-up about an actor to. Among several connected owners:
 * the one whose character the actor is, else its Trainer's player, else the first.
 * @returns {User|null} the active GM when no connected player owns the actor
 */
function promptUserFor(actor) {
    const gm = game.users.activeGM ?? null;
    if (!actor) return gm;

    const players = game.users
        .filter((u) => u.active && !u.isGM && actor.testUserPermission(u, "OWNER"))
        .sort((a, b) => a.id.localeCompare(b.id));
    if (!players.length) return gm;

    const playing = (character) => character && players.find((u) => u.character?.id === character.id);
    return playing(actor) ?? playing(actor.partyTrainer ?? actor.trainer) ?? players[0];
}

/**
 * Run a query on another user's client.
 * @param {User|null} user who to ask
 * @param {string} query one of the queries above
 * @param {object} data
 * @param {() => unknown} fallback run here instead when the user is this one, or leaves
 *        before answering
 * @returns {Promise<unknown>} the answer, or null when the query failed
 */
async function queryUser(user, query, data, fallback) {
    if (!user || user.isSelf || !game.user.hasPermission("QUERY_USER")) return fallback();

    const gone = Symbol("gone");
    let hook;
    const left = new Promise((resolve) => {
        hook = Hooks.on("userConnected", (other, connected) => {
            if (other.id === user.id && !connected) resolve(gone);
        });
    });

    try {
        const answer = await Promise.race([user.query(query, data), left]);
        return answer === gone ? fallback() : answer;
    } catch (error) {
        console.error(`PokemonEpopee | query "${query}" to ${user.name} failed:`, error);
        ui.notifications.warn(localize("PTU.Epopee.Notify.PromptFailed", { user: user.name }));
        return null;
    } finally {
        Hooks.off("userConnected", hook);
    }
}

/** A yes/no pop-up, written in the language of the client showing it. */
function confirmDialog({ title, text, data = {}, list = [] }) {
    const escaped = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Handlebars.escapeExpression(v)]));
    const items = list.map((entry) => `<li>${Handlebars.escapeExpression(entry)}</li>`).join("");
    return foundry.applications.api.DialogV2.confirm({
        window: { title: localize(title, data) },
        content: `<p>${localize(text, escaped)}</p>${items ? `<ul>${items}</ul>` : ""}`,
        yes: { default: true },
        no: { default: false },
        rejectClose: false
    });
}

/** Ask a user to confirm something. @returns {Promise<boolean>} */
async function confirmAs(user, question) {
    return (await queryUser(user, CONFIRM, question, () => confirmDialog(question))) === true;
}

/** Called once, before `ready`: what this client answers when asked. */
function registerPromptQueries() {
    CONFIG.queries[CONFIRM] = (question) => confirmDialog(question);

    CONFIG.queries[STATUS_ROLLS] = async ({ actorUuid }) => {
        // Loaded on demand: the engine pulls in the roll machinery.
        const { runStatusResistances } = await import("../statuses/engine.js");
        const actor = await fromUuid(actorUuid);
        // Asked for by a client that saw the token in play: this one may be on another scene.
        await runStatusResistances(actor, { inPlay: true });
        return true;
    };

    // The update is made from here, so the level-up window opens here.
    CONFIG.queries[LEVEL_UP] = async ({ actorUuid, changes }) => {
        const actor = await fromUuid(actorUuid);
        await actor?.update(changes);
        return !!actor;
    };

    // The choice of the Living Weapon's Capacities opens on the owner's client.
    CONFIG.queries[LIVING_WEAPON] = async ({ actorUuid }) => {
        // Loaded on demand: the window pulls in the application classes.
        const { openLivingWeapon } = await import("../actor/pokemon/living-weapon.js");
        const actor = await fromUuid(actorUuid);
        if (actor) await openLivingWeapon(actor);
        return !!actor;
    };

    // The Wielder is written on by the GM's client: a player may only observe it.
    CONFIG.queries[LIVING_WEAPON_SYNC] = async ({ pokemonUuid }) => {
        const { syncLivingWeapon } = await import("../actor/pokemon/living-weapon.js");
        await syncLivingWeapon(pokemonUuid);
        return true;
    };
}

const Prompts = { listen: registerPromptQueries };

export { promptUserFor, queryUser, confirmAs, Prompts, STATUS_ROLLS, LEVEL_UP, LIVING_WEAPON, LIVING_WEAPON_SYNC };
