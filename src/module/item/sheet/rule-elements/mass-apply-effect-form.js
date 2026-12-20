import { RuleElementForm } from './base.js';

/** Editor of a MassApplyEffect rule (PTR 4.5.0 mass-apply-effect-form.js, Épopée modes). */
class MassApplyEffectForm extends RuleElementForm {
    /** @override */
    get template() {
        return "systems/pe/static/templates/item/rules/mass-apply-effect.hbs";
    }

    /** @override */
    async getData() {
        const data = await super.getData();
        const uuid = this.rule.uuid ? String(this.rule.uuid) : null;
        const granted = uuid && !uuid.includes("{") ? await fromUuid(uuid).catch(() => null) : null;

        if (this.rule.predicate === undefined) this.updateItem({ predicate: [] });
        if (this.rule.targetPredicate === undefined) this.updateItem({ targetPredicate: [] });

        return {
            ...data,
            granted,
            modes: ["party", "allies", "enemies", "emanation"],
            alliances: ["all", "allies", "enemies"],
            predicationIsMultiple: Array.isArray(this.rule.predicate) && this.rule.predicate.every(p => typeof p === "string"),
            targetPredicationIsMultiple: Array.isArray(this.rule.targetPredicate) && this.rule.targetPredicate.every(p => typeof p === "string"),
            isEmanation: this.rule.mode === "emanation",
        };
    }

    /** @override */
    activateListeners(html) {
        const toggle = (field) => {
            const value = this.rule[field];
            const next = Array.isArray(value)
                ? { "and": value.length ? value : [] }
                : value?.["and"]?.length ? value["and"] : [];
            this.updateItem({ [field]: next });
        };
        html.querySelector("[data-action=toggle-predicate]")?.addEventListener("click", () => toggle("predicate"));
        html.querySelector("[data-action=toggle-target-predicate]")?.addEventListener("click", () => toggle("targetPredicate"));
    }

    /** @override */
    _updateObject(formData) {
        if (typeof formData.uuid === "string") {
            formData.uuid = formData.uuid.trim();
            if (formData.uuid === "") delete formData.uuid;
        }
        if (formData.range !== undefined && formData.range !== "") formData.range = this.coerceNumber(formData.range);
        else delete formData.range;
        if (!formData.includeSelf) delete formData.includeSelf;
        if (formData.alliance === "all") delete formData.alliance;

        for (const field of ["predicate", "targetPredicate"]) {
            if (Array.isArray(formData[field]) && formData[field].every(p => !!p.value)) {
                formData[field] = formData[field].map(s => s.value).filter(s => !!s);
            }
            if (typeof formData[field] === "string") {
                if (formData[field].trim() === "") delete formData[field];
                else {
                    try { formData[field] = JSON.parse(formData[field]); }
                    catch { /* the sheet reports the syntax error */ }
                }
            }
        }
    }
}

export { MassApplyEffectForm };
