import { checkHazardTrigger } from "../../module/environment/hazards.js";
import { onWallTokenDeleted, tickWalls } from "../../module/environment/walls.js";
import {
    refreshCache, sync, strip, tickRound, onCombatEnd, onTurnStart, syncTrickRoom
} from "../../module/environment/global-effects.js";

/**
 * Epopee: weather, fields and zones (global Effects on the combatants), walls and hazards.
 * The old environment engine (flags on the combat) is gone: see environment/global-effects.js.
 */
export const Environment = {
    listen() {
        Hooks.once("ready", async () => {
            refreshCache();
            if (game.user.isActiveGM) await sync();
        });

        Hooks.on("updateCombat", async (combat, changed, options) => {
            if ("round" in changed && changed.round > 1 && (options?.direction ?? 1) > 0) {
                await tickRound(combat);
                await tickWalls(combat);
            }
            // The combat starts (or goes back a round) with a Distorsion already in play.
            else if ("round" in changed) await syncTrickRoom(combat);
            // Another combat became the active one.
            if ("active" in changed && game.user.isActiveGM) await sync();
        });

        // Those who join the combat get the Effects in play; those who leave lose them.
        Hooks.on("createCombatant", async (combatant) => {
            if (!game.user.isActiveGM || combatant.combat !== game.combat || !combatant.actor) return;
            await sync({ actors: [combatant.actor] });
        });
        Hooks.on("deleteCombatant", async (combatant) => {
            if (!game.user.isActiveGM || !combatant.actor) return;
            const stillIn = combatant.combat?.combatants.some((c) => c.id !== combatant.id && c.actor?.uuid === combatant.actor.uuid);
            if (!stillIn) await strip([combatant.actor]);
        });
        Hooks.on("deleteCombat", async (combat) => {
            await onCombatEnd(combat);
        });

        // A change of side changes who receives "players" / "opposition" Effects.
        Hooks.on("updateActor", async (actor, changed) => {
            if (!game.user.isActiveGM || !foundry.utils.hasProperty(changed, "system.alliance")) return;
            if (game.combat?.combatants.some((c) => c.actor?.uuid === actor.uuid)) await sync({ actors: [actor] });
        });

        // Tempête de Sable, Champ Herbu: at the start of each combatant's turn.
        Hooks.on("pe.startTurn", async (combatant, combat, userId) => {
            await onTurnStart(combatant, combat, userId);
        });

        Hooks.on("deleteToken", async (tokenDocument, options) => {
            await onWallTokenDeleted(tokenDocument, options);
        });

        Hooks.on("updateToken", async (tokenDocument, changed) => {
            if (!("x" in changed) && !("y" in changed)) return;
            await checkHazardTrigger(tokenDocument);
        });

        Hooks.on("createToken", async (tokenDocument) => {
            await checkHazardTrigger(tokenDocument);
        });
    }
}
