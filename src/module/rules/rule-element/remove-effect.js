import { RuleElementPTU } from "./base.js";

/**
 * Epopee: removes, from the actor that carries the rule, the Effects of a given slug when a
 * move is resolved - the counter of a Damage Base that "returns to its base value if the
 * move misses" (Taillade, Rollout, Ice Ball, Strafing). Written on the move, like
 * ApplyEffect; run by PTUMove#resolveUse for the domains `<id>-resolved`, `<id>-missed`
 * (and the same with the move's slug).
 *
 *   { "key": "RemoveEffect", "selectors": ["{item|id}-missed"], "effect": "effet-compteur-de-taillade" }
 */
class RemoveEffectRuleElement extends RuleElementPTU {
    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;
        return {
            ...super.defineSchema(),
            // `system.slug` of the Effects to remove.
            effect: new fields.StringField({ required: true, nullable: false, blank: false, initial: undefined }),
            selectors: new fields.ArrayField(
                new fields.StringField({ required: true, blank: false, initial: undefined }),
            ),
        };
    }

    /** @override */
    beforePrepareData() {
        if (this.ignored) return;

        const selectors = this.selectors.map(s => this.resolveInjectedProperties(s)).filter(s => !!s);
        if (selectors.length === 0) {
            return this.failValidation("must have at least one selector");
        }

        const slug = String(this.resolveInjectedProperties(this.effect) ?? "");
        for (const selector of selectors) {
            const construct = (options = {}) => this.test(options.test ?? this.actor.getRollOptions()) ? slug : null;
            (this.actor.synthetics.removeEffects[selector] ??= []).push(construct);
        }
    }
}

export { RemoveEffectRuleElement }
