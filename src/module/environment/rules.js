/**
 * Epopee: what the weather, fields and zones forbid, read from the roll options their Effects
 * give (environment/global-effects.js). Pure: no Foundry global, tested by
 * scripts/test-environment.mjs.
 *
 * Options read (set by RollOption rules of the compendium Effects):
 *   environment:gravity          everyone is on the ground (Gravité)
 *   environment:field:electric   no Sommeil on the ground (Champ Électrifié)
 *   environment:field:misty      no status on the ground (Champ Brumeux)
 *   environment:field:psychic    no Interrupt / Reaction move on the ground (Champ Psychique)
 *   immunity:status, immunity:status:<slug>   any other Effect that prevents statuses
 */
import { keywordKey, normalizeKeyword, tagWordKey } from "../keywords/index.js";

const STATUS_SLUGS = new Set(["infatuation", "burned", "confused", "poisoned", "frostbite", "paralysis", "fear", "rage", "suppressed", "sleep"]);

const optionsOf = (actor) => actor?.rollOptions?.all ?? {};

/**
 * On the ground: under Gravité always; otherwise not Flying-type, without the Levitate
 * capability or ability, and not in the sky (Vol, Rebond: `self:location:sky`).
 */
function isGrounded(actor) {
    const options = optionsOf(actor);
    if (options["environment:gravity"]) return true;
    if ((actor?.types ?? []).includes("Flying")) return false;
    if ((Number(actor?.system?.capabilities?.levitate) || 0) > 0) return false;
    return !(options["ability:levitate"] || options["self:location:sky"] || options["self:airborne"]);
}

/** Should this status (a status definition slug) be refused on this actor? */
function refusesStatus(actor, slug) {
    if (!actor || !STATUS_SLUGS.has(slug)) return false;
    const options = optionsOf(actor);
    if (options["immunity:status"] || options[`immunity:status:${slug}`]) return true;
    if (!isGrounded(actor)) return false;
    if (options["environment:field:misty"]) return true;
    return slug === "sleep" && !!options["environment:field:electric"];
}

/** The reason a move cannot be used here, or null (Champ Psychique). */
function blockedMove(item) {
    if (item?.type !== "move") return null;
    const actor = item.actor;
    if (!optionsOf(actor)["environment:field:psychic"] || !isGrounded(actor)) return null;
    // "Interruption" / "Réaction" are tag words (PTU.Epopee.MoveTags.Keyword), in any language.
    const keys = (item.system?.keywords ?? []).map((k) => tagWordKey("Tag", k) ?? keywordKey(k) ?? normalizeKeyword(k));
    return keys.includes("interrupt") || keys.includes("reaction") ? "psychic-terrain" : null;
}

export { STATUS_SLUGS, isGrounded, refusesStatus, blockedMove };
