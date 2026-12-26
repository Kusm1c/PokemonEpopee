import { ResolvableValueField } from "../../system/schema-data-fields.js";
import { RuleElementPTU } from "./base.js";

/**
 * Epopee: a move that is not always the same. When it is used, the player picks a variant and the
 * whole roll follows it (moves/variants.js):
 *
 *   { "key": "MoveVariant", "choices": "category" }     Physical or Special (Draco-Rage)
 *   { "key": "MoveVariant", "choices": "type" }         any type (Jugement)
 *   { "key": "MoveVariant", "choices": "type", "remember": true }  picked once (Puissance Cachée)
 *   { "key": "MoveVariant", "choices": "weather", "damageBase": 10 }  follows the weather, no question
 *   { "key": "MoveVariant", "choices": [ { "label": "...", "type": "Water", "damageBase": 9, "predicate": [] } ] }
 */
class MoveVariantRuleElement extends RuleElementPTU {
    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;
        return {
            ...super.defineSchema(),
            choices: new ResolvableValueField({ required: false, nullable: false, initial: "category" }),
            // "As it is" is offered too.
            optional: new fields.BooleanField({ required: false, initial: false }),
            // The first choice whose predicate passes, without asking.
            auto: new fields.BooleanField({ required: false, initial: false }),
            // A die picks.
            random: new fields.BooleanField({ required: false, initial: false }),
            // The first pick is kept on this copy of the move.
            remember: new fields.BooleanField({ required: false, initial: false }),
            selection: new fields.StringField({ required: false, nullable: true, blank: true, initial: null }),
            // For the "weather" and "terrain" lists: the Damage Base when there is one to follow.
            damageBase: new ResolvableValueField({ required: false, nullable: true, initial: null })
        };
    }
}

export { MoveVariantRuleElement };
