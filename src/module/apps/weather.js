import { localize } from "../i18n.js";
import {
    KINDS, refreshCache, globalEffects, kindOf, definitionOf, addGlobalEffect, removeGlobalEffect,
    updateGlobalEffect, syncSoon, startFromItem
} from "../environment/global-effects.js";

/**
 * Epopee: the weather and global effects window (PTR's, rebuilt).
 *
 * Left, the library: every weather, field and zone Effect of the compendium (and of the world),
 * in two drop-down lists, to drag onto the right or add with "+". Right, what is in play: who
 * receives it, the rounds left (empty = until removed), send to chat, remove.
 *
 * What is in play is the world setting `pe.weatherEffects` (environment/global-effects.js);
 * only the actors of the combat in progress receive the Effects.
 */
class Weather extends Application {
    /** @deprecated kept for macros: the Effects in play, by id. */
    static get globalEffects() {
        return new Map(globalEffects().map((e) => [e.id, e]));
    }

    /** @type {{weather: object[], field: object[], zone: object[]}|null} */
    static #library = null;

    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: "pe-weather",
            classes: ["pe", "weather", "pe-weather-app"],
            title: localize("PTU.Epopee.Apps.Weather.Title"),
            template: "systems/pe/static/templates/apps/weather.hbs",
            width: 760,
            height: 560,
            resizable: true,
            dragDrop: [{ dragSelector: ".pe-weather-entry", dropSelector: ".pe-weather-active" }]
        });
    }

    /** The weather, field and zone Effects to pick from: the compendium's, then the world's. */
    static async library({ refresh = false } = {}) {
        if (Weather.#library && !refresh) return Weather.#library;
        const out = { weather: [], field: [], zone: [] };
        const seen = new Set();
        const push = (entry) => {
            const kind = entry.flags?.pe?.environment?.kind;
            if (!KINDS.includes(kind) || seen.has(entry.uuid)) return;
            seen.add(entry.uuid);
            out[kind].push({ uuid: entry.uuid, name: entry.name, img: entry.img, key: entry.flags.pe.environment.key ?? "" });
        };
        const pack = game.packs.get("pe.effects");
        if (pack) {
            const index = await pack.getIndex({ fields: ["flags.pe.environment", "img"] });
            for (const entry of index) push({ ...entry, uuid: entry.uuid ?? `Compendium.pe.effects.Item.${entry._id}` });
        }
        for (const item of game.items.filter((i) => i.type === "effect")) push(item);
        for (const list of Object.values(out)) list.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
        return Weather.#library = out;
    }

    async getData() {
        const data = await super.getData();
        const library = await Weather.library();
        const combat = game.combat;
        const kindLabel = (kind) => (kind ? localize(`PTU.Epopee.Environment.Kind.${kind}`) : localize("PTU.Epopee.Environment.Kind.other"));

        data.isGM = game.user.isGM;
        data.library = {
            weather: library.weather,
            fieldsAndZones: [
                { label: localize("PTU.Epopee.Environment.Kind.field"), entries: library.field },
                { label: localize("PTU.Epopee.Environment.Kind.zone"), entries: library.zone }
            ],
            fieldCount: library.field.length + library.zone.length
        };
        data.effects = globalEffects().map((effect) => {
            const env = definitionOf(effect) ?? {};
            const remaining = env.remaining;
            return {
                id: effect.id,
                name: effect.name,
                icon: effect.img,
                kind: kindOf(effect) ?? "other",
                kindLabel: kindLabel(kindOf(effect)),
                mode: effect.system.mode ?? "disabled",
                remaining: remaining === null || remaining === undefined ? "" : remaining,
                total: env.total ?? null,
                source: env.source?.name ? (env.source.actor ? `${env.source.name} — ${env.source.actor}` : env.source.name) : ""
            };
        });
        data.modeOptions = CONFIG.PTU.data.weather.modeOptions;
        data.combat = combat
            ? localize("PTU.Epopee.Apps.Weather.InCombat", { n: new Set(combat.combatants.map((c) => c.actor?.uuid).filter(Boolean)).size })
            : localize("PTU.Epopee.Apps.Weather.NoCombat");
        return data;
    }

    activateListeners(html) {
        super.activateListeners(html);
        if (!game.user.isGM) return;

        html.find("select[name='mode']").on("change", (event) => {
            const id = event.currentTarget.closest(".effect").dataset.id;
            updateGlobalEffect(id, { mode: event.currentTarget.value });
        });
        html.find("input[name='remaining']").on("change", (event) => {
            const id = event.currentTarget.closest(".effect").dataset.id;
            const raw = String(event.currentTarget.value ?? "").trim();
            const value = raw === "" ? null : Math.max(1, Math.floor(Number(raw)) || 1);
            updateGlobalEffect(id, { remaining: value });
        });
        html.find(".item-control.effect-to-chat").on("click", (event) => {
            const id = event.currentTarget.closest(".effect").dataset.id;
            return globalEffects().find((e) => e.id === id)?.sendToChat?.();
        });
        html.find(".item-control.effect-delete").on("click", (event) => {
            const id = event.currentTarget.closest(".effect").dataset.id;
            removeGlobalEffect(id);
        });
        html.find(".pe-weather-entry .add").on("click", async (event) => {
            const uuid = event.currentTarget.closest(".pe-weather-entry").dataset.uuid;
            const effect = await fromUuid(uuid);
            if (effect) await addGlobalEffect(effect);
        });
        html.find(".pe-weather-entry .name").on("click", async (event) => {
            const uuid = event.currentTarget.closest(".pe-weather-entry").dataset.uuid;
            (await fromUuid(uuid))?.sheet?.render(true);
        });
        html.find(".pe-weather-reload").on("click", async () => {
            await Weather.library({ refresh: true });
            this.render(false);
        });
        // Remember which list is open between renders.
        html.find("details.pe-weather-list").on("toggle", (event) => {
            this._open ??= {};
            this._open[event.currentTarget.dataset.list] = event.currentTarget.open;
        });
        for (const [list, open] of Object.entries(this._open ?? {})) {
            const element = html.find(`details.pe-weather-list[data-list="${list}"]`)[0];
            if (element) element.open = open;
        }
    }

    /** @override */
    _canDragStart() {
        return game.user.isGM;
    }

    /** @override */
    _canDragDrop() {
        return game.user.isGM;
    }

    /** @override */
    _onDragStart(event) {
        const uuid = event.currentTarget.dataset.uuid;
        if (!uuid) return;
        event.dataTransfer.setData("text/plain", JSON.stringify({ type: "Item", uuid }));
    }

    /** @override */
    async _onDrop(event) {
        let data;
        try {
            data = JSON.parse(event.dataTransfer.getData("text/plain"));
        }
        catch {
            return;
        }
        if (data?.type !== "Item" || !data.uuid) return;
        const item = await fromUuid(data.uuid);
        // A move or an ability that starts a weather, a field or a zone (from an actor's sheet):
        // as if it were used, with its user's Roche or Champ'Duit.
        if (item?.flags?.pe?.environmentEffect && item.actor) {
            await startFromItem(item);
            return;
        }
        if (!item || !(item instanceof CONFIG.PTU.Item.baseEffect)) {
            ui.notifications.warn(localize("PTU.Epopee.Environment.Notify.NotAnEffect"));
            return;
        }
        await addGlobalEffect(item);
    }

    /** The setting changed (any client): new list, windows redrawn, the GM gives the copies. */
    static onSettingChange() {
        refreshCache();
        for (const app of Object.values(ui.windows)) {
            if (app instanceof Weather) app.render(false);
        }
        if (game.user.isActiveGM) syncSoon();
    }

    /** @deprecated: the copies now follow the setting by themselves. */
    static async updateGameState() {
        Weather.onSettingChange();
    }

    static openWeatherMenu() {
        for (const app of Object.values(ui.windows)) {
            if (app instanceof Weather) {
                app.bringToTop();
                return;
            }
        }
        new Weather().render(true);
    }
}

export { Weather };
