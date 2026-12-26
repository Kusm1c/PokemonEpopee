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
 *   immunity:hp-loss             no HP lost to weather, statuses, hazards (Garde Magik)
 *   immunity:hp-loss:<kind>      the same, for one of them: weather, status, hazard, or one status (burned)
 *   immunity:move:<option>       untouched by the moves with this option: immunity:move:sonic (Anti-Bruit)
 *   immunity:attack              untouched by the attack being applied (Effect of an EphemeralEffect rule)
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
    if (!actor) return false;
    const options = optionsOf(actor);
    // Named: any condition (Fuite: Piégé). Otherwise, only what is a status.
    if (options[`immunity:status:${slug}`]) return true;
    if (!STATUS_SLUGS.has(slug)) return false;
    if (options["immunity:status"]) return true;
    if (!isGrounded(actor)) return false;
    if (options["environment:field:misty"]) return true;
    return slug === "sleep" && !!options["environment:field:electric"];
}

/** Is this actor spared the HP that the weather, a status or a hazard takes? */
function hpLossGuarded(actor, kind = "status") {
    const options = optionsOf(actor);
    return !!(options["immunity:hp-loss"] || options[`immunity:hp-loss:${kind}`]);
}

/**
 * What makes an actor untouched by a move, or null. Talents only stop what comes from others.
 * @param {object} actor who is hit @param {Set<string>|string[]} moveOptions options of the attack ("move:sonic")
 * @returns {string|null} the option that stops it
 */
function moveImmunity(actor, moveOptions) {
    const options = optionsOf(actor);
    if (options["immunity:attack"]) return "immunity:attack";
    const asked = new Set(moveOptions);
    if (asked.has("self:ignores:defensive") || asked.has("origin:ignores:defensive")) return null;
    return Object.keys(options).find((o) => options[o] && o.startsWith("immunity:move:") && asked.has(o.slice("immunity:".length))) ?? null;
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

export { STATUS_SLUGS, isGrounded, refusesStatus, hpLossGuarded, moveImmunity, blockedMove };
