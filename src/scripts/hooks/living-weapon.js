import { isLivingWeaponSlug, ruleIndex } from "../../module/actor/pokemon/living-weapon-slots.js";
import {
    livingWeaponMoveSlugs, requestLivingWeaponSync, scheduleLivingWeaponCheck
} from "../../module/actor/pokemon/living-weapon.js";

/** The Aptitude of a Pokémon that has the Living Weapon rule, or its slug. */
const isLivingWeapon = (item) => item?.type === "capability" && item.parent?.type === "pokemon"
    && (isLivingWeaponSlug(item.slug) || ruleIndex(item.system?.rules) >= 0);

/**
 * Epopee: Arme Vivante. The Wielders' copies are rebuilt, and kept in step, whenever something they come
 * from changes: the rule on the Aptitude (edited by hand or by the window), a chosen Capacity of the
 * Pokémon (edited, replaced or removed), its name, its Ball, the Aptitude itself. When a place is left
 * empty by a capture, an evolution or a removal, the window that picks the Capacities also opens by itself
 * (the level-up window asks for the same check after an evolution, actor/pokemon/document.js).
 * Each hook acts on the client that made the change, so it happens once.
 */
export const LivingWeaponHooks = {
    listen() {
        Hooks.on("createItem", (item, _options, userId) => {
            if (userId !== game.user.id || item.parent?.type !== "pokemon") return;
            // The Aptitude arrives: its places are to choose. A Capacity comes back: its copy may too.
            if (isLivingWeapon(item)) scheduleLivingWeaponCheck(item.parent);
            else if (item.type === "move" && livingWeaponMoveSlugs(item.parent).includes(item.slug)) {
                scheduleLivingWeaponCheck(item.parent, { prompt: false });
            }
        });

        Hooks.on("updateItem", (item, changed, _options, userId) => {
            if (userId !== game.user.id || item.parent?.type !== "pokemon") return;
            // A hand edit only gives: the person is already there, no window.
            if (isLivingWeapon(item)) {
                if (foundry.utils.getProperty(changed, "system.rules") !== undefined || "name" in changed || "system" in changed) {
                    scheduleLivingWeaponCheck(item.parent, { prompt: false });
                }
                return;
            }
            if (item.type === "move" && livingWeaponMoveSlugs(item.parent).includes(item.slug)) {
                scheduleLivingWeaponCheck(item.parent, { prompt: false });
            }
        });

        Hooks.on("deleteItem", (item, _options, userId) => {
            if (userId !== game.user.id || item.parent?.type !== "pokemon") return;
            if (item.type === "move" || isLivingWeapon(item)) scheduleLivingWeaponCheck(item.parent);
        });

        Hooks.on("updateActor", (actor, changed, _options, userId) => {
            if (userId !== game.user.id || actor.type !== "pokemon") return;
            // The Ball is written on the Pokémon when it is caught; the name is part of the Wielders' copies.
            if (foundry.utils.getProperty(changed, "system.pokeball") || "name" in changed) scheduleLivingWeaponCheck(actor);
        });

        // A Pokémon that is gone takes its Capacities off its Wielders.
        Hooks.on("deleteActor", (actor, _options, userId) => {
            if (userId !== game.user.id || actor.type !== "pokemon") return;
            requestLivingWeaponSync(actor.uuid).catch((error) => console.error("PokemonEpopee | Living Weapon sync failed:", error));
        });
    }
};
