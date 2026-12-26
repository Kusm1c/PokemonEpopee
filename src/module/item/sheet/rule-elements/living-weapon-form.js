import { RuleElementForm } from "./base.js";
import { LIVING_WEAPON_SLOTS, cleanWielders } from "../../../actor/pokemon/living-weapon-slots.js";

/**
 * Editor of a LivingWeapon rule (Arme Vivante): its places, the Capacities it gives and its Wielders,
 * all editable by hand. On a Pokémon, the Capacities are picked from the ones it has; elsewhere
 * (a compendium entry) they are typed as slugs.
 */
class LivingWeaponForm extends RuleElementForm {
    /** @override */
    get template() {
        return "systems/pe/static/templates/item/rules/living-weapon.hbs";
    }

    /** @override */
    async getData() {
        const data = await super.getData();
        const actor = this.item.actor?.type === "pokemon" ? this.item.actor : null;

        let known = [];
        if (actor) {
            const { eligibleMoves } = await import("../../../actor/pokemon/living-weapon.js");
            known = eligibleMoves(actor);
        }
        const slots = LIVING_WEAPON_SLOTS.map((key) => {
            const value = this.rule.moves?.[key] ?? "";
            const options = known.map((move) => ({ value: move.slug, label: move.name, selected: move.slug === value }));
            // A Capacity the Pokémon no longer has stays visible, so that opening the sheet does not drop it.
            if (value && !options.some((option) => option.selected)) options.push({ value, label: value, selected: true });
            return { key, value, options };
        });

        const wielders = await Promise.all(cleanWielders(this.rule.wielders).map(async (uuid) => {
            const document = await fromUuid(uuid).catch(() => null);
            return { uuid, name: document?.name ?? null, img: document?.img ?? null };
        }));

        return {
            ...data,
            actor: !!actor,
            slots,
            wielders,
            wieldersText: cleanWielders(this.rule.wielders).join("\n")
        };
    }

    /** @override */
    _updateObject(formData) {
        const slots = formData.slots;
        if (slots === "" || slots === undefined || slots === null) delete formData.slots;
        else formData.slots = this.coerceNumber(slots);

        // One slug per place; an empty place is not written.
        const moves = {};
        for (const key of LIVING_WEAPON_SLOTS) {
            const slug = String(formData.moves?.[key] ?? "").trim();
            if (slug) moves[key] = slug;
        }
        formData.moves = moves;

        // One UUID per line (or separated by commas).
        const text = typeof formData.wielders === "string" ? formData.wielders : (formData.wielders ?? []).join("\n");
        formData.wielders = cleanWielders(text.split(/[\n,;]+/));
    }
}

export { LivingWeaponForm };
