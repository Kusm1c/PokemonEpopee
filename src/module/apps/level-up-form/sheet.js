import { LevelUpData } from "./document.js";
import { localize } from "../../i18n.js";

class LevelUpForm extends FormApplication {
    /** @override */
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            classes: ["pe", "pokemon", "level-up"],
            template: "systems/pe/static/templates/apps/level-up-form.hbs",
            width: 560,
            height: "auto",
            title: localize("PTU.Epopee.Apps.LevelUp.Title"),
            submitOnChange: true,
            submitOnClose : true,
            closeOnSubmit: false,
            dragDrop: [{ dropSelector: ".moves-dropzone"}, { dragSelector: ".ability .content-link", dropSelector: ".ability-header:has(.border.select)"}],
            resizable: true,
        });
    }

    constructor(pokemon, options) {
        super(pokemon, options);

        if(pokemon instanceof LevelUpData) {
            this.data = pokemon;
        }
        else {
            this.data = new LevelUpData(pokemon, options);
        }

        this.resolve = options.resolve;
        ui.windows[pokemon.sheet.appId]?.element?.css({"filter": "saturate(0.1) opacity(0.95)", "pointer-events": "none"})
    }

    /** @override */
    get title() {
        return this.data.targetStage
            ? localize("PTU.Epopee.Apps.LevelUp.EvolutionTitle")
            : localize("PTU.Epopee.Apps.LevelUp.Title");
    }

    /** @override */
    _canDragStart(selector) {
        return this.isEditable;
    }
    /** @override */
    _canDragDrop(selector) {
        return this.isEditable;
    }

    /** @override */
    getData() {
        const data = super.getData();
        
        return {
            ...data,
            data: this.data,
            cssClass: ``,
        };
    }

    /** @override */
    activateListeners($html) {
        super.activateListeners($html);

        $html.find(".pe-reset-level-points").on("click", (event) => {
            event.preventDefault();
            this.data.toggleLevelPointsReset();
            this.render(true);
        });

        this.#activateSpeciesDiff($html);

        $html.find('.stats .tooltip').tooltipster({
			theme: `tooltipster-shadow ball-themes ${this.ballStyle}`,
			position: 'top'
		});

        $html.find('.moves-dropzone').on('dragover', (event) => {
            event.preventDefault();
            event.currentTarget.classList.add("dragover");
        });

        $html.find('.moves-dropzone').on('dragleave', (event) => {
            event.preventDefault();
            if($(event.relatedTarget).closest(".moves-dropzone")[0] == event.currentTarget) return;
            event.currentTarget.classList.remove("dragover");
        });

        $html.find('#evolve-select').on('change', (event) => {
            event.preventDefault();
            if(event.currentTarget.value === this.data.evolutions.current.slug) return;
            const evolution = this.data.evolutions.available.find(e => e.slug == event.currentTarget.value);

            this.data.evolutions.current = evolution;
            this.render(true);
        });

        $html.find("button[type='submit']").on("click", () => this.close({properClose: true}));
    }

    /**
     * The floating list of what differs between the current species and the chosen one,
     * beside the species choice. It opens by itself when another species is picked.
     */
    #activateSpeciesDiff($html) {
        this.#closeSpeciesDiff();
        const button = $html.find(".pe-species-diff-toggle");
        if (!button.length) {
            this.shownDiff = null;
            return;
        }

        const content = $html.find(".pe-species-diff-content").html();
        button.tooltipster({
            theme: `tooltipster-shadow ball-themes ${this.data.ballStyle}`,
            side: ["right", "left", "bottom"],
            trigger: "custom",
            triggerOpen: { mouseenter: true, touchstart: true },
            triggerClose: { click: true, originClick: true, tap: true },
            interactive: true,
            contentAsHTML: true,
            content,
            maxWidth: 420
        });
        this.diffTooltip = button;

        const chosen = this.data.evolutions.current.slug;
        if (this.shownDiff !== chosen) {
            this.shownDiff = chosen;
            // Once the window has taken its place on screen.
            setTimeout(() => {
                if (this.diffTooltip === button && button[0].isConnected) button.tooltipster("open");
            }, 250);
        }
    }

    /** The list lives outside the window: it has to be taken down with it. */
    #closeSpeciesDiff() {
        const button = this.diffTooltip;
        this.diffTooltip = null;
        if (button?.hasClass("tooltipstered")) button.tooltipster("destroy");
    }

    /** @override */
    _onDragStart(event) {
        const li = event.currentTarget;
        const { category, type, uuid, slug} = li.parentElement.dataset;

        event.dataTransfer.setData('text/plain', JSON.stringify({
            uuid,
            slug,
            type,
            category
        }));
    }

    /** @override */
    async _onDrop(event) {
        const data = JSON.parse(event.dataTransfer.getData('text/plain'));
        $(event.currentTarget).removeClass("dragover");

        if(data.type == "Item" && data.uuid) {
            const zone = event.currentTarget?.dataset?.zone;
            if(!zone) return;

            if (!await this.data.moveDropped(data.uuid, zone)) return;
            return this.render(true);
        }

        if(data.type == "ability" && data.uuid && data.category) {
            const zone = event.currentTarget?.dataset?.zone;
            if(!zone || event.currentTarget?.classList?.contains("locked")) return;

            let current;
            if(this.data.abilities.current[zone]?.uuid) {
                current = foundry.utils.duplicate(this.data.abilities.current[zone]);
            }

            this.data.abilities.current[zone] = {uuid: data.uuid, category: data.category, slug: data.slug};

            this.data.abilities[data.category] = this.data.abilities[data.category].filter(a => a.uuid != data.uuid);
            if(current) this.data.abilities[current.category].push(current);
        }

        return this.render(true);
    }

    /** @override */
    async _updateObject(event, formData) {
        event.preventDefault();

        const data = foundry.utils.expandObject(formData);

        for(const [stat, value] of Object.entries(data.stats)) {
            this.data.stats[stat].newLevelUp = Number(value.newLevelUp) || 0;
        }

        return this.render(true);
    }

    /** @override */
    render(force = false, options = {}) {
        const localthis = this;
        this.data.refresh().then(() => localthis._render(force, options)).catch(err => {
            this._state = Application.RENDER_STATES.ERROR;
            Hooks.onError("Application#render", err, {
                msg: `An error occurred while rendering ${this.constructor.name} ${this.appId}`,
                log: "error",
                ...options
            });
            ui.windows[this.data.pokemon.sheet.appId]?.element?.css({"filter": "", "pointer-events": ""})
        });
        return this;
    }

    /** @override */
    async _renderInner(data) {
        const $html = await super._renderInner(data);
        for(const element of $html.find('.linked-item')) {
            const parent = element.parentElement;
			await CONFIG.PTU.util.Enricher.enrichContentLinks(element);

            if(parent.classList.contains("locked")) {
                $(parent).children().attr("draggable", false)
            } 
        }
        return $html;
    }

    /** @override */
    async close(options) {
        this.#closeSpeciesDiff();
        if(options?.properClose) {
            this.resolve(await this.data.finalize());
        }
        this.resolve();

        ui.windows[this.data.pokemon.sheet.appId]?.element?.css({"filter": "", "pointer-events": ""})
        return super.close({...options, force: true});
    }
}

export { LevelUpForm }