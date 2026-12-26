/**
 * Epopee: Talents that act when their bearer enters the fight (MoveEffect rules, "enter"): the
 * Ruin Talents, Garde Dorée... Entering is joining a combat under way (a Pokémon sent out), or being
 * there when it starts. Run once, by the active GM.
 */
export const TalentHooks = {
    listen() {
        Hooks.on("createCombatant", async (combatant) => {
            if (!game.user.isActiveGM || !combatant.combat?.started) return;
            await combatant.runTalents?.("enter");
        });

        Hooks.on("updateCombat", async (combat, changed) => {
            if (!game.user.isActiveGM || changed.round !== 1 || combat.previous?.round) return;
            for (const combatant of combat.combatants) await combatant.runTalents?.("enter");
        });
    }
};
