import { localize } from "../../i18n.js";
import { sluggify } from "../../../util/misc.js";
import { contentLang } from "../../system/content-i18n.js";
import { speciesTooltipHtml } from "../../item/species/labels.js";
import { DEX_STATES, dexState, nextDexState, setDexStates, sharedDex } from "./shared-dex.js";

/** Index fields the grid needs: the full documents are only loaded to open a sheet. */
const FIELDS = ["system.number", "system.form", "system.types", "system.snippet", "system.sprite",
    "flags.pe.i18n.fr.system.snippet", "flags.pe.i18n.en.system.snippet"];
/** Shown only for a species whose sprite does not exist at all. */
const MISSING = "/systems/pe/static/css/images/icons/dex_icon.png";
/** Sprites loading at once in the background, once the visible ones are on screen. */
const BACKGROUND_CONCURRENCY = 6;

/**
 * Epopee: the Pokédex, shared by the whole table (see shared-dex.js).
 *
 * Left click opens the species sheet; right click cycles Unknown -> Seen -> Captured ->
 * Unknown. Hovering a seen or captured species shows its name, types and snippet.
 *
 * Sprites: each image points straight at its file - no request beforehand to test which
 * file exists, no placeholder while waiting. The ones on screen get their `src` first
 * (IntersectionObserver), the rest follow in the background a few at a time, so that
 * scrolling finds them ready. A file that does not exist falls back to the next candidate
 * extension, then to the Pokédex icon. What loaded is remembered for the session.
 */
class PTUDexSheet extends FormApplication {
    /** dexSlug -> {id, uuid, name, number, form, types, snippet, sprite} */
    static entries = new Map();
    static loading = null;
    /** dexSlug -> the image that loaded, for the rest of the session. */
    static resolved = new Map();
    /** The extension that worked last: tried first for the next sprite. */
    static preferredExtension = null;

    constructor(actor, ballStyle, options = {}) {
        super(actor ?? {}, options);
        this.ballStyle = ballStyle;

        /** @type {PTUActor|null} kept for the Trainer sheet's button; the Pokédex is shared. */
        this.actor = actor ?? null;
        if (this.actor && !this.allowedTypes.includes(this.actor.type)) throw Error(`Actor type ${this.actor.type} is not allowed for this sheet.`);

        this.hideSeen = false;
        this.hideOwned = false;
        this.hideUnknown = false;
        this.filter = "";

        PTUDexSheet.load().then(() => {
            if (this.rendered) this.render(false);
        });
    }

    get allowedTypes() {
        return ["character"]
    }

    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            title: "PTU.DexSheet.Title",
            id: "pe-pokedex",
            classes: ["pe", "sheet", "gen8", "dex"],
            width: 625,
            height: 775,
            template: 'systems/pe/static/templates/apps/dex-sheet.hbs',
            resizable: true,
            submitOnChange: true,
            submitOnClose: false,
            closeOnSubmit: false,
        });
    };

    /** The species of every Pokédex compendium, from their index (light), then the world's. */
    static load({ force = false } = {}) {
        if (this.loading && !force) return this.loading;
        this.loading = (async () => {
            const settings = game.settings.get("pe", "compendiumBrowserPacks")?.["species"] ?? {};
            const packs = Object.entries(settings).reduce((acc, [id, value]) => {
                if (id === "pe.species") {
                    if (value?.load === false) acc = acc.filter(p => p !== "pe.species");
                    return acc;
                }
                if (value?.load) acc.push(id);
                return acc;
            }, ["pe.species"]);
            if (packs.length === 0) {
                ui.notifications.error(localize("PTU.Epopee.Notify.NoSpeciesPack"));
                return;
            }
            const entries = new Map();
            for (const packId of packs) {
                const pack = game.packs.get(packId);
                if (!pack) continue;
                const index = await pack.getIndex({ fields: FIELDS });
                for (const entry of index) {
                    if (entry.type !== "species") continue;
                    const uuid = entry.uuid ?? `Compendium.${pack.collection}.Item.${entry._id}`;
                    entries.set(sluggify(entry.peBaseName ?? entry.name), this._entry(entry, uuid));
                }
            }
            this.entries = entries;
            this._addWorldSpecies();
        })();
        return this.loading;
    }

    static _entry(source, uuid) {
        const system = source.system ?? {};
        // The Dex keys species by their stored name; the name and snippet shown are localised.
        const lang = contentLang();
        const i18n = source.flags?.pe?.i18n ?? {};
        return {
            id: sluggify(source.peBaseName ?? source._source?.name ?? source.name),
            uuid,
            name: source.name,
            number: Number(system.number) || 0,
            form: system.form ?? "",
            types: system.types ?? [],
            snippet: i18n[lang]?.system?.snippet || i18n.en?.system?.snippet || system.snippet || "",
            sprite: system.sprite ?? {}
        };
    }

    /** Epopee: species created in the world show too, without a reload. */
    static _addWorldSpecies() {
        for (const species of game.items.filter(i => i.type === "species")) {
            this.entries.set(species.dexSlug, this._entry(species, species.uuid));
        }
    }

    /** The files a species' sprite may be in, most likely first (same names as PTUSpecies#getImagePath). */
    static imageCandidates(entry) {
        if (entry.sprite?.default) return [entry.sprite.default];
        const dir = String(game.settings.get("pe", "generation.defaultImageDirectory") ?? "");
        const useName = game.settings.get("pe", "generation.defaultPokemonImageNameType");
        const extension = String(game.settings.get("pe", "generation.defaultImageExtension") ?? "png").replace(/^\./, "");
        const base = `${dir.startsWith("/") ? "" : "/"}${dir}${dir.endsWith("/") ? "" : "/"}${useName ? entry.id : String(entry.number).padStart(3, "0")}${entry.form ? `_${entry.form}` : ""}`;
        const extensions = [...new Set([this.preferredExtension, extension, "webp", "png"].filter(Boolean))];
        return extensions.map(ext => `${base}.${ext}`);
    }

    /** @override */
    _canDragStart(selector) {
        return this.isEditable;
    }
    /** @override */
    _canDragDrop(selector) {
        return this.isEditable;
    }

    async getData() {
        const data = super.getData();
        data.ballStyle = this.ballStyle;
        data.isGM = game.user.isGM;

        PTUDexSheet._addWorldSpecies();
        const dex = sharedDex();
        const total = [...PTUDexSheet.entries.values()]
            .map((entry) => {
                const state = dexState(entry.id, dex);
                return {
                    id: entry.id,
                    uuid: entry.uuid,
                    name: entry.name,
                    number: entry.number,
                    state,
                    seen: state === DEX_STATES.SEEN,
                    owned: state === DEX_STATES.OWNED,
                    known: state !== DEX_STATES.UNKNOWN,
                    src: PTUDexSheet.resolved.get(entry.id) ?? "",
                    candidates: JSON.stringify(PTUDexSheet.imageCandidates(entry))
                };
            })
            .sort((a, b) => a.number - b.number || a.name.localeCompare(b.name));

        let selected = total;
        if (this.hideSeen) selected = selected.filter(s => !s.seen);
        if (this.hideOwned) selected = selected.filter(s => !s.owned);
        if (this.hideUnknown) selected = selected.filter(s => s.known);
        if (this.filter) {
            const filter = this.filter.toLowerCase();
            // A player cannot find an unknown species by typing its name.
            selected = selected.filter(s => (s.known || game.user.isGM) && s.name.toLowerCase().includes(filter));
        }

        return {
            ...data,
            dex: {
                total,
                selected,
                seenCount: total.filter(s => s.seen).length,
                ownedCount: total.filter(s => s.owned).length,
                loaded: PTUDexSheet.entries.size > 0
            },
            hideSeen: this.hideSeen,
            hideOwned: this.hideOwned,
            hideUnknown: this.hideUnknown,
            search: this.filter
        };
    }

    /** @override Keep the grid where it was when the window is drawn again. */
    async _render(force, options) {
        const scroll = this.element?.find?.(".dex-grid")?.scrollTop?.() ?? 0;
        await super._render(force, options);
        if (scroll) this.element.find(".dex-grid").scrollTop(scroll);
    }

    /** @override */
    activateListeners($html) {
        super.activateListeners($html);

        $html.find(".dex-item").on("click", this._onOpenSpecies.bind(this));
        $html.find(".dex-item").on("contextmenu", this._onCycleState.bind(this));

        let timeoutId;
        $html.find("input[name='search']").on("keyup", () => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(this.submit.bind(this), 300);
        });

        const search = $html.find("input[name='search']")[0];
        if (search) {
            search.focus(); search.value = ""; search.value = this.filter;
        }

        this._loadImages($html[0]);
    }

    /** @override */
    async close(options) {
        this._observer?.disconnect();
        this._background = null;
        return super.close(options);
    }

    async _onOpenSpecies(event) {
        event.preventDefault();
        const element = event.currentTarget;
        const state = Number(element.dataset.state);
        if (state === DEX_STATES.UNKNOWN && !game.user.isGM) {
            return ui.notifications.info(localize("PTU.Epopee.Apps.Dex.UnknownSpecies"));
        }
        const species = await fromUuid(element.dataset.uuid);
        species?.sheet.render(true);
    }

    async _onCycleState(event) {
        event.preventDefault();
        const element = event.currentTarget;
        const state = nextDexState(Number(element.dataset.state));
        // Shown at once; every open Pokédex follows when the GM has written it.
        PTUDexSheet.applyState(element, state);
        await setDexStates({ slug: element.dataset.id, state });
    }

    /** Put one grid cell in a state, without drawing the window again. */
    static applyState(element, state) {
        const entry = PTUDexSheet.entries.get(element.dataset.id);
        element.dataset.state = String(state);
        element.classList.toggle("seen", state === DEX_STATES.SEEN);
        element.classList.toggle("owned", state === DEX_STATES.OWNED);
        const name = element.querySelector(".dex-item-name");
        if (name) name.textContent = state !== DEX_STATES.UNKNOWN || game.user.isGM ? entry?.name ?? name.textContent : "???";
        // Its tooltip says something else now (or nothing): built again on the next hover.
        if ($(element).hasClass("tooltipstered")) $(element).tooltipster("destroy");
    }

    /** The shared Pokédex changed: follow it in place, or redraw when a filter hides cells. */
    refreshStates() {
        if (!this.rendered) return;
        if (this.hideSeen || this.hideOwned || this.hideUnknown) return this.render(false);
        const dex = sharedDex();
        for (const element of this.element.find(".dex-item")) {
            const state = dexState(element.dataset.id, dex);
            if (Number(element.dataset.state) !== state) PTUDexSheet.applyState(element, state);
        }
        this.element.find(".dex-count-seen").text(dex.seen.size);
        this.element.find(".dex-count-owned").text(dex.owned.size);
    }

    /* -------------------------------------------- */
    /*  Sprites                                     */
    /* -------------------------------------------- */

    _loadImages(root) {
        this._observer?.disconnect();
        const grid = root.querySelector(".dex-grid");
        if (!grid) return;
        const images = [...grid.querySelectorAll(".dex-item-img img")];
        for (const img of images) {
            img.addEventListener("load", () => this._onImageLoad(img));
            img.addEventListener("error", () => this._onImageError(img));
            if (img.complete && img.getAttribute("src")) img.classList.add("loaded");
        }
        const pending = images.filter(img => !img.getAttribute("src"));
        if (!pending.length) return;

        // On screen first, as soon as they are.
        this._observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                this._observer.unobserve(entry.target);
                this._start(entry.target, "high");
            }
        }, { root: grid, rootMargin: "240px 0px" });
        for (const img of pending) this._observer.observe(img);

        // Then the rest, a few at a time, while nothing else is asked of the browser. An
        // image always ends on a "load": its sprite, or the Pokédex icon once no file exists.
        const background = { queue: pending, active: 0 };
        this._background = background;
        const pump = () => {
            if (this._background !== background) return;
            while (background.active < BACKGROUND_CONCURRENCY && background.queue.length) {
                const img = background.queue.shift();
                if (img.getAttribute("src") || !img.isConnected) continue;
                background.active++;
                img.addEventListener("load", () => {
                    background.active--;
                    (window.requestIdleCallback ?? setTimeout)(pump);
                }, { once: true });
                this._start(img, "low");
            }
        };
        // Let the visible ones go first.
        setTimeout(pump, 400);
    }

    /** Point an image at its next candidate file. */
    _start(img, priority) {
        if (img.getAttribute("src")) return;
        const candidates = JSON.parse(img.dataset.candidates || "[]");
        const index = Number(img.dataset.index ?? 0);
        if (index >= candidates.length) return this._missing(img);
        img.fetchPriority = priority;
        img.dataset.index = String(index);
        img.src = candidates[index];
    }

    _onImageLoad(img) {
        img.classList.add("loaded");
        const id = img.closest(".dex-item")?.dataset.id;
        if (!id || img.dataset.exhausted) return;
        PTUDexSheet.resolved.set(id, img.getAttribute("src"));
        const extension = /\.(\w+)$/.exec(img.getAttribute("src") ?? "")?.[1];
        if (extension) PTUDexSheet.preferredExtension = extension;
        this._observer?.unobserve(img);
    }

    _onImageError(img) {
        if (img.dataset.exhausted) return;
        const candidates = JSON.parse(img.dataset.candidates || "[]");
        const next = Number(img.dataset.index ?? 0) + 1;
        if (next >= candidates.length) return this._missing(img);
        img.dataset.index = String(next);
        img.src = candidates[next];
    }

    _missing(img) {
        img.dataset.exhausted = "1";
        img.classList.add("missing", "loaded");
        img.src = MISSING;
        const id = img.closest(".dex-item")?.dataset.id;
        if (id) PTUDexSheet.resolved.set(id, MISSING);
    }

    async _updateObject(event, formData) {
        this.hideUnknown = formData.hideUnknown;
        this.hideSeen = formData.hideSeen;
        this.hideOwned = formData.hideOwned;
        this.filter = formData.search;
        this.render(true);
    }
}

// Every open Pokédex follows the shared one.
Hooks.on("pe.dexChanged", () => {
    for (const app of Object.values(ui.windows)) {
        if (app instanceof PTUDexSheet) app.refreshStates();
    }
});

export { PTUDexSheet }
