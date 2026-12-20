/**
 * Epopee: the "Fiches d'espèce non scannées" menu. For each element of a species sheet,
 * from when players see it: always, once the species is seen (scanned), once it is owned
 * (captured), or never (GM only).
 */
import { localize } from "../../i18n.js";
import { VISIBILITY_ELEMENTS, VISIBILITY_LEVELS, defaultVisibility, visibilityTable } from "./visibility.js";

const K = "PTU.Epopee.SpeciesVisibility";

export class SpeciesVisibilityMenu extends FormApplication {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: "pe-species-visibility",
            classes: ["pe-settings-menu", "pe-species-visibility"],
            title: localize(`${K}.Name`),
            template: "systems/pe/static/templates/config/settings/species-visibility.hbs",
            width: 560,
            height: "auto",
            closeOnSubmit: true,
            submitOnChange: false
        });
    }

    getData() {
        const table = this._preview ?? visibilityTable();
        const levels = Object.keys(VISIBILITY_LEVELS).map((level) => ({ value: level, label: localize(`${K}.Level.${level}`) }));
        const groups = [];
        for (const element of VISIBILITY_ELEMENTS) {
            let group = groups.find((g) => g.key === element.group);
            if (!group) groups.push(group = { key: element.group, label: localize(`${K}.Group.${element.group}`), elements: [] });
            group.elements.push({
                key: element.key,
                label: localize(`${K}.Element.${element.key}`),
                hint: localize(`${K}.Hint.${element.key}`),
                value: table[element.key],
                isDefault: table[element.key] === element.default,
                levels: levels.map((level) => ({ ...level, selected: level.value === table[element.key] }))
            });
        }
        return { groups, intro: localize(`${K}.Intro`) };
    }

    activateListeners(html) {
        super.activateListeners(html);
        html.find("button[name='reset']").on("click", (event) => {
            event.preventDefault();
            this._preview = defaultVisibility();
            this.render();
        });
    }

    async _updateObject(_event, formData) {
        const table = defaultVisibility();
        for (const key of Object.keys(table)) {
            if (formData[key] in VISIBILITY_LEVELS) table[key] = formData[key];
        }
        this._preview = null;
        await game.settings.set("pe", "speciesVisibility", table);
    }
}
