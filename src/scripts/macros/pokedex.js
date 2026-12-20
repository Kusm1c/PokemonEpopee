import { localize } from "../../module/i18n.js";
import { markSeen } from "../../module/apps/dex/shared-dex.js";

/** Open the targeted Pokémon's species and mark it seen in the shared Pokédex. */
export function pokedex() {
    const species = game.user.targets.first()?.actor?.species;
    if (!species) return ui.notifications.error(localize("PTU.Epopee.Notify.TargetPokemon"));
    species.sheet.render(true);
    return markSeen(species.dexSlug);
}
