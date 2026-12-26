import { ResolvableValueField } from "../../system/schema-data-fields.js";
import { RuleElementPTU } from "./base.js";

/**
 * Epopee: a Damage Base worked out when the move is used (moves/damage-base.js):
 *
 *   { "key": "MoveDamageBase", "value": "2*@target.weight" }
 *   { "key": "MoveDamageBase", "value": "@user.hpPercent", "steps": "0=20, 5=15, 10=10, 35=8, 70=4" }
 *   { "key": "MoveDamageBase", "value": "1d10", "min": 4 }
 */
class MoveDamageBaseRuleElement extends RuleElementPTU {
    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;
        return {
            ...super.defineSchema(),
            value: new ResolvableValueField({ required: false, nullable: false, initial: "1" }),
            // "from this value = this Damage Base", separated by commas; empty: the value itself.
            steps: new fields.StringField({ required: false, nullable: true, blank: true, initial: null }),
            min: new fields.NumberField({ required: false, nullable: true, initial: null }),
            max: new fields.NumberField({ required: false, nullable: true, initial: null })
        };
    }
}

export { MoveDamageBaseRuleElement };
