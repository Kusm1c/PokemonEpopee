/**
 * Epopee: from a status roll's total to what changes - HP, intensity, duration, Coat
 * countdown, clone, cure. The engine (engine.js) writes these changes; nothing here
 * touches a document.
 *
 * "Les dégâts infligés par un statut n'appliquent pas les Faiblesses, Résistances, Défense
 *  ou Défense Spéciale." The HP figures are final: the engine applies them as flat damage.
 *
 * Pure module - no Foundry globals.
 */

import { resolveTier, hpFragment } from "./roll.js";
import { resolveDecay, resolveTrapDuration } from "./duration.js";

/** The band of a definition a tier falls in. */
function bandFor(definition, tierId) {
    return definition.bands.find(b => b.tiers.includes(tierId)) ?? null;
}

/**
 * @param {object} definition a status definition (definitions.js)
 * @param {number} total the roll's total
 * @param {object} state
 * @param {number} state.maxHp the bearer's max HP
 * @param {number} [state.intensity] the condition's value, for statuses with an intensity
 * @param {number|null} [state.decay] a Coat's countdown
 * @param {number} [state.clone] Clonage: the clone's HP
 * @param {number} [state.moderateDamage] Confusion: the bearer's highest "Modérée" ATK or ATK SPÉ
 * @param {number|null} [state.durationTotal] a Trap's duration in rounds
 * @param {number} [state.durationRemaining] a Trap's rounds left
 */
function resolveStatusRoll(definition, total, state = {}) {
    const tier = resolveTier(total);
    const band = bandFor(definition, tier.id);
    const intensity = definition.intensity ? Math.max(0, Number(state.intensity ?? definition.intensity.start) || 0) : null;
    const outcome = band?.outcome({ intensity }) ?? {};
    const fragment = hpFragment(state.maxHp);

    const changes = {
        hpLoss: 0,
        // HP lost at the end of the turn rather than now (Brûlure, Engelure).
        hpLossAtTurnEnd: 0,
        heal: 0,
        intensity: null,
        decay: null,
        duration: null,
        clone: null,
        cured: !!outcome.cured
    };

    if (outcome.hpLoss && outcome.atTurnEnd) changes.hpLossAtTurnEnd += outcome.hpLoss * fragment;
    else if (outcome.hpLoss) changes.hpLoss += outcome.hpLoss * fragment;
    if (outcome.moderateSelfDamage) changes.hpLoss += Math.max(0, Number(state.moderateDamage) || 0);
    if (outcome.heal) changes.heal += outcome.heal * fragment;

    if (definition.intensity && typeof outcome.intensityDelta === "number") {
        const to = Math.max(0, intensity + outcome.intensityDelta);
        changes.intensity = { from: intensity, to };
        if (outcome.cureAtZero && to <= 0) changes.cured = true;
    }

    if (outcome.decay) {
        const from = state.decay ?? null;
        const { value, ended } = resolveDecay(from, outcome.decay);
        if (value !== from) changes.decay = { from, to: value };
        if (ended) changes.cured = true;
    }

    if (typeof outcome.durationDelta === "number") {
        const from = state.durationTotal ?? null;
        const { value, ended } = resolveTrapDuration(from, state.durationRemaining, outcome.durationDelta);
        if (value !== from) changes.duration = { from, to: value, delta: outcome.durationDelta };
        if (ended) changes.cured = true;
    }

    if (definition.clone && typeof outcome.cloneDelta === "number") {
        const from = Math.max(0, Number(state.clone) || 0);
        const to = Math.max(0, from + outcome.cloneDelta * fragment);
        changes.clone = { from, to };
        if (to <= 0) changes.cured = true;
    }

    return { tier, band, outcome, changes };
}

/**
 * Clonage: the damage a hit leaves the bearer once the clone has taken it.
 * "Les dégâts subis par le porteur affectent d'abord cette 2nd barre de points de vie. Si
 *  le clone meurt, les dégâts de trop ne sont pas transmis." - so the bearer takes nothing.
 * @param {number} damage
 * @param {number} cloneHp
 * @returns {{toBearer: number, cloneHp: number, absorbed: number}}
 */
function absorbByClone(damage, cloneHp) {
    const hit = Math.max(0, Number(damage) || 0);
    const hp = Math.max(0, Number(cloneHp) || 0);
    if (hit <= 0 || hp <= 0) return { toBearer: hit, cloneHp: hp, absorbed: 0 };
    return { toBearer: 0, cloneHp: Math.max(0, hp - hit), absorbed: Math.min(hp, hit) };
}

/**
 * Nuée de Poudre's detonation: N Fragments de PV per level of intensity.
 * @returns {number} the flat damage
 */
function detonationDamage(maxHp, intensity, fragmentsPerIntensity) {
    const levels = Math.max(0, Number(intensity) || 0);
    return hpFragment(maxHp) * Math.max(0, Number(fragmentsPerIntensity) || 0) * levels;
}

export { bandFor, resolveStatusRoll, absorbByClone, detonationDamage };
