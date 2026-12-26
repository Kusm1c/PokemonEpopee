import { RuleElementPTU } from "./base.js";

/**
 * Epopee: the rule of the Arme Vivante (Living Weapon) Aptitude. It holds its data, which a person may
 * edit by hand on the item (rule editor of the item sheet, or the JSON):
 *
 * - `slots`: how many Capacities the Wielder gets (1 to 3); empty = by evolutionary stage (Monorpale 1,
 *   Dimoclès 2, Exagide 3). The places beyond it are locked.
 * - `moves`: the Capacities of the Pokémon given to the Wielder, by place: `{base, quality, complex}`,
 *   each the slug of one of its Capacities (natural or learnt technical).
 * - `wielders`: the actors that hold a copy of those Capacities (UUIDs). Each copy is named
 *   `<Capacity> [<Aptitude> - <Pokémon>]` and follows the Pokémon's Capacity when it changes.
 *
 * The rule does nothing by itself at runtime: actor/pokemon/living-weapon.js reads it, the window that
 * picks the Capacities writes it, and scripts/hooks/living-weapon.js keeps the copies up to date after
 * any change, whoever made it. A rule that is ignored (item disabled, predicate failing) gives nothing.
 */
class LivingWeaponRuleElement extends RuleElementPTU {
    /** @override */
    static defineSchema() {
        const { NumberField, ObjectField, ArrayField, StringField } = foundry.data.fields;
        return {
            ...super.defineSchema(),
            slots: new NumberField({ required: false, nullable: true, integer: true, min: 1, max: 3, initial: null }),
            moves: new ObjectField({ required: false, nullable: false, initial: () => ({}) }),
            wielders: new ArrayField(new StringField({ required: true, nullable: false, blank: false }), { required: false, initial: () => [] })
        };
    }
}

export { LivingWeaponRuleElement };
