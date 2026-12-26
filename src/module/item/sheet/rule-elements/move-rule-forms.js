import { HAZARD_DEFINITIONS, WALL_DEFINITIONS } from "../../../environment/definitions.js";
import { localize } from "../../../i18n.js";
import { STAGE_STATS } from "../../../moves/formula.js";
import { BONUSES, HP_UNITS, MOMENTS, RECIPIENTS, STATUSES, VIRTUAL_STATS, describe } from "../../../moves/outcomes.js";
import { PRESETS, TYPES, choicesOf } from "../../../moves/variants.js";
import { RuleElementForm } from "./base.js";

const K = "PTU.Epopee.MoveRules";
const options = (values, selected, label) => values.map((value) => ({ value, label: label(value), selected: Array.isArray(selected) ? selected.includes(value) : value === (selected ?? "") }));
const typeName = (type) => game.i18n.localize(`PTU.Type.${type.toLowerCase()}`);
const isTagList = (predicate) => Array.isArray(predicate) && predicate.every((p) => typeof p === "string");

/** What the three editors of move rules share: the condition, and dropping what is empty. */
class MoveRuleForm extends RuleElementForm {
    /** @override */
    async getData() {
        const predicate = this.rule.predicate ?? [];
        return { ...await super.getData(), tagList: isTagList(predicate), predicate: JSON.stringify(predicate), hasPredicate: !!Object.keys(predicate).length };
    }

    /** @override */
    activateListeners(html) {
        html.querySelector("[data-action=toggle-predicate]")?.addEventListener("click", () => {
            const predicate = this.rule.predicate ?? [];
            this.updateItem({ predicate: isTagList(predicate) ? { and: predicate } : predicate.and ?? [] });
        });
    }

    /** @override */
    _updateObject(rule) {
        if (Array.isArray(rule.predicate)) rule.predicate = rule.predicate.map((p) => p?.value ?? p).filter(Boolean);
        for (const [key, value] of Object.entries(rule)) {
            if (value === "" || value === null || value === false) delete rule[key];
        }
    }

    numbers(rule, keys) {
        for (const key of keys) if (rule[key] !== undefined) rule[key] = this.coerceNumber(rule[key]);
    }
}

/** "Effet de Capacité": when, to whom, what - lists, no selector to write. */
class MoveEffectForm extends MoveRuleForm {
    /** @override */
    get template() {
        return "systems/pe/static/templates/item/rules/move-effect.hbs";
    }

    /** @override */
    async getData() {
        const { rule } = this;
        const statuses = Object.fromEntries(Object.entries(STATUSES).map(([slug, id]) => [slug, fromUuidSync(`Compendium.pe.effects.Item.${id}`, { strict: false })?.name ?? slug]));
        const byName = Object.keys(statuses).sort((a, b) => statuses[a].localeCompare(statuses[b]));
        const cureName = (slug) => ["all", "persistent"].includes(slug) ? localize(`${K}.CureGroup.${slug}`) : statuses[slug] ?? slug;
        const units = (selected) => options(HP_UNITS, selected ?? "max", (u) => localize(`${K}.Unit.${u}`));
        return {
            ...await super.getData(),
            summary: describe(rule),
            whens: options(MOMENTS, rule.on ?? "hit", (v) => localize(`${K}.When.${v}`)),
            whos: options(RECIPIENTS, rule.affects ?? "target", (v) => localize(`${K}.WhoName.${v}`)),
            nearby: !["target", "user"].includes(rule.affects ?? "target"),
            bonuses: Object.keys(BONUSES).map((key) => ({ key, label: localize(`${K}.Bonus.${key}`), value: rule.bonuses?.[key] ?? "" })),
            statuses: options(byName, rule.status, (s) => statuses[s]),
            cures: options(["all", "persistent", ...byName], rule.cure ?? [], cureName),
            stages: [...STAGE_STATS, ...VIRTUAL_STATS].map((stat) => ({ stat, label: localize(`${K}.Stat.${stat}`), value: rule.stages?.[stat] ?? "" })),
            hpUnits: units(rule.hpUnit),
            tempHpUnits: units(rule.tempHpUnit),
            trades: options(["copy", "swap", "invert"], rule.trade, (v) => localize(`${K}.Trade.${v}`)),
            tradeStats: options(STAGE_STATS, rule.tradeStats ?? [], (stat) => localize(`${K}.Stat.${stat}`)),
            clears: options(["all", "raised", "lowered"], rule.clearStages, (v) => localize(`${K}.ClearStages.${v}`)),
            hazards: options([...Object.keys(HAZARD_DEFINITIONS), ...Object.keys(WALL_DEFINITIONS)], rule.hazard, (h) => (HAZARD_DEFINITIONS[h] ?? WALL_DEFINITIONS[h]).label),
            ends: options(["weather", "field", "all"], rule.endEnvironment, (v) => localize(`${K}.EndEnvironment.${v}`)),
            question: rule.label === this.item.name ? "" : rule.label,
            granted: rule.uuid ? await fromUuid(rule.uuid).catch(() => null) : null,
            typeChanges: options(["add", "set", "lose"], rule.typeChange, (v) => localize(`${K}.TypeChangeName.${v}`)),
            types: options(["choose", "move", ...TYPES], rule.type, (t) => t === "choose" ? localize(`${K}.TypeChoose`) : t === "move" ? localize(`${K}.TypeOfMove`) : typeName(t)),
            more: !!(Object.keys(rule.bonuses ?? {}).length || rule.trade || rule.typeChange || rule.cure?.length || rule.clearStages || rule.tempHp || rule.uuid || rule.hazard || rule.endEnvironment || rule.note),
            advanced: !!(rule.choice || rule.optional || rule.random || rule.chance || rule.predicate?.length || Object.keys(rule.predicate ?? {}).length || rule.ignoreImmunity)
        };
    }

    /** @override */
    activateListeners(html) {
        super.activateListeners(html);
        // An Effect, a weather or a terrain dropped anywhere on the rule.
        html.addEventListener("drop", async (event) => {
            let data = null;
            try { data = JSON.parse(event.dataTransfer.getData("text/plain")); } catch { return; }
            if (data?.type !== "Item" || !data.uuid) return;
            event.preventDefault();
            event.stopPropagation();
            const item = await fromUuid(data.uuid);
            if (!["effect", "condition"].includes(item?.type)) return ui.notifications.warn(localize(`${K}.DropEffect`));
            const slug = Object.keys(STATUSES).find((s) => data.uuid.endsWith(`.${STATUSES[s]}`));
            this.updateItem(slug ? { status: slug } : { uuid: data.uuid });
        });
    }

    /** @override */
    _updateObject(rule) {
        super._updateObject(rule);
        this.numbers(rule, ["range", "radius", "rounds", "hp", "tempHp", "hazardCount", "chance"]);
        const stages = Object.fromEntries(Object.entries(rule.stages ?? {}).map(([stat, n]) => [stat, Math.trunc(Number(n) || 0)]).filter(([, n]) => n));
        if (Object.keys(stages).length) rule.stages = stages;
        else delete rule.stages;
        const bonuses = Object.fromEntries(Object.entries(rule.bonuses ?? {}).map(([key, n]) => [key, Number(n) || 0]).filter(([, n]) => n));
        if (Object.keys(bonuses).length) rule.bonuses = bonuses;
        else delete rule.bonuses;
        if (["target", "user", undefined].includes(rule.affects)) delete rule.radius;
        rule.cure = [rule.cure ?? []].flat().filter(Boolean);
        if (!rule.cure.length) delete rule.cure;
        rule.tradeStats = [rule.tradeStats ?? []].flat().filter(Boolean);
        if (!rule.trade || !rule.tradeStats.length) delete rule.tradeStats;
        if (rule.hp === undefined) delete rule.hpUnit;
        if (rule.tempHp === undefined) delete rule.tempHpUnit;
        if (!rule.hazard) delete rule.hazardCount;
    }
}

/** "Variante de Capacité": a ready-made list, or one's own. */
class MoveVariantForm extends MoveRuleForm {
    /** @override */
    get template() {
        return "systems/pe/static/templates/item/rules/move-variant.hbs";
    }

    /** @override */
    async getData() {
        const { rule } = this;
        const custom = Array.isArray(rule.choices);
        const known = choicesOf(rule, { userTypes: this.item.actor?.types ?? [] });
        const list = custom ? rule.choices : [];
        return {
            ...await super.getData(),
            custom,
            follows: ["weather", "terrain"].includes(rule.choices),
            presets: options([...PRESETS, "custom"], custom ? "custom" : rule.choices ?? "category", (p) => localize(`${K}.Preset.${p}`)),
            selections: options(known.map((c) => c.value), rule.selection, (v) => { const c = known.find((k) => k.value === v); return localize(c.label || v); }),
            choices: list.map((choice, i) => ({
                i, ...choice,
                predicate: choice.predicate && Object.keys(choice.predicate).length ? JSON.stringify(choice.predicate) : "",
                types: options([...TYPES, "Shadow", "Nuclear"].filter((t) => CONFIG.PTU.data.typeEffectiveness[t]), choice.type, typeName),
                categories: options(["Physical", "Special", "Status"], choice.category, (c) => localize(`${K}.Category.${c}`)),
                stats: options(["highest", "atk", "def", "spatk", "spdef", "spd", "target:atk", "target:spatk"], choice.attackStat, (s) => localize(`${K}.AttackStat.${s.replace(":", "-")}`)),
                defenses: options(["def", "spdef"], choice.defenseStat, (s) => localize(`${K}.DefenseStat.${s}`))
            }))
        };
    }

    /** @override */
    activateListeners(html) {
        super.activateListeners(html);
        const write = (choices) => {
            const rules = this.item.toObject().system.rules;
            rules[this.index] = { ...this.rule, choices };
            this.item.update({ "system.rules": rules });
        };
        html.querySelector("[data-action=add-choice]")?.addEventListener("click", () => write([...this.rule.choices, { label: "" }]));
        for (const button of html.querySelectorAll("[data-action=remove-choice]")) {
            button.addEventListener("click", () => write(this.rule.choices.filter((_, i) => i !== Number(button.dataset.choice))));
        }
    }

    /** @override */
    _updateObject(rule) {
        const { preset } = rule;
        delete rule.preset;
        super._updateObject(rule);
        this.numbers(rule, ["damageBase"]);
        if (preset && preset !== "custom") rule.choices = preset;
        // Opening a ready-made list by hand keeps what it held, to start from.
        else if (preset === "custom" && typeof rule.choices === "string") rule.choices = choicesOf(rule, { userTypes: this.item.actor?.types ?? [] }).map((c) => ({ ...c, label: localize(c.label) }));
        else if (rule.choices && typeof rule.choices === "object") {
            rule.choices = Object.values(rule.choices).map((choice) => {
                const clean = Object.fromEntries(Object.entries(choice).filter(([, v]) => v !== "" && v !== null && v !== undefined));
                for (const key of ["damageBase", "ac"]) if (clean[key] !== undefined) clean[key] = this.coerceNumber(clean[key]);
                if (typeof clean.predicate === "string") {
                    try { clean.predicate = JSON.parse(clean.predicate); }
                    catch { clean.predicate = clean.predicate.split(",").map((p) => p.trim()).filter(Boolean); }
                }
                return clean;
            });
        }
        if (rule.choices === undefined || rule.choices.length === 0) rule.choices = Array.isArray(rule.choices) ? [{ label: "" }] : "category";
    }
}

/** "Base de Dégâts calculée". */
class MoveDamageBaseForm extends MoveRuleForm {
    /** @override */
    get template() {
        return "systems/pe/static/templates/item/rules/move-damage-base.hbs";
    }

    /** @override */
    _updateObject(rule) {
        super._updateObject(rule);
        this.numbers(rule, ["value", "min", "max"]);
        rule.value ??= "1";
    }
}

export { MoveEffectForm, MoveVariantForm, MoveDamageBaseForm };
