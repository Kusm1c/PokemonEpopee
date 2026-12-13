import { confirmAs, promptUserFor } from "../../module/system/prompts.js";

/**
 * Epopee: a token put on a scene where the active encounter already has a combatant is
 * offered a place in it, initiative included.
 *
 * The connected player who owns the token is asked (system/prompts.js); without one, the GM
 * who placed it, or the active GM. That GM's client adds the combatants in both cases.
 */

/** Tokens placed and not yet asked about: several dropped at once make one question. */
let pending = [];

/** The active encounter being fought on this scene, the viewed one first. */
function encounterOn(scene) {
    const isFoughtHere = (combat) => combat.active
        && combat.combatants.some((c) => c.sceneId === scene.id && c.token);
    if (game.combat && isFoughtHere(game.combat)) return game.combat;
    return game.combats.find(isFoughtHere) ?? null;
}

/** Those of the tokens which can still join: on the scene, not a wall, not in already. */
function joiners(combat, scene, tokens) {
    return tokens.filter((token) => scene.tokens.has(token.id)
        && token.actor && token.actor.type !== "wall"
        && !combat.combatants.some((c) => c.sceneId === scene.id && c.tokenId === token.id));
}

async function offer(scene, tokens) {
    const combat = encounterOn(scene);
    if (!combat) return;

    // One question per person, about their own tokens.
    const groups = Map.groupBy(joiners(combat, scene, tokens), (token) => {
        const owner = promptUserFor(token.actor);
        return owner && !owner.isGM ? owner : game.user;
    });
    await Promise.all(Array.from(groups, ([user, asked]) => askToJoin(user, combat, scene, asked)));
}

async function askToJoin(user, combat, scene, asked) {
    const confirmed = await confirmAs(user, {
        title: "PTU.Epopee.CombatJoin.Title",
        text: "PTU.Epopee.CombatJoin.Question",
        list: asked.map((token) => token.name)
    });
    // The fight or the tokens may be gone by the time the answer comes.
    if (!confirmed || !game.combats.has(combat.id)) return;

    const data = joiners(combat, scene, asked).map((token) => ({
        tokenId: token.id,
        actorId: token.actorId,
        sceneId: scene.id,
        hidden: token.hidden
    }));
    if (!data.length) return;

    const created = await combat.createEmbeddedDocuments("Combatant", data);
    // A boss's extra turns get their initiative from its main one.
    const ids = created.filter((c) => !c.isBoss || c.isPrimaryBossCombatant).map((c) => c.id);
    await combat.rollInitiative(ids);
}

function flush() {
    const byScene = Map.groupBy(pending, (token) => token.parent);
    pending = [];
    for (const [scene, tokens] of byScene) {
        offer(scene, tokens).catch((error) => console.error("PokemonEpopee | Could not add to the encounter:", error));
    }
}

export const CombatJoinPrompt = {
    listen() {
        const flushSoon = foundry.utils.debounce(flush, 100);
        Hooks.on("createToken", (token, options, userId) => {
            const creator = game.users.get(userId);
            const asker = creator?.isGM ? creator : game.users.activeGM;
            if (!asker || game.user !== asker) return;

            pending.push(token);
            flushSoon();
        });
    }
};
