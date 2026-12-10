import { localize } from "../../i18n.js";

/**
 * Epopee: which tabs and panels a Trainer sheet shows.
 *
 * A merchant, a quest giver or a passer-by only needs a name, a picture and what they
 * carry, so any tab and any panel can be switched off from the "Display" header button.
 * The choice is stored on the actor (`flags.pe.sheetLayout`), so everyone who opens that
 * sheet sees the same layout.
 *
 * Hidden panels are only hidden (display: none), never left out of the form: their named
 * inputs still submit their current value, so switching a panel off cannot wipe a field.
 *
 * In the template, a panel carries `data-sheet-block="<tab>.<block>"` (several elements may
 * share one id), and a wrapper that should vanish once everything in it is hidden carries
 * `data-sheet-group`.
 */

/**
 * Tabs in sheet order, each with its panels in reading order (main column, then side
 * column). `hidden: true` marks a panel that is off unless switched on.
 */
const TRAINER_SHEET_LAYOUT = [
    {
        id: "stats",
        labelKey: "PTU.Epopee.TabStatistics",
        blocks: [
            { id: "level" },
            { id: "conditions" },
            { id: "stats" },
            { id: "typing" },
            { id: "edges" },
            { id: "feats" },
            { id: "name" },
            { id: "gender" },
            { id: "hp" },
            { id: "portrait" },
            { id: "inventorySpace" },
            { id: "maxControl" },
            { id: "identity" },
            { id: "origin" }
        ]
    },
    {
        id: "actions",
        labelKey: "PTU.Epopee.TabActions",
        blocks: [
            { id: "commonMoves" },
            { id: "moves" },
            { id: "skills" },
            { id: "inventory" },
            { id: "name" },
            { id: "gender" },
            { id: "hp" },
            // New on this tab: off by default so the usual sheet looks as before, on in
            // the "Inventory only" preset so name, picture and items share one page.
            { id: "portrait", hidden: true },
            { id: "sheetButtons" },
            { id: "jirachi" },
            { id: "inventorySpace" },
            { id: "abilities" },
            { id: "capabilities" }
        ]
    },
    {
        id: "narrative",
        labelKey: "PTU.Epopee.TabNarrative",
        blocks: [
            { id: "honours" },
            { id: "physicalDescription" },
            { id: "characterTraits" },
            { id: "background" },
            { id: "goals" },
            { id: "connections" },
            { id: "preCampaignLore" },
            { id: "freeBlocks" }
        ]
    },
    {
        id: "extra",
        labelKey: "PTU.Epopee.TabMechanics",
        blocks: [
            { id: "modifiers" },
            { id: "options" },
            { id: "boss" }
        ]
    }
];

/** The layout the sheet had before this menu existed. */
function defaultLayout() {
    return {
        tabs: Object.fromEntries(TRAINER_SHEET_LAYOUT.map(tab => [tab.id, true])),
        blocks: Object.fromEntries(TRAINER_SHEET_LAYOUT.map(tab => [
            tab.id,
            Object.fromEntries(tab.blocks.map(block => [block.id, block.hidden !== true]))
        ]))
    };
}

/**
 * Ready-made layouts the menu offers. Each is a full layout, so applying one never
 * depends on what was ticked before.
 */
const PRESETS = {
    full: defaultLayout,
    inventoryOnly: () => {
        const layout = defaultLayout();
        for (const tab of Object.keys(layout.tabs)) layout.tabs[tab] = tab === "actions";
        for (const block of Object.keys(layout.blocks.actions)) {
            layout.blocks.actions[block] = ["name", "portrait", "inventory"].includes(block);
        }
        return layout;
    }
};

/**
 * The actor's layout: the stored choices over the defaults, so a panel added in a later
 * version shows up by default instead of reading as "off".
 */
function getSheetLayout(actor) {
    const layout = defaultLayout();
    const stored = actor?.getFlag?.("pe", "sheetLayout");
    if (!stored || typeof stored !== "object") return layout;

    for (const tab of Object.keys(layout.tabs)) {
        if (typeof stored.tabs?.[tab] === "boolean") layout.tabs[tab] = stored.tabs[tab];
        for (const block of Object.keys(layout.blocks[tab])) {
            const value = stored.blocks?.[tab]?.[block];
            if (typeof value === "boolean") layout.blocks[tab][block] = value;
        }
    }

    // A sheet with no tab at all could not be opened back to fix it.
    if (!Object.values(layout.tabs).some(Boolean)) layout.tabs.stats = true;
    return layout;
}

/**
 * Hide what the layout switches off, in a freshly rendered sheet.
 *
 * @param {ActorSheet} sheet
 * @param {JQuery|HTMLElement} html the sheet's rendered content
 */
function applySheetLayout(sheet, html) {
    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;
    const layout = getSheetLayout(sheet.actor);

    // Panels.
    for (const element of root.querySelectorAll("[data-sheet-block]")) {
        const [tab, block] = element.dataset.sheetBlock.split(".");
        const visible = layout.tabs[tab] !== false && layout.blocks[tab]?.[block] !== false;
        element.classList.toggle("pe-layout-hidden", !visible);
    }

    // Wrappers left empty: innermost first, so an emptied box can empty its column.
    const groups = [...root.querySelectorAll("[data-sheet-group]")].reverse();
    for (const group of groups) {
        const children = group.querySelectorAll("[data-sheet-block]");
        if (!children.length) continue;
        const anyVisible = [...children].some(child => !child.closest(".pe-layout-hidden"));
        group.classList.toggle("pe-layout-hidden", !anyVisible);
    }

    // A two-column grid with one column left gives that column the full width.
    for (const grid of root.querySelectorAll(".pe-layout, .pe-pair")) {
        const shown = [...grid.children].filter(child => !child.classList.contains("pe-layout-hidden"));
        grid.classList.toggle("pe-layout-single", shown.length === 1);
    }

    // Tabs.
    const tabs = TRAINER_SHEET_LAYOUT.map(tab => tab.id);
    for (const id of tabs) {
        const visible = layout.tabs[id] !== false;
        root.querySelectorAll(`nav.tabs .item[data-tab="${id}"], .sheet-body > .tab[data-tab="${id}"]`)
            .forEach(element => element.classList.toggle("pe-layout-hidden", !visible));
    }
    const visibleTabs = tabs.filter(id => layout.tabs[id] !== false);
    root.querySelector("nav.tabs")?.classList.toggle("pe-layout-hidden", visibleTabs.length <= 1);

    // Never leave the sheet open on a tab that is switched off.
    const tabset = sheet._tabs?.[0];
    if (tabset && !visibleTabs.includes(tabset.active)) {
        tabset.activate(visibleTabs[0]);
    }
}

/**
 * The "Display" window: one checkbox per tab and per panel, plus the presets.
 */
class SheetLayoutConfig extends FormApplication {
    /** @param {Actor} actor */
    constructor(actor, options = {}) {
        super(actor, options);
    }

    get actor() {
        return this.object;
    }

    /** @override */
    get id() {
        return `pe-sheet-layout-${this.actor.id}`;
    }

    /** @override */
    get title() {
        return localize("PTU.Epopee.Sheet.Layout.Title", { name: this.actor.name });
    }

    /** @override */
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            classes: ["pe", "sheet-layout-config"],
            template: "systems/pe/static/templates/config/sheet-layout-config.hbs",
            width: 560,
            height: "auto",
            resizable: true,
            closeOnSubmit: true,
            submitOnChange: false
        });
    }

    /** @override */
    getData(options = {}) {
        const layout = getSheetLayout(this.actor);
        return {
            ...super.getData(options),
            presets: Object.keys(PRESETS).map(id => ({
                id,
                label: localize(`PTU.Epopee.Sheet.Layout.Preset.${id}`),
                hint: localize(`PTU.Epopee.Sheet.Layout.Preset.${id}Hint`)
            })),
            tabs: TRAINER_SHEET_LAYOUT.map(tab => ({
                id: tab.id,
                label: localize(tab.labelKey),
                visible: layout.tabs[tab.id],
                blocks: tab.blocks.map(block => ({
                    id: block.id,
                    name: `blocks.${tab.id}.${block.id}`,
                    label: localize(`PTU.Epopee.Sheet.Layout.Block.${block.id}`),
                    visible: layout.blocks[tab.id][block.id]
                }))
            }))
        };
    }

    /** @override */
    activateListeners(html) {
        super.activateListeners(html);

        // A preset only ticks the boxes: nothing is saved until "Save", so it can be
        // adjusted first.
        html.find("[data-preset]").on("click", (event) => {
            event.preventDefault();
            const layout = PRESETS[event.currentTarget.dataset.preset]?.();
            if (!layout) return;
            this._fill(html, layout);
        });

        // A whole tab's panels at once.
        html.find("[data-toggle-tab]").on("click", (event) => {
            event.preventDefault();
            const tab = event.currentTarget.dataset.toggleTab;
            const boxes = html.find(`input[name^="blocks.${tab}."]`);
            const allOn = boxes.toArray().every(box => box.checked);
            boxes.prop("checked", !allOn);
            this._refreshDisabled(html);
        });

        html.find('input[name^="tabs."]').on("change", () => this._refreshDisabled(html));
        this._refreshDisabled(html);
    }

    _fill(html, layout) {
        for (const [tab, visible] of Object.entries(layout.tabs)) {
            html.find(`input[name="tabs.${tab}"]`).prop("checked", visible);
        }
        for (const [tab, blocks] of Object.entries(layout.blocks)) {
            for (const [block, visible] of Object.entries(blocks)) {
                html.find(`input[name="blocks.${tab}.${block}"]`).prop("checked", visible);
            }
        }
        this._refreshDisabled(html);
    }

    /** A hidden tab's panels are moot: grey them out, but keep their state. */
    _refreshDisabled(html) {
        html.find("[data-tab-section]").each((_, section) => {
            const on = section.querySelector('input[name^="tabs."]')?.checked !== false;
            section.classList.toggle("pe-layout-tab-off", !on);
        });
    }

    /** @override */
    async _updateObject(_event, formData) {
        const data = foundry.utils.expandObject(formData);
        const layout = defaultLayout();
        for (const tab of Object.keys(layout.tabs)) {
            layout.tabs[tab] = data.tabs?.[tab] === true;
            for (const block of Object.keys(layout.blocks[tab])) {
                layout.blocks[tab][block] = data.blocks?.[tab]?.[block] === true;
            }
        }

        // A sheet with no tab could not be opened back to fix it.
        if (!Object.values(layout.tabs).some(Boolean)) {
            ui.notifications.warn(localize("PTU.Epopee.Sheet.Layout.NoTab"));
            layout.tabs.stats = true;
        }

        await this.actor.update({ "flags.pe.sheetLayout": layout });
    }

    /** Open the window for an actor, or bring the one already open to the front. */
    static open(actor) {
        const open = Object.values(ui.windows).find(app => app instanceof SheetLayoutConfig && app.actor === actor);
        if (open) return open.bringToTop();
        return new SheetLayoutConfig(actor).render(true);
    }
}

export { TRAINER_SHEET_LAYOUT, PRESETS, defaultLayout, getSheetLayout, applySheetLayout, SheetLayoutConfig };
