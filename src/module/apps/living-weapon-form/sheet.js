import { localize } from "../../i18n.js";
import { entryName } from "../../actor/pokemon/species-helpers.js";
import { formatSlug } from "../../../util/misc.js";
import { assignSlot, firstFreeSlot, resolveSlots, slotsToFlag } from "../../actor/pokemon/living-weapon-slots.js";
import { livingWeaponState, livingWeaponWielderChoices, saveLivingWeapon } from "../../actor/pokemon/living-weapon.js";

const DRAG_TYPE = "pe-living-weapon-move";
const KEY = "PTU.Epopee.LivingWeapon";

/**
 * Epopee: the choice of the Capacities of a Living Weapon (Arme Vivante), in the manner of the
 * Ability choice of the level-up window: three places (Base, Quality, Complex), Capacities dragged
 * into them, the places the species does not have locked, with the reason below.
 *
 * The working choice lives in `this.choice` and is read again against the Pokémon's Capacities on
 * every render, so a Capacity removed meanwhile just leaves its place.
 */
class LivingWeaponForm extends Application {
    /** One window per Pokémon. */
    static instances = new Map();

    /** Open the window, or bring the one that is open to the front. */
    static open(actor) {
        const open = this.instances.get(actor.uuid);
        if (open) {
            open.render(true);
            open.bringToTop?.();
            return open;
        }
        const form = new this(actor);
        this.instances.set(actor.uuid, form);
        form.render(true);
        return form;
    }

    /** @override */
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            // "level-up": the places and their frames are drawn by the level-up window's styles.
            classes: ["pe", "pokemon", "level-up", "living-weapon"],
            template: "systems/pe/static/templates/apps/living-weapon-form.hbs",
            width: 560,
            height: "auto",
            resizable: true,
            dragDrop: [{ dragSelector: ".lw-move", dropSelector: ".lw-slot:not(.locked), .lw-list" }]
        });
    }

    constructor(actor, options = {}) {
        super(options);
        this.actor = actor;
        /** The working choice: a slug (or null) per place. Null until first read from the Aptitude. */
        this.choice = null;
        /** What a place named that the Pokémon no longer has, to say so once. */
        this.lost = {};
        /** The Wielder picked (an actor's UUID, "" for none). Null until first read from the Aptitude. */
        this.wielder = null;

        const refresh = (item) => { if (item?.parent === this.actor) this.render(false); };
        this._hooks = ["createItem", "updateItem", "deleteItem"].map((name) => [name, Hooks.on(name, refresh)]);
    }

    /** @override */
    get id() {
        return `pe-living-weapon-${this.actor.id}`;
    }

    /** @override */
    get title() {
        return localize(`${KEY}.Title`, { name: this.actor.name });
    }

    /** @override */
    _canDragStart() {
        return this.actor.isOwner;
    }

    /** @override */
    _canDragDrop() {
        return this.actor.isOwner;
    }

    /** The places as they stand now, from the working choice. */
    #slots(state) {
        const first = this.choice === null;
        const { slots } = resolveSlots({
            count: state.count,
            assigned: first ? state.item.flags?.pe?.livingWeapon : this.choice,
            known: state.moves
        });
        if (first) this.lost = Object.fromEntries(slots.filter((slot) => slot.lost).map((slot) => [slot.key, slot.lost]));
        this.choice = slotsToFlag(slots);
        return slots;
    }

    /** @override */
    async getData() {
        const state = livingWeaponState(this.actor);
        if (!state) return { missing: true, message: localize(`${KEY}.Missing`, { name: this.actor.name }) };

        const slots = this.#slots(state);
        const bySlug = new Map(state.moves.map((move) => [move.slug, move]));
        const used = new Set(slots.map((slot) => slot.slug).filter(Boolean));
        const empty = slots.filter((slot) => !slot.locked && !slot.slug).length;
        this.wielder ??= state.item.flags?.pe?.livingWeaponWielder ?? "";

        return {
            name: this.actor.name,
            img: this.actor.img,
            ballStyle: this.actor.sheet?.ballStyle ?? "",
            slots: slots.map((slot) => ({
                ...slot,
                label: localize(`${KEY}.Slot.${slot.key}`),
                move: bySlug.get(slot.slug) ?? null,
                // The stage that opens the place, else the species itself.
                reason: !slot.locked ? "" : state.stages[slot.index]
                    ? localize(`${KEY}.LockedFrom`, { name: entryName(state.stages[slot.index]) })
                    : localize(`${KEY}.LockedSpecies`, { name: state.species.name }),
                note: this.lost[slot.key] ? localize(`${KEY}.Lost`, { move: formatSlug(this.lost[slot.key]) }) : ""
            })),
            moves: state.moves.filter((move) => !used.has(move.slug)),
            wielders: [{ value: "", label: localize(`${KEY}.NoWielder`) }, ...livingWeaponWielderChoices(state.item)]
                .map((choice) => ({ ...choice, selected: choice.value === this.wielder })),
            text: {
                wielder: localize(`${KEY}.Wielder`),
                wielderHint: localize(`${KEY}.WielderHint`),
                select: localize(`${KEY}.Select`),
                locked: localize(`${KEY}.Locked`),
                clear: localize(`${KEY}.Clear`),
                list: localize(`${KEY}.List`),
                listHint: localize(`${KEY}.ListHint`),
                none: localize(`${KEY}.NoCapacity`),
                natural: localize(`${KEY}.Natural`),
                technical: localize(`${KEY}.Technical`),
                submit: localize(`${KEY}.Submit`),
                left: empty ? localize(`${KEY}.Left`, { n: empty }) : ""
            }
        };
    }

    /** The places of the working choice, to change them. */
    #editable() {
        const state = livingWeaponState(this.actor);
        if (!state) return null;
        return { state, slots: this.#slots(state) };
    }

    /** @override */
    activateListeners($html) {
        super.activateListeners($html);
        if (!this.actor.isOwner) return;

        $html.find(".lw-wielder-select").on("change", (event) => {
            this.wielder = event.currentTarget.value;
            this.render(false);
        });

        // A click on a Capacity of the list puts it in the first free place.
        $html.find(".lw-list .lw-move").on("click", (event) => {
            event.preventDefault();
            const edit = this.#editable();
            const free = edit && firstFreeSlot(edit.slots);
            if (!free) return;
            assignSlot(edit.slots, free.key, event.currentTarget.dataset.slug);
            this.choice = slotsToFlag(edit.slots);
            this.render(false);
        });

        $html.find(".lw-clear").on("click", (event) => {
            event.preventDefault();
            const key = event.currentTarget.dataset.zone;
            if (this.choice) this.choice[key] = null;
            this.render(false);
        });

        $html.find(".lw-slot, .lw-list").on("dragover", (event) => {
            event.preventDefault();
            event.currentTarget.classList.add("dragover");
        });
        $html.find(".lw-slot, .lw-list").on("dragleave", (event) => {
            if ($(event.relatedTarget).closest(".lw-slot, .lw-list")[0] === event.currentTarget) return;
            event.currentTarget.classList.remove("dragover");
        });

        $html.find(".lw-submit").on("click", async (event) => {
            event.preventDefault();
            const edit = this.#editable();
            if (edit) await saveLivingWeapon(this.actor, edit.slots, { wielder: this.wielder ?? undefined });
            return this.close();
        });
    }

    /** @override */
    _onDragStart(event) {
        const element = event.currentTarget;
        event.dataTransfer.setData("text/plain", JSON.stringify({
            type: DRAG_TYPE,
            slug: element.dataset.slug,
            from: element.dataset.from ?? ""
        }));
    }

    /** @override */
    async _onDrop(event) {
        event.currentTarget.classList.remove("dragover");
        let data;
        try { data = JSON.parse(event.dataTransfer.getData("text/plain")); }
        catch { return; }
        if (data?.type !== DRAG_TYPE || !data.slug) return;

        const edit = this.#editable();
        if (!edit) return;

        const zone = event.currentTarget.dataset.zone;
        if (zone === "list") {
            // Back to the list: the place it came from empties.
            for (const slot of edit.slots) if (slot.slug === data.slug) slot.slug = null;
        }
        else if (!assignSlot(edit.slots, zone, data.slug)) return;

        this.choice = slotsToFlag(edit.slots);
        return this.render(false);
    }

    /** @override */
    async close(options) {
        for (const [name, id] of this._hooks) Hooks.off(name, id);
        this.constructor.instances.delete(this.actor.uuid);
        return super.close(options);
    }
}

export { LivingWeaponForm }
