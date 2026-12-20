import { MassApplyEffectRuleElement } from "../../module/rules/rule-element/mass-apply-effect.js";

/**
 * When to re-evaluate the MassApplyEffect rules (PTR 4.5.0 mass-apply-effect-hooks.js, made
 * cheaper): only the active GM, debounced, and only on changes that can matter. A token that
 * moves only counts when some rule is an emanation.
 */
const hasMassRule = (item) => (item?.system?.rules ?? []).some((r) => r?.key === "MassApplyEffect");

export const MassApplyEffectHooks = {
    listen() {
        const apply = foundry.utils.debounce(() => MassApplyEffectRuleElement.applyToActors(), 250);
        const gm = () => game.user.isActiveGM;

        Hooks.on("createToken", () => { if (gm()) apply(); });
        Hooks.on("deleteToken", () => { if (gm()) apply(); });
        Hooks.on("updateToken", (_token, changes) => {
            if (!gm() || !MassApplyEffectRuleElement.hasEmanation) return;
            if ("x" in changes || "y" in changes || "elevation" in changes) apply();
        });

        Hooks.on("createItem", (item, options) => {
            if (!gm() || !item.parent || options.massApplyEffect) return;
            if (hasMassRule(item)) apply();
        });
        Hooks.on("deleteItem", (item, options) => {
            if (!gm() || !item.parent || options.massApplyEffect) return;
            if (hasMassRule(item)) apply();
        });
        Hooks.on("updateItem", (item, changes) => {
            if (!gm() || !item.parent) return;
            const keys = Object.keys(foundry.utils.flattenObject(changes));
            const relevant = keys.some((k) => k === "system.enabled" || k.startsWith("system.rules"));
            if (relevant && (hasMassRule(item) || MassApplyEffectRuleElement.hasSources)) apply();
        });

        // Party membership (folder, flags, owner), alliance, a Pokémon put in or taken out of a box.
        Hooks.on("updateActor", (_actor, changes) => {
            if (!gm() || !MassApplyEffectRuleElement.hasSources) return;
            const keys = Object.keys(foundry.utils.flattenObject(changes));
            if (keys.some((k) => k === "folder" || k.startsWith("ownership") || k.startsWith("flags.pe.party") || k === "system.alliance")) apply();
        });
        Hooks.on("deleteActor", () => { if (gm() && MassApplyEffectRuleElement.hasSources) apply(); });
        Hooks.on("updateFolder", () => { if (gm() && MassApplyEffectRuleElement.hasSources) apply(); });

        // The GM looks at another scene: other tokens are around.
        Hooks.on("canvasReady", () => { if (gm()) apply(); });
        Hooks.once("ready", () => { if (gm()) apply(); });
    }
};
