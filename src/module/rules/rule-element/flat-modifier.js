import { sluggify } from "../../../util/misc.js";
import { PTUModifier } from "../../actor/modifiers.js";
import { ResolvableValueField } from "../../system/schema-data-fields.js";
import { RuleElementPTU } from "./base.js";

class FlatModifierRuleElement extends RuleElementPTU {
    constructor(source, item, options) {
        super(source, item, options);
    }

    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;

        return {
            ...super.defineSchema(),
            selectors: new fields.ArrayField(
                new fields.StringField({ required: true, blank: false, initial: undefined }),
            ),
            min: new fields.NumberField({ required: false, nullable: false, initial: undefined }),
            max: new fields.NumberField({ required: false, nullable: false, initial: undefined }),
            force: new fields.BooleanField(),
            // Unset: hidden when its predicate fails, except a "manual" modifier - one the
            // player ticks in the roll dialog - which is always shown.
            hideIfDisabled: new fields.BooleanField({ required: false, nullable: true, initial: null }),
            // Unset: a modifier with an explicit slug does not stack with another of the
            // same slug (STAB); one without stacks with the copies from other items (two
            // "Ordre : Concentration" Effects). true / false force either way.
            stackable: new fields.BooleanField({ required: false, nullable: true, initial: null }),
            // The roll dialog shows "+???" and asks for the value when the line is ticked.
            variable: new fields.BooleanField({ required: false, nullable: false, initial: false }),
            value: new ResolvableValueField({ required: false, nullable: false, initial: undefined })
        };
    }

    /** Is the modifier offered unticked, for the player to tick (predicate "manual")? */
    get isManual() {
        const mentionsManual = (node) => {
            if (typeof node === "string") return node === "manual";
            if (Array.isArray(node)) return node.some(mentionsManual);
            if (node && typeof node === "object") return Object.values(node).some(mentionsManual);
            return false;
        };
        return mentionsManual(this._source?.predicate ?? this.predicate);
    }

    /** @override */
    beforePrepareData() {
        if (this.ignored) return;

        // The slug may carry injected values ("{item|flags.pe.rulesSelections.stat}-bonus").
        const explicitSlug = this.slug ? sluggify(String(this.resolveInjectedProperties(this.slug) ?? "")) : "";
        const slug = explicitSlug || sluggify(this.reducedLabel);
        const perItem = this.stackable ?? !explicitSlug;
        const stackKey = perItem ? `${slug}@${this.item.id ?? this.item.uuid}` : slug;
        const manual = this.isManual;
        const hideIfDisabled = manual ? false : (this.hideIfDisabled ?? true);

        const selectors = this.selectors.map(s => this.resolveInjectedProperties(s)).filter(s => !!s);
        if (selectors.length === 0) {
            return this.failValidation("must have at least one selector");
        }

        for (const selector of selectors) {
            const construct = (options = {}) => {
                const finalValue = (() => {
                    if (selector.includes("damage-dice")) {
                        options.evaluate = false;
                        return this.resolveValue(this.value, "", options);
                    }

                    if (this.variable && (this.value === undefined || this.value === null || this.value === "")) return 0;
                    const resolvedValue = Number(this.resolveValue(this.value, 0, options)) || 0;
                    const finalValue = Math.clamp(resolvedValue, this.min ?? resolvedValue, this.max ?? resolvedValue);
                    return finalValue;
                })();

                const modifier = new PTUModifier({
                    slug,
                    label: this.reducedLabel,
                    modifier: finalValue,
                    predicate: this.resolveInjectedProperties(this.predicate, options.injectables),
                    item: this.item,
                    force: this.force,
                    source: this.item.uuid,
                    hideIfDisabled,
                    stackKey,
                    manual,
                    variable: this.variable,
                    selector
                })
                if (options.test) modifier.test(options.test);
                return modifier;
            }

            const modifiers = (this.actor.synthetics.statisticsModifiers[selector] ??= []);
            modifiers.push(construct);
        }
    }
}

export { FlatModifierRuleElement }