import { Init } from "./init.js";
import { ActorButtons } from "./actor-tab-buttons.js";
import { RenderTokenHUD } from "./render-token-hud.js";
import { DropCanvasData } from "./drop-canvas-data.js";
import { ItemPilesHooks } from "./item-piles-compatibility.js";
import { Ready } from "./ready.js";
import { DeleteToken } from "./tokenDocumentDeleted.js";
import { AutocompleteInlinePropertiesSetup } from "./aip-setup.js";
import { GetSceneControlButtons } from "./get-scene-control-buttons.js";
import { CompendiumBrowserInlineEnricher } from "./compendium-browser-inline-enricher.js";
import { TagifySheets } from "./tagify-sheets.js";
import { PokeDollarEnricher } from "./pokedollar-enricher.js";
import { RenderChatMessage } from "./render-chat-message.js";
import { TrainerPokemonSync } from "./trainer-pokemon-sync.js";
import { Environment } from "./environment.js";
import { EpopeeSetup } from "./epopee-setup.js";
import { Travel } from "./travel.js";
import { UsageHooks } from "./usage.js";
import { KeywordHooks } from "./keywords.js";
import { CommonMoveHooks } from "./common-moves.js";
import { InventoryLinksHooks } from "./inventory-links.js";
import { CombatJoinPrompt } from "./combat-join-prompt.js";
import { AssetPathHooks } from "./asset-paths.js";
import { Prompts } from "../../module/system/prompts.js";
import { PokedexHooks } from "./pokedex.js";
import { SnippetTooltipHooks } from "./snippet-tooltips.js";
import { ContentI18nHooks } from "./content-i18n.js";
import { MassApplyEffectHooks } from "./mass-apply-effect.js";
import { LivingWeaponHooks } from "./living-weapon.js";
import { TalentHooks } from "./talents.js";

export const PtuHooks = {
    listen() {
        const listeners = [
            // Add your listeners here
            Init,
            ActorButtons,
            RenderTokenHUD,
            DropCanvasData,
            ItemPilesHooks,
            Ready,
            DeleteToken,
            AutocompleteInlinePropertiesSetup,
            GetSceneControlButtons,
            CompendiumBrowserInlineEnricher,
            TagifySheets,
            PokeDollarEnricher,
            RenderChatMessage,
            TrainerPokemonSync,
            Environment,
            EpopeeSetup,
            Travel,
            UsageHooks,
            KeywordHooks,
            CommonMoveHooks,
            InventoryLinksHooks,
            CombatJoinPrompt,
            AssetPathHooks,
            Prompts,
            PokedexHooks,
            SnippetTooltipHooks,
            ContentI18nHooks,
            MassApplyEffectHooks,
            LivingWeaponHooks,
            TalentHooks
        ]
        for(const listener of listeners) listener.listen();
    }
}