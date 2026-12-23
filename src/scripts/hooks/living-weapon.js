import { isLivingWeaponSlug } from "../../module/actor/pokemon/living-weapon-slots.js";
import { requestLivingWeaponSync, scheduleLivingWeaponCheck } from "../../module/actor/pokemon/living-weapon.js";

/**
 * Epopee: Arme Vivante. When a Pokémon is captured, renamed, or loses a Capacity or the Aptitude, the
 * Capacities the Wielder holds are rebuilt and, if a place is left empty, the window that picks them
 * opens by itself; the level-up window asks for the same check after an evolution
 * (actor/pokemon/document.js). Each hook acts on the client that made the change, so it happens once.
 */
export const LivingWeaponHooks = {
    listen() {
        Hooks.on("deleteItem", (item, _options, userId) => {
            if (userId !== game.user.id || item.parent?.type !== "pokemon") return;
            if (item.type === "move" || (item.type === "capability" && isLivingWeaponSlug(item.slug))) {
                scheduleLivingWeaponCheck(item.parent);
            }
        });

        Hooks.on("updateActor", (actor, changed, _options, userId) => {
            if (userId !== game.user.id || actor.type !== "pokemon") return;
            // The Ball is written on the Pokémon when it is caught; the name is part of the Wielder's copies.
            if (foundry.utils.getProperty(changed, "system.pokeball") || "name" in changed) scheduleLivingWeaponCheck(actor);
        });

        // A Pokémon that is gone takes its Capacities off the Wielder.
        Hooks.on("deleteActor", (actor, _options, userId) => {
            if (userId !== game.user.id || actor.type !== "pokemon") return;
            requestLivingWeaponSync(actor.uuid).catch((error) => console.error("PokemonEpopee | Living Weapon sync failed:", error));
        });
    }
};
