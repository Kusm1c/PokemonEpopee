import { sluggify } from "../../../util/misc.js";
import { PTUModifier } from "../../actor/modifiers.js";
import { ResolvableValueField } from "../../system/schema-data-fields.js";
import { RuleElementPTU } from "./base.js";
import { localize } from "../../i18n.js";

/**
 * The Effect Range a roll gains on its way to a "on 70+" threshold: the sheet's, plus what
 * the rules give this move, its category, its type or its frequency.
 */
function effectRangeBonus(actor, item, test) {
    const modifiers = [
        new PTUModifier({
            slug: "effect-range",
            label: localize("PTU.Epopee.Modifiers.EffectRange"),
            modifier: actor?.system?.modifiers?.effectRange?.total ?? 0,
        })
    ]
    if (actor?.synthetics) {
        modifiers.push(
            ...extractModifiers(actor.synthetics, [
                "effect-range",
                item?.id ? `${item.id}-effect-range` : [],
                item?.slug ? `${item.slug}-effect-range` : [],
                item?.system?.category ? `${sluggify(item.system.category)}-effect-range` : [],
                item?.system?.type ? `${sluggify(item.system.type)}-effect-range` : [],
                item?.system?.frequency ? `${sluggify(item.system.frequency)}-effect-range` : [],
            ].flat(), { test: test ?? actor.getRollOptions() })
        )
    }

    return Number(Object.values(
        modifiers.reduce((acc, mod) => {
            const key = mod.stackKey ?? mod.slug;
            if (!mod.ignored && !(acc[key] >= mod.modifier)) acc[key] = mod.modifier;
            return acc;
        }, {})
    ).reduce((acc, mod) => acc + mod, 0)) || 0;
}

class ApplyEffectRuleElement extends RuleElementPTU {
    constructor(source, item, options) {
        super(source, item, options);
    }

    /** @override */
    static defineSchema() {
        const { fields } = foundry.data;

        return {
            ...super.defineSchema(),
            uuid: new foundry.data.fields.StringField({ required: true, nullable: false, blank: false, initial: undefined }),
            affects: new fields.StringField({ required: true, choices: ["target", "origin"], initial: "target" }),
            selectors: new fields.ArrayField(
                new fields.StringField({ required: true, blank: false, initial: undefined }),
            ),
            range: new ResolvableValueField({ required: false, nullable: false, initial: undefined }),
            even: new fields.BooleanField({ required: false, nullable: false, initial: false }),
        };
    }

    /** @override */
    beforePrepareData() {
        if (this.ignored) return;

        const uuid = this.resolveInjectedProperties(this.uuid);

        const selectors = this.selectors.map(s => this.resolveInjectedProperties(s)).filter(s => !!s);
        if (selectors.length === 0) {
            return this.failValidation("must have at least one selector");
        }

        for (const selector of selectors) {
            const construct = async (options = {}) => {
                if (!this.test(options.test ?? this.actor.getRollOptions())) {
                    return null;
                }

                const grantedItem = await (async () => {
                    try {
                        return (await fromUuid(uuid))?.clone(this.overwrites ?? {}) ?? null;
                    }
                    catch (error) {
                        console.error(error);
                        return null;
                    }
                })();
                if (!(grantedItem instanceof CONFIG.PTU.Item.documentClass)) return null;

                if (this.even && Number(options.roll) % 2 !== 0) {
                    return null;
                }

                // Écran Poudre: spared by what depends on the accuracy roll of a damaging move.
                if (this.range && this.affects === "target" && [...(options.test ?? [])].includes("target:immunity:secondary")
                    && ![...(options.test ?? [])].includes("move:category:status")) return null;

                const effectRange = effectRangeBonus(this.actor, this.item, options.test);

                if (this.range && (Number(options.roll) + effectRange) < Number(this.range)) {
                    return null;
                }

                const itemObject = grantedItem.toObject();
                itemObject.system.effect ??= "";
                itemObject.system.effect += `<blockquote>Applied by ${this.label ?? this.item.name} from ${this.actor.name}</blockquote>`;

                return itemObject;
            }

            const synthetics = ((this.actor.synthetics.applyEffects[selector] ??= { target: [], origin: [] }));
            synthetics[this.affects].push(construct);
        }
    }
}

export { ApplyEffectRuleElement, effectRangeBonus }