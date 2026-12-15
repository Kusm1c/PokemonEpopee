import { localize } from "../../i18n.js";
import { createSection, isInventoryShared, setInventoryShared, prepareLinkedSections, isBuiltInCategory, DROP_CATEGORY, promptDeleteSection, promptConfigureSection } from "./inventory-sections.js";
class InventoryConfigSheet extends FormApplication {

    /** @override */
	static get defaultOptions() {
		return foundry.utils.mergeObject(super.defaultOptions, {
            title: localize("PTU.Epopee.Apps.InventoryConfig.Title"),
			classes: ['pe', 'sheet', 'actor', 'gen8', "inventory", "config"],
			template: 'systems/pe/static/templates/config/inventory-config-sheet.hbs',
			width: 600,
			height: 400,
            resizable: true,
            dragDrop: [{dragSelector: ".item-list .item", dropSelector: ".swsh-box, .item-list .item"}]
		});
	}

    /** @override */
	getData() {
		const data = super.getData();
		// data.dtypes = ['String', 'Number', 'Boolean'];

		// Setup Item Columns
        data.columns = this.object.actor.getFlag("pe", "itemColumns");
        const categories = new Set([...data.columns.available, ...data.columns.one, ...data.columns.two]);
        const extraCategories = new Set();

        for(const item of this.object.actor.itemTypes.item) {
            const cat = item.system.category || "Misc";
            if(categories.has(cat)) continue;
            extraCategories.add(cat);
        }
        data.columns.available = [...data.columns.available, ...extraCategories];

        data.ballStyle = this.object.ballStyle;

        // Epopee: the names the actor gave its sections, and which ones can be deleted
        // (the ones the player created).
        data.categoryLabels = prepareLinkedSections(this.object.actor).labels;
        data.shareInventory = isInventoryShared(this.object.actor);
        data.deletable = Object.fromEntries(
            [...data.columns.available, ...data.columns.one, ...data.columns.two]
                .map(category => [category, !isBuiltInCategory(category) && category !== DROP_CATEGORY])
        );

		return data;
	}

    /** @override */
    render(force = false, options = {}) {
        if ($(`.inventory.config form#${this.object.id}`).length > 0 && options.source !== this.id) {
            const appId = $(`.inventory.config form#${this.object.id}`).parents('[data-appid]').data('appid');
            ui.windows[appId].bringToTop();
            return;
        }

        super.render(force, options);

        return this;
    }

    activateListeners(html) {
		super.activateListeners(html);

        html.find('.move-available').click((ev) => this._moveCategory(ev, "available"));
        html.find('.move-one').click((ev) => this._moveCategory(ev, "one"));
        html.find('.move-two').click((ev) => this._moveCategory(ev, "two"));

        // Epopee: sections a player creates, renames and deletes.
        // Epopee: whether expedition inventories may show this character's inventory.
        html.find('input[name="shareInventory"]').change((ev) => setInventoryShared(this.object.actor, ev.currentTarget.checked));

        html.find('.add-section').click((ev) => this._addSection(ev, html));
        html.find('input[name="newSection"]').on('keydown', (ev) => {
            // Enter adds the section; it must not submit (and so close) the window.
            if (ev.key !== 'Enter') return;
            ev.preventDefault();
            this._addSection(ev, html);
        });
        html.find('.rename-section').click((ev) => this._configureSection(ev));
        html.find('.delete-section').click((ev) => this._deleteSection(ev));

        html.find('li.item[draggable="true"]').each((i, li) => {
            li.addEventListener('dragstart', this._dragStart.bind(this), false);
        });
    }

    _moveCategory(event, destination) {
        const column = event.currentTarget.parentElement.parentElement.dataset.column;
        const category = event.currentTarget.parentElement.parentElement.dataset.category;
        if(!destination || !column || !category) return;

        const columns = foundry.utils.duplicate(this.object.actor.getFlag("pe", "itemColumns"));
        columns[column] = columns[column].filter(c => c !== category);
        columns[destination].push(category);
        this.object.actor.setFlag("pe", "itemColumns", columns).then(() => this.render(true, {source: this.id}));
    }

    async _addSection(event, html) {
        event.preventDefault();
        const input = html.find('input[name="newSection"]');
        const key = await createSection(this.object.actor, input.val());
        if (!key) return;
        input.val("");
        this.render(true, {source: this.id});
    }

    async _configureSection(event) {
        event.preventDefault();
        const category = event.currentTarget.closest("li.item")?.dataset.category;
        if (!category) return;
        if (await promptConfigureSection(this.object.actor, category) !== null) this.render(true, {source: this.id});
    }

    async _deleteSection(event) {
        event.preventDefault();
        const category = event.currentTarget.closest("li.item")?.dataset.category;
        if (!category) return;
        if (await promptDeleteSection(this.object.actor, category)) this.render(true, {source: this.id});
    }

    _dragStart(event) {
        const li = event.currentTarget;
        const category = li.dataset.category;
        const column = li.dataset.column;

        event.dataTransfer.setData('text/plain', JSON.stringify({
            type: "category",
            source: this.id,
            category,
            column
        }));
    }

    /** @override */
    _onDrop(event) {
        const data = JSON.parse(event.dataTransfer.getData('text/plain'));
        if(data.type === "category" && !this._dropBlock) {
            const column = event.currentTarget.dataset.column;
            const category = event.currentTarget.dataset.category;
            const columns = foundry.utils.duplicate(this.object.actor.getFlag("pe", "itemColumns"));

            // Remove from old column
            columns[data.column] = columns[data.column].filter(c => c !== data.category);

            // If it's dropped on another category, insert it before that category
            if(category) 
                columns[column].splice(columns[column].indexOf(category), 0, data.category);
            // Otherwise, just push it to the end
            else 
                columns[column].push(data.category);

            this._dropBlock = true;

            // Save changes
            this.object.actor.setFlag("pe", "itemColumns", columns).then(() => {
                this.render(true, {source: this.id})
                this._dropBlock = false;
            });
        }
    }

    /** @override */
  async _updateObject() { }
}

export { InventoryConfigSheet }