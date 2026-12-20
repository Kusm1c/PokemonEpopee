import { PTUCombatant } from "./combatant.js";
import { activeMarker, combatantValue, isReversed } from "./turn-order.js";
import { requestOperations } from "./turn-actions.js";
import { localize } from "../i18n.js";

class PTUCombatTracker extends foundry.applications.sidebar.tabs.CombatTracker {

    /** @inheritDoc */
    static DEFAULT_OPTIONS = {
        ...super.DEFAULT_OPTIONS,
        actions: {
            ...super.DEFAULT_OPTIONS.actions,
            toggleActed: PTUCombatTracker.#onCombatantControl,
            clearTurnOrder: PTUCombatTracker.#onCombatantControl,
        }
    };

    /** @override */
    static PARTS = {
        header: {
            template: "systems/pe/static/templates/sidebar/combat-tracker/header.hbs",
        },
        tracker: {
            template: "systems/pe/static/templates/sidebar/combat-tracker/tracker.hbs",
        },
        footer: super.PARTS.footer,
    }

    /** @inheritDoc */
    async _preparePartContext(partId, context, options) {
        context = await super._preparePartContext(partId, context, options);
        switch ( partId ) {
        case "header": await this._prepareHeaderContext(context, options); break;
        }
        return context;
    }

    /**
     * Prepares the context for the header part of the combat tracker.
     * @param {*} context 
     * @param {*} options 
     * @returns 
     */
    async _prepareHeaderContext(context, options) {
        context.expBudget = context.combat?.expBudget;
        const combat = context.combat;
        const room = combat?.flags?.pe?.trickRoom;
        context.trickRoom = combat?.started && (isReversed(room, combat.round) || room?.from === combat.round + 1)
            ? localize(room.until >= 9999 ? "PTU.Epopee.TurnOrder.Tracker.TrickRoomOpen" : "PTU.Epopee.TurnOrder.Tracker.TrickRoom", { from: room.from, until: room.until })
            : null;
        return context;
    }

    /** @override */
    async _prepareTurnContext(combat, combatant, index) {
        const turn = await super._prepareTurnContext(combat, combatant, index);
        turn.hasActed = combatant?.hasActed ?? false;

        // What moves this combatant in the order, and the initiative it counts as having.
        const marker = activeMarker(combatant?.flags?.pe?.turnOrder, combat.round);
        const override = activeMarker(combatant?.flags?.pe?.turnOrder, combat.round, "value");
        if (override) turn.initiative = override.value;
        if (marker) {
            const anchor = marker.mode === "after" ? combat.combatants.get(marker.anchorId) : null;
            const until = marker.until === null || marker.until === undefined
                ? localize("PTU.Epopee.TurnOrder.Tracker.Combat")
                : localize("PTU.Epopee.TurnOrder.Tracker.Round", { round: marker.until });
            const key = { value: "Value", after: "After", first: "First", last: "Last" }[marker.mode];
            turn.turnOrder = {
                label: localize(`PTU.Epopee.TurnOrder.Tracker.${key}`, { value: marker.value, name: anchor?.token?.name ?? anchor?.name ?? "?" }),
                until
            };
        }
        return turn;
    }

    /** @override */
    async _onFirstRender(context, options) {
        await super._onFirstRender(context, options);
        // Captured before Foundry's own handler: a value typed by the GM holds until the end
        // of the combat, where writing `initiative` would be undone by the next change of
        // the actor (PTUActor#updateInitiative).
        this.element.addEventListener("change", (event) => {
            if (!event.target.matches?.("input.initiative-input")) return;
            event.stopPropagation();
            this._onTypeInitiative(event.target);
        }, true);
    }

    /** "12" or "=12" sets the value, "+5" / "-5" move it, nothing removes the override. */
    async _onTypeInitiative(input) {
        const combat = this.viewed;
        const combatant = combat?.combatants.get(input.closest("[data-combatant-id]")?.dataset.combatantId);
        if (!combatant || !game.user.isGM) return;

        const [, operator, digits] = /^\s*([+=-]?)\s*(\d+)\s*$/.exec(input.value) ?? [];
        const operations = [{ type: "clear", combatantId: combatant.id }];
        if (digits !== undefined) {
            const current = combatantValue(combatant) ?? 0;
            const value = operator === "+" ? current + Number(digits)
                : operator === "-" ? current - Number(digits)
                    : Number(digits);
            if (value !== combatant.initiative) {
                operations.push({ type: "mark", combatantId: combatant.id, marker: { mode: "value", value, from: 0, until: null } });
            }
        } else if (input.value.trim() !== "") {
            return this.render();
        }
        await requestOperations(combat, operations);
        return this.render();
    }

    /**
     * Handle performing some action for an individual combatant.
     * @this {CombatTracker}
     * @param {...any} args
     */
    static #onCombatantControl(...args) {
        return this._onCombatantControl(...args);
    }


    /** 
     * @override 
     * @param {PointerEvent} event
    */
    async _onCombatantControl(event, target) {
        const { combatantId } = target.closest("[data-combatant-id]")?.dataset ?? {};
        const combat = this.viewed;
        const combatant = combat?.combatants.get(combatantId);
        if ( !combatant ) return;
        
        switch (target.dataset.action) {
            case "toggleHidden": return combatant.toggleVisibility();
            case "toggleDefeated": return this._onToggleDefeatedStatus(combatant);
            case "rollInitiative": return combat.rollInitiative([combatant.id]);
            case "pingCombatant": return this._onPingCombatant(combatant);
            case "toggleActed": return combatant.toggleActed({multi: event.shiftKey});
            case "clearTurnOrder": return requestOperations(combat, [{ type: "clear", combatantId: combatant.id }]);
        }
    }

    /** @override */
    async _onToggleDefeatedStatus(combatant) {
        return combatant.toggleDefeated();
    }
}
export { PTUCombatTracker }