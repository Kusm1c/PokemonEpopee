import { ResolvableValueField } from "../../system/schema-data-fields.js";
import { RuleElementPTU } from "./base.js";

class RollOptionRuleElement extends RuleElementPTU {
    constructor(source, item, options = {}) {
        const sourceValue = source.value;

        super({ priority: CONST.ACTIVE_EFFECT_MODES.OVERRIDE * 10, ...source }, item, options);

        this.value = typeof sourceValue === "string" ? sourceValue : !!(sourceValue?.value ?? true);

        if (!["boolean", "string", "undefined"].includes(typeof sourceValue)) {
            this.failValidation('The "value" property must be a boolean, string, or otherwise omitted.');
        }

        if (source.removeAfterRoll && !item.isOfType("effect")) {
            this.failValidation("removeAfterRoll may only be used on rule elements from effect items");
        }
    }

    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;
        return {
            ...super.defineSchema(),
            domain: new fields.StringField({
                required: true,
                nullable: false,
                initial: "all",
                // An injected value is allowed: "{item|id}-attack" is the attack roll of the
                // move that carries the rule (see #resolveDomain).
                validate: (v) => typeof v === "string" && /^(?:[-a-z0-9]|\{[a-z]+\|[\w.]+\})+$/.test(v) && /[a-z]/.test(v),
                validationError: "must be a string consisting of only lowercase letters, numbers, hyphens and injected values.",
            }),
            option: new fields.StringField({ required: true, nullable: false, blank: false }),
            removeAfterRoll: new fields.BooleanField({ required: false, nullable: false, default: false }),
            value: new ResolvableValueField({ required: false, nullable: false, initial: undefined }),
            // Epopee: offered as a checkbox in the roll dialog of the checks of its domain,
            // unticked; ticked, the option is added to that roll (and to its damage, for an
            // attack). "If used as a Pass Move, ..." (Frost Slash).
            toggleable: new fields.BooleanField({ required: false, nullable: false, initial: false })
        };
    }

    #resolveDomain() {
        return String(this.resolveInjectedProperties(this.domain) ?? "");
    }

    #resolveOption() {
        return this.resolveInjectedProperties(this.option)
            ?.replace(/[^-:\w]/g, "")
            .replace(/:+/g, ":")
            .replace(/-+/g, "-")
            .trim();
    }

    /** @override */
    onApplyActiveEffects(itemOnly = false) {
        // A toggle is only set by the player, in the roll dialog (toggleFor).
        if (this.toggleable) return;

        const domain = this.#resolveDomain();
        if (!this.test(this.actor.getRollOptions([domain]))) {
            return;
        }

        const { rollOptions } = this.actor;
        const domainRecord = (rollOptions[domain] ??= {});

        const itemRollOptions = this.item.rollOptions;
        const itemDomainRecord = (itemRollOptions[domain] ??= {});

        const option = (this.option = this.#resolveOption());

        if (!option) {
            this.failValidation(
                'The "option" property must be a string consisting of only letters, numbers, colons, and hyphens'
            );
            return;
        }

        const value = this.resolveValue();
        if(value) {
            if(!itemOnly) domainRecord[option] = value;
            itemDomainRecord[option] = value;
        }
    }

    /** @override */
    resolveValue() {
        return !!super.resolveValue(this.value);
    }

    /** @override */
    beforeRoll(domains, rollContext) {
        if (this.toggleable) return;
        const rollOptions = rollContext.options;
        if (!(this.test(rollOptions) && domains.includes(this.#resolveDomain()))) return;

        this.value = this.resolveValue();
        const option = this.#resolveOption();
        if (this.value) {
            rollOptions.add(option);
        } else {
            rollOptions.delete(option);
        }
    }

    /** @override */
    async afterRoll({domains, rollOptions}) {
        const option = this.#resolveOption();
        if(!this.ignored && this.removeAfterRoll && this.value && this.actor.items.has(this.item.id) && domains.includes(this.#resolveDomain()) && rollOptions.has(option)) {
            if(game.settings.get("pe", "automation.removeExpiredEffects")) {
                return await this.item.delete();
            }
            if(game.settings.get("pe", "automation.autoExpireEffects")) {
                return await this.item.update({"system.duration.value": -1, "system.expired": true});
            }
        }
    }

    /**
     * Epopee: the checkbox this rule offers in the dialog of a check, if it is a toggle,
     * its domain is one of the check's and its predicate passes.
     * @param {string[]} domains the check's selectors
     * @param {Set<string>} rollOptions the check's roll options
     * @returns {{option: string, label: string}|null}
     */
    toggleFor(domains, rollOptions) {
        if (!this.toggleable || this.ignored) return null;
        if (!domains.includes(this.#resolveDomain())) return null;
        if (!this.test(rollOptions)) return null;

        const option = this.#resolveOption();
        if (!option) return null;
        return { option, label: this.label || option };
    }
}

export { RollOptionRuleElement }
