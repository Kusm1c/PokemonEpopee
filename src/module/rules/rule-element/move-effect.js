import { MOMENTS, RECIPIENTS, describe } from "../../moves/outcomes.js";
import { ResolvableValueField } from "../../system/schema-data-fields.js";
import { RuleElementPTU } from "./base.js";

/**
 * Epopee: one thing a move does besides its damage. One rule says when, to whom and what; everything
 * is picked from lists in the sheet (item/sheet/rule-elements/move-effect-form.js), without selectors
 * nor an Effect to create first:
 *
 *   { "key": "MoveEffect", "status": "burned", "range": 90 }                         Brûlé sur 90+
 *   { "key": "MoveEffect", "on": "use", "affects": "user", "stages": { "atk": 2 } }  +2 MdS ATQ
 *   { "key": "MoveEffect", "affects": "user", "hp": 50, "hpUnit": "damage" }         drain
 *
 * On a move, it is about that move. On anything else (a Talent, an Effect), it is about every move of
 * the bearer that passes the predicate (["move:type:fire"]), or about what happens to the bearer:
 *
 *   { "key": "MoveEffect", "on": "struck", "status": "paralysis", "predicate": ["move:range:melee"] }   Statik
 *   { "key": "MoveEffect", "on": "activate", "stages": { "atk": -1 } }                                  Intimidation
 *   { "key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": { "spd": 1 } }                Turbo
 *   { "key": "MoveEffect", "on": "enter", "affects": "around", "radius": 5, "stages": { "def": -1 } }   Épée du Fléau
 *
 * It only describes: moves/outcomes.js does the work, and its card can undo it.
 */
class MoveEffectRuleElement extends RuleElementPTU {
    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;
        const text = (options = {}) => new fields.StringField({ required: false, nullable: true, blank: true, initial: null, ...options });
        const amount = () => new ResolvableValueField({ required: false, nullable: true, initial: null });
        return {
            ...super.defineSchema(),
            // When: the move hits, is used (whoever it hits), or misses ; the bearer is hit, uses the
            // Talent, starts or ends its turn, enters the fight.
            on: new fields.StringField({ required: false, choices: MOMENTS, initial: "hit" }),
            // "on 70+": the accuracy d100, with the user's Effect Range. Empty: always.
            range: new fields.NumberField({ required: false, nullable: true, initial: null }),
            affects: new fields.StringField({ required: false, choices: RECIPIENTS, initial: "target" }),
            // For allies, foes, around: how far, in metres.
            radius: new fields.NumberField({ required: false, nullable: true, initial: null }),
            // Same text on several rules: the player picks one of them. Alone: asks before doing it.
            choice: text(),
            optional: new fields.BooleanField({ required: false, initial: false }),
            // On the rules of a same `choice`: a die picks, not the player.
            random: new fields.BooleanField({ required: false, initial: false }),
            // "Roll 1d100, on X or lower": the X, a number or a formula.
            chance: amount(),
            // What: any of these, together.
            status: text(),
            ignoreImmunity: new fields.BooleanField({ required: false, initial: false }),
            stages: new fields.ObjectField({ required: false, nullable: true, initial: () => ({}) }),
            // Fixed bonuses, in the same Effect: {"esquive": 15, "reduction": 5, "damage": 5...}.
            bonuses: new fields.ObjectField({ required: false, nullable: true, initial: () => ({}) }),
            // MdS of the target copied by the user, swapped between them, or turned over.
            trade: new fields.StringField({ required: false, nullable: true, blank: true, choices: ["copy", "swap", "invert"], initial: null }),
            tradeStats: new fields.ArrayField(new fields.StringField({ required: true, blank: false }), { required: false, initial: () => [] }),
            rounds: new fields.NumberField({ required: false, nullable: true, initial: null }),
            clearStages: text(),
            // "The target gains the Water type", "the user loses the Fire type".
            typeChange: text(),
            type: text(),
            hp: amount(),
            hpUnit: new fields.StringField({ required: false, choices: ["max", "current", "damage", "tick", "fragment", "flat"], initial: "max" }),
            tempHp: amount(),
            tempHpUnit: new fields.StringField({ required: false, choices: ["max", "current", "damage", "tick", "fragment", "flat"], initial: "max" }),
            cure: new fields.ArrayField(new fields.StringField({ required: true, blank: false }), { required: false, initial: () => [] }),
            uuid: text(),
            // Ends the weather, the field, or everything ("the Weather becomes Clear").
            endEnvironment: text(),
            // A hazard or a wall, placed with the mouse.
            hazard: text(),
            hazardCount: new fields.NumberField({ required: false, nullable: true, initial: null }),
            // Said on the card: what the table has to do by hand.
            note: text()
        };
    }

    /** One line that says what it does. */
    get summary() {
        return describe(this);
    }
}

export { MoveEffectRuleElement };
