import { migrateTrainerDexes } from "../../module/apps/dex/shared-dex.js";
import { localize } from "../../module/i18n.js";

/**
 * Epopee: the shared Pokédex.
 *  - once per world, the GM folds the Trainers' old Pokédex into the shared one;
 *  - a Trainer whose level counts captured species (variant "Dex EXP") follows it.
 */
export const PokedexHooks = {
    listen() {
        Hooks.once("ready", async () => {
            if (!game.user.hasRole(CONST.USER_ROLES.GAMEMASTER)) return;
            try {
                const added = await migrateTrainerDexes();
                if (added) ui.notifications.info(localize("PTU.Epopee.Apps.Dex.Migrated", { n: added }));
            } catch (error) {
                console.error("PokemonEpopee | Shared Pokédex migration failed:", error);
            }
        });

        Hooks.on("pe.dexChanged", () => {
            if (!game.settings.get("pe", "variant.useDexExp")) return;
            for (const actor of game.actors.filter((a) => a.type === "character")) {
                actor.reset();
                if (actor.sheet?.rendered) actor.sheet.render(false);
            }
        });
    }
};
