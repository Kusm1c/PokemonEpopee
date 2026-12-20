import { localize } from "../../module/i18n.js";
import { migrateTrainerDexes } from "../../module/apps/dex/shared-dex.js";

/**
 * The Pokédex is shared by the whole table now (shared-dex.js). This macro folds the old
 * per-Trainer lists into it again, for a Trainer imported from another world.
 */
export async function dexSync() {
    if (!game.user.isGM) return ui.notifications.warn(localize("PTU.Epopee.Apps.Dex.GmOnly"));
    ui.notifications.info(localize("PTU.Epopee.Notify.DexSyncing"));
    await migrateTrainerDexes({ force: true });
    ui.notifications.info(localize("PTU.Epopee.Notify.DexSynced"));
}
