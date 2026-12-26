import { MigrationBase } from "../base.js";
import { RULES_131 } from "../data/talents-131.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

/**
 * Epopee: the automations of the lot pe-talents-auto (MoveEffect on a Talent, protections), carried
 * to the Talents, Capacités and Effects already on actors.
 *
 * Only on a copy whose rules are still those of the old compendium. What a Talent gives when it is
 * created (its linked Capacité: GrantItem ; a choice: ChoiceSet) is left out: nothing would create it
 * here. Drag the Talent again from the compendium for those.
 */
class Migration131Talents extends MigrationBase {
    static version = 0.131;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if (!["ability", "move", "effect"].includes(item.type) || !item.system) return;
        const entry = RULES_131[sourceIdOf(item)];
        if (entry && sameRules(item.system.rules, entry.from)) item.system.rules = foundry.utils.deepClone(entry.to);
    }
}

export { Migration131Talents };
