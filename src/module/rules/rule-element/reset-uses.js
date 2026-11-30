import { RuleElementPTU } from "./base.js";
import { PERIODS, resetUses } from "../../usage/engine.js";
import { localize } from "../../i18n.js";

/**
 * Epopee: refill usage pools when the item carrying the rule is created on an actor.
 *
 *     { "key": "ResetUses", "period": "eot", "itemTypes": ["move"] }
 *
 * `period` is one of "eot", "turn", "scene", "daily": the pools that reset on it are
 * refilled (only those: a "scene" reset does not refill the EOT moves here, unlike the end
 * of a scene). `itemTypes` limits it to some item types. Used by an Effect such as
 * En avant !, which gives a Pokémon back its EOT Capacities.
 */
class ResetUsesRuleElement extends RuleElementPTU {
    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;
        return {
            ...super.defineSchema(),
            period: new fields.StringField({ required: true, nullable: false, blank: false, initial: PERIODS.EOT, choices: Object.values(PERIODS) }),
            itemTypes: new fields.ArrayField(new fields.StringField({ required: true, blank: false }), { required: false, initial: [] })
        };
    }

    /** @override */
    onCreate() {
        if (this.ignored) return;
        if (!this.predicate.test(this.actor.getRollOptions())) return;

        // onCreate cannot wait; the refill runs on its own.
        const actor = this.actor;
        const label = this.label;
        resetUses(actor, this.period, false, { types: this.itemTypes }).then((refilled) => {
            if (!refilled.length) return;
            const content = localize("PTU.Epopee.Usage.ResetByRule", { actor: actor.name, source: label, items: refilled.join(", ") });
            const whisper = game.users.filter((u) => actor.testUserPermission(u, "OWNER")).map((u) => u.id);
            ChatMessage.create({ content, speaker: ChatMessage.getSpeaker({ actor }), whisper });
        }).catch((error) => console.error("PokemonEpopee | ResetUses failed:", error));
    }
}

export { ResetUsesRuleElement };
