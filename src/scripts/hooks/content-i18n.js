import { registerContentI18n } from "../../module/system/content-i18n.js";

/** Epopee: compendium content in French and English (names, species texts, search). */
export const ContentI18nHooks = {
    listen() {
        Hooks.once("init", () => registerContentI18n());
    }
};
