import { localize } from "../i18n.js";
import { combatComparator, entryOf, nextIndex, orderForRound } from "./turn-order.js";
// Registers the socket through which the GM runs a player's turn order actions.
import "./turn-actions.js";
class PTUCombat extends Combat {
    get expBudget() {
        let budget = 0;
        for(const combatant of this.combatants) {
            const token = combatant.token;
            const actor = combatant.actor;
            if(!actor || !token) continue;
            if(actor.hasPlayerOwner) continue;
            if(token.disposition >= 0) continue;

            const level = actor.attributes.level.current;
            budget += actor.type === "character" ? level + level : level;
        }
        return budget;
    }

    /**
     * @override
     * One order for everyone: the initiative (Speed, +1000 for a Trainer), then what moves a
     * combatant in it - Capacités, Talents, Distorsion (turn-order.js). PTR's "League
     * Battle" split is gone, whatever the world setting says.
     *
     * Foundry passes this method to `Array#sort` unbound: the combat is read on `a`.
     */
    _sortCombatants(a, b) {
        return combatComparator(a.parent ?? b.parent)(a, b);
    }

    /** @override */
    getCombatantWithHigherInit(a, b) {
        const sortResult = this._sortCombatants(a, b);
        return sortResult > 0 ? b : sortResult < 0 ? a : null;
    }

    /** @override */
    async _preUpdate(changes, options, user) {
        // A new round may reorder everyone (a marker ends, Distorsion begins), while Foundry
        // picks its first turn from the order of the round that ends.
        if (typeof changes.round === "number" && changes.round > this.round && typeof changes.turn === "number") {
            const order = orderForRound(this, changes.round);
            const first = this.settings.skipDefeated ? order.findIndex((c) => !c.isDefeated) : 0;
            changes.turn = Math.max(first, 0);
        }
        return super._preUpdate(changes, options, user);
    }

    /** @override */
    async createEmbeddedDocuments(embeddedName = "Combatant", data, context = {}) {
        const createData = data.filter((datum) => {
            // Looked up in the datum's own scene, which need not be the one being viewed.
            const scene = game.scenes.get(datum.sceneId) ?? this.scene ?? canvas.scene;
            const token = scene?.tokens.get(datum.tokenId);
            if (!token) return false;

            const { actor } = token;
            if (!actor) {
                ui.notifications.warn(localize("PTU.Epopee.Notify.NoActor", { name: token.name }));
                return false;
            }

            // A wall never takes a turn.
            if (actor.type === "wall") return false;

            return true;
        })
        return super.createEmbeddedDocuments(embeddedName, createData, context);
    }

    /** @override */
    async rollInitiative(ids, options = {}) {
        const combatants = ids.flatMap(
            (id) => this.combatants.get(id) ?? []
        );
        const fightyCombatants = combatants.filter((c) => !!c.actor?.initiative);
        // Flat values (see PTUActor#prepareInitiative): nothing is rolled.
        const rollResults = await Promise.all(
            fightyCombatants.map(async (combatant) => {
                return (
                    combatant.actor.initiative?.roll({
                        ...options,
                        // This very combatant: two tokens of a linked actor are two combatants.
                        // A boss's extra turns all follow its main one.
                        combatant: (combatant.isBoss && combatant.bossTurns.mainTurn) || combatant,
                        updateTracker: false
                    }) ?? null
                );
            })
        );

        const initiatives = rollResults.flatMap((result) => {
            if (result?.combatant?.isPrimaryBossCombatant) {
                const { otherTurns } = result.combatant.bossTurns;
                const results = [{ id: result.combatant.id, value: result.value }];

                // For each other turn, add an initiative value that is 5 less than the previous
                // If the value is less than 0, instead start adding 5 more than the previous, restarting from 5 + base value
                for (let i = 1; i <= otherTurns.length; i++) {
                    const init = result.value - 5 * i;
                    const actualInit = init >= 0 ? init : result.value + -5 * (Math.ceil(init / 5) - 1)
                    results.push({
                        id: otherTurns[i - 1].id,
                        value: actualInit
                    });
                }
                return results;
            }
            return result
                ? {
                    id: result.combatant.id,
                    value: result.value,
                }
                : []
        }
        );

        await this.setMultipleInitiatives(initiatives);

        // Roll the rest with the parent method
        const remainingIds = ids.filter((id) => !fightyCombatants.some((c) => c.id === id));
        return super.rollInitiative(remainingIds, options);
    }

    /**
     * Epopee: "Roll All" sets every combatant, not only those without an initiative.
     * Initiative is a flat Speed value, so re-applying it is harmless and brings anyone
     * whose Speed changed since back in line.
     *
     * @override
     */
    async rollAll(options) {
        const ids = this.combatants.filter((c) => c.isOwner).map((c) => c.id);
        return this.rollInitiative(ids, options);
    }

    /**
     * Same for "Roll NPCs": every non-player combatant.
     *
     * @override
     */
    async rollNPC(options = {}) {
        const ids = this.combatants.filter((c) => c.isOwner && c.isNPC).map((c) => c.id);
        return this.rollInitiative(ids, options);
    }

    async setMultipleInitiatives(initiatives) {
        const currentId = this.combatant?.id
        const updates = initiatives.map(({ id, value }) => ({
            _id: id,
            initiative: value
        }));
        await this.updateEmbeddedDocuments("Combatant", updates);
        // Ensure the current turn is preserved
        if (currentId) await this.update({ turn: this.turns.findIndex((c) => c.id === currentId) }, { peReorder: true });
    }

    async resetActors() {
        for (const actor of this.combatants.contents.flatMap(c => c.actor ?? [])) actor.reset();
    }

    /** @override */
    async nextTurn() {
        const turn = this.turn ?? -1;

        // Determine the next turn number: whoever was placed right after the combatant
        // playing (Après Vous), else the first in the order who has not played.
        const found = nextIndex(this.turns.map(entryOf), {
            currentId: this.combatant?.id ?? null,
            round: this.round,
            hasActed: (e) => e.combatant.hasActed,
            skip: (e) => this.settings.skipDefeated && e.combatant.isDefeated
        });
        const next = found < 0 || found === turn ? null : found;

        // Maybe advance to the next round
        let round = this.round;
        if ((this.round === 0) || (next === null) || (next >= this.turns.length)) {
            return this.nextRound();
        }

        // Update the document, passing data through a hook first
        const updateData = { round, turn: next };
        const updateOptions = { advanceTime: CONFIG.time.turnTime, direction: 1 };
        Hooks.callAll("combatTurn", this, updateData, updateOptions);
        return this.update(updateData, updateOptions);
    }

    /** @override */
    _onUpdate(changed, options, userId) {
        super._onUpdate(changed, options, userId);

        // The order depends on the round and on Distorsion.
        if ("round" in changed || changed.flags?.pe?.trickRoom !== undefined) {
            this.setupTurns();
            ui.combat?.render();
        }

        if (!this.started) return;

        const { combatant, previous } = this;
        const [newRound, newTurn] = [changed.round, changed.turn];
        const isRoundChange = typeof newRound === "number";
        const isTurnChange = typeof newTurn === "number";
        const isNewTurnUnacted = isTurnChange && this.turns[newTurn]?.hasActed === false;
        const isNextRound = isRoundChange && (previous.round === null || newRound > previous.round);
        const isNextTurn = isTurnChange && (previous.turn === null || newTurn > previous.turn || isNewTurnUnacted);

        // End early if no change
        if (!(isRoundChange || isTurnChange)) return;

        // Someone joining, or an initiative changing, moves the current turn's index
        // without passing the turn: the same combatant is still playing.
        const isReorder = !!options.peReorder
            || (!isRoundChange && !!previous.combatantId && previous.combatantId === combatant?.id);

        Promise.resolve().then(async () => {
            // `peTakeTurn`: someone moved to play now; the one who was playing has not
            // finished, and the new one is started by the GM (turn-actions.js).
            if (!isReorder && !options.peTakeTurn && (isNextRound || isNextTurn)) {
                const previousCombatant = this.combatants.get(previous.combatantId ?? "");
                // Only the primary updater of the previous actor can end their turn
                if (game.user === previousCombatant?.actor?.primaryUpdater) {
                    const alreadyWent = previousCombatant.roundOfLastTurnEnd === previous.round //|| previousCombatant.bossTurns?.mainTurn.roundOfLastTurnEnd === previous.round;
                    if (typeof previous.round === "number" && !alreadyWent) {
                        await previousCombatant.endTurn({ round: previous.round });
                    }
                }

                // Only the primary updater of the current actor can start their turn
                if (game.user === combatant?.actor?.primaryUpdater) {
                    const alreadyWent = combatant?.roundOfLastTurn === this.round || combatant?.bossTurns?.mainTurn.roundOfLastTurn === this.round;
                    if (combatant && !alreadyWent) {
                        await combatant.startTurn();
                    }
                }
            }

            // Reset all data to get updated encounter roll options
            this.resetActors();
            await game.pe.effectTracker.refresh();
            game.pe.tokenPanel.refresh();
        });
    }

    /** @override */
    _onDelete(options, userId) {
        super._onDelete(options, userId);

        if (this.started) {
            Hooks.callAll("pe.endTurn", this.combatant ?? null, this, userId);
            game.pe.effectTracker.onEncounterEnd(this);
        }

        game.user.targets.clear();

        // Clear encounter-related roll options
        this.resetActors();
    }

    async _manageTurnEvents(adjustedTurn) {
        if (this.previous || game.release.build >= 308)
            return super._manageTurnEvents(adjustedTurn);
    }
}

export { PTUCombat }