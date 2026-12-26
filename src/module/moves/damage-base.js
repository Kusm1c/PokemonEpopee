/**
 * Epopee: a Damage Base worked out when the move is used (MoveDamageBase rule): "twice the target's
 * weight class" (Balayage), "the lower its HP..." (Gigotage), a d6 (Cadeau)...
 */
import { PTUPredicate } from "../system/predication.js";
import { askInFormula, evaluateFormula, formulaData, previewFormula, stepValue } from "./formula.js";

const LIMITS = { min: 1, max: 28 };

const damageBaseRules = (move) => (move?.system?.rules ?? []).filter((r) => r?.key === "MoveDamageBase" && !r.ignored);

const passes = (rule, options) => {
    const predicate = [rule.predicate ?? []].flat().filter((p) => p && (typeof p === "string" || Object.keys(p).length));
    return !predicate.length || new PTUPredicate(...predicate).test(options);
};

/** The formula's total, through the steps and the limits of the rule. */
function finish(rule, total) {
    const value = rule.steps ? stepValue(rule.steps, total) ?? 0 : total;
    const [min, max] = [Number(rule.min) || LIMITS.min, Number(rule.max) || LIMITS.max];
    return Math.max(min, Math.min(max, Math.floor(value)));
}

/** For the sheet and the options of the move: what can be told without a target nor dice. Null with no rule. */
function previewDamageBase(move) {
    const rules = damageBaseRules(move);
    if (!rules.length) return null;
    try {
        return finish(rules[0], previewFormula(rules[0].value, formulaData({ user: move.actor })));
    } catch {
        // Read while its actor is still being prepared: the roll works it out for good.
        return finish(rules[0], 0);
    }
}

/**
 * For the damage roll. Several rules: the best of those whose predicate passes.
 * @returns {Promise<{value: number, detail: string}|null>} null when no rule applies
 */
async function rollDamageBase(move, { user, target, options }) {
    let best = null;
    for (const rule of damageBaseRules(move)) {
        if (!passes(rule, options)) continue;
        const formula = await askInFormula(rule.value, { title: move.name, question: rule.label === move.name ? "" : rule.label });
        const { total, roll } = await evaluateFormula(formula, formulaData({ user, target }));
        const value = finish(rule, total);
        if (!best || value > best.value) best = { value, detail: roll ? `${roll.formula} = ${roll.total}` : "" };
    }
    return best;
}

export { damageBaseRules, previewDamageBase, rollDamageBase, finish };
