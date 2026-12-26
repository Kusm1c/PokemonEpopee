/**
 * Epopee: what a move rule can ask about the moment - `weather:sunny`, `terrain:grassy`,
 * `target:ko`, `self:hp:half` - on top of the usual roll options.
 */
import { definitionOf, globalEffects, kindOf } from "../environment/global-effects.js";

const PREFIX = { weather: "weather", field: "terrain", zone: "zone" };

function environmentOptions() {
    return globalEffects().map((effect) => {
        const [kind, key] = [PREFIX[kindOf(effect)], definitionOf(effect)?.key];
        return kind && key ? `${kind}:${key}` : null;
    }).filter(Boolean);
}

/** @param {object|null} actor @param {"self"|"target"} side */
function healthOptions(actor, side) {
    const health = actor?.system?.health;
    if (!health) return [];
    const [value, max] = [Number(health.value) || 0, Number(health.max) || 1];
    return [
        value <= 0 ? `${side}:ko` : null,
        value <= max / 2 ? `${side}:hp:half` : null,
        value <= max / 3 ? `${side}:hp:third` : null,
        value >= max ? `${side}:hp:full` : null
    ].filter(Boolean);
}

/** @returns {string[]} */
function situationOptions(user, target = null) {
    return [...environmentOptions(), ...healthOptions(user, "self"), ...healthOptions(target, "target")];
}

export { environmentOptions, healthOptions, situationOptions };
