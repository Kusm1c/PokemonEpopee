import { loadKeywordAliases } from "../../module/keywords/index.js";
import { listenForTagTooltips } from "../../module/item/move/tooltips.js";

/** Keyword spellings come from the locale files, so they load once those are read. */
export const KeywordHooks = {
    listen() {
        Hooks.once("i18nInit", () => loadKeywordAliases());
        Hooks.once("ready", () => listenForTagTooltips());
    }
};
