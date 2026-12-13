/**
 * Epopee: the turn order, and what moves a combatant in it.
 *
 * Initiative is a flat value, recomputed whenever the actor changes, so an ability that
 * moves someone in the order cannot write it into `combatant.initiative` (it would be
 * overwritten) nor into an Effect (which adds to the value, and cannot say "right after
 * this one"). It leaves a marker on the combatant, `flags.pe.turnOrder`, that the sort
 * reads:
 *
 *   { mode: "value", value }     acts as if its initiative were `value`
 *   { mode: "after", anchorId }  acts right after that combatant
 *   { mode: "first" | "last" }   acts first / last in the round
 *
 * plus `from` and `until` (rounds; `until: null` = until the end of the combat) and
 * `stamp` (the latest active marker wins). The computed initiative is left untouched, so
 * it comes back on its own when the marker ends.
 *
 * Trick Room is a flag of the combat (`flags.pe.trickRoom = {from, until}`): it reverses
 * the order of the values, not the "first", "after" and "last" positions.
 *
 * No import: the pure half runs under node (scripts/test-turn-order.mjs); the few
 * functions reading `game` only do so when called.
 */

/** Abilities that change the order, by slug. */
const ABILITIES = Object.freeze({
    alwaysLast: ["stall"],
    noLoss: ["inner-focus", "attention"],
    noParalysis: ["inner-focus", "attention", "pied-véloce", "pied-veloce"]
});

const RANK = Object.freeze({ first: 0, normal: 1, last: 2, always: 3 });

function isActive(marker, round) {
    if (!marker) return false;
    if ((marker.from ?? 0) > round) return false;
    return marker.until === null || marker.until === undefined || round <= marker.until;
}

/** The latest active marker, of one mode when given. */
function activeMarker(markers, round, mode = null) {
    let found = null;
    for (const marker of markers ?? []) {
        if (mode && marker.mode !== mode) continue;
        if (!isActive(marker, round)) continue;
        if (!found || (marker.stamp ?? 0) >= (found.stamp ?? 0)) found = marker;
    }
    return found;
}

/** Whether `marker` hides `other` for as long as `other` could apply. */
function covers(marker, other) {
    if ((marker.from ?? 0) > (other.from ?? 0)) return false;
    if (marker.until === null || marker.until === undefined) return true;
    return other.until !== null && other.until !== undefined && marker.until >= other.until;
}

/**
 * The markers of a combatant with one more: the expired ones and those it hides for good
 * are dropped. A short marker leaves a longer one in place, which comes back afterwards
 * (a swap until the end of combat, under "initiative 0 for this round").
 */
function addMarker(markers, marker, round) {
    const kept = (markers ?? []).filter((m) => (m.until ?? Infinity) >= round && !covers(marker, m));
    return [...kept, marker];
}

/** The initiative a combatant counts as having. @returns {number|null} */
function effectiveValue(entry, round) {
    const override = activeMarker(entry.markers, round, "value");
    if (override) return override.value;
    return typeof entry.initiative === "number" ? entry.initiative : null;
}

function isReversed(trickRoom, round) {
    return !!trickRoom && round >= (trickRoom.from ?? Infinity) && round <= (trickRoom.until ?? -Infinity);
}

/** The combatant this one is placed right after, if any. */
function anchorOf(entry, round, byId) {
    if (entry.alwaysLast) return null;
    const marker = activeMarker(entry.markers, round);
    if (marker?.mode !== "after") return null;
    return byId.get(marker.anchorId) ?? null;
}

/** [root, ..., entry]: the chain of "right after" placements leading to this combatant. */
function chainOf(entry, round, byId) {
    const chain = [entry];
    const seen = new Set([entry.id]);
    let current = entry;
    for (;;) {
        const anchor = anchorOf(current, round, byId);
        if (!anchor) return chain;
        // Two combatants placed after each other: the loop is ignored, both keep their value.
        if (anchor.id === entry.id) return [entry];
        if (seen.has(anchor.id)) return chain.slice(chain.findIndex((c) => c.id === anchor.id));
        seen.add(anchor.id);
        chain.unshift(anchor);
        current = anchor;
    }
}

function rankOf(entry, round) {
    if (entry.alwaysLast) return RANK.always;
    const mode = activeMarker(entry.markers, round)?.mode;
    return mode === "first" ? RANK.first : mode === "last" ? RANK.last : RANK.normal;
}

/**
 * @param {object} context
 * @param {{id: string, initiative: number|null, markers?: object[], alwaysLast?: boolean}[]} context.entries
 * @param {number} context.round
 * @param {boolean} [context.reversed] Trick Room
 * @param {(a, b) => number} [context.tieBreak] between equal values
 * @returns {(a, b) => number} an Array#sort comparator over the entries
 */
function createComparator({ entries, round, reversed = false, tieBreak = (a, b) => a.id.localeCompare(b.id) }) {
    const byId = new Map(entries.map((e) => [e.id, e]));

    const compareRoots = (a, b) => {
        const rank = rankOf(a, round) - rankOf(b, round);
        if (rank) return rank;
        const [va, vb] = [effectiveValue(a, round), effectiveValue(b, round)];
        // No initiative yet: at the bottom, reversed or not.
        if (va === null || vb === null) {
            if (va === null && vb === null) return tieBreak(a, b);
            return va === null ? 1 : -1;
        }
        const diff = vb - va || tieBreak(a, b);
        return reversed ? -diff : diff;
    };

    return (a, b) => {
        const [chainA, chainB] = [a, b].map((e) => chainOf(byId.get(e.id) ?? e, round, byId));
        for (let i = 0; i < Math.min(chainA.length, chainB.length); i++) {
            const [x, y] = [chainA[i], chainB[i]];
            if (x.id === y.id) continue;
            if (i === 0) return compareRoots(x, y);
            // Both placed after the same combatant: first declared, first served.
            const stamp = (activeMarker(x.markers, round)?.stamp ?? 0) - (activeMarker(y.markers, round)?.stamp ?? 0);
            return stamp || compareRoots(x, y);
        }
        return chainA.length - chainB.length;
    };
}

/**
 * Who plays next: first whoever was placed right after the combatant playing (or after one
 * who has already played), else the first in the order who has not played.
 *
 * @param {object[]} ordered the entries, in turn order
 * @returns {number} the index in `ordered`, or -1 when the round is over
 */
function nextIndex(ordered, { currentId = null, round, hasActed, skip = () => false }) {
    const byId = new Map(ordered.map((e) => [e.id, e]));
    const playable = (e) => e.id !== currentId && !hasActed(e) && !skip(e);
    const due = ordered.findIndex((e) => {
        if (!playable(e)) return false;
        const anchor = anchorOf(e, round, byId);
        return !!anchor && (anchor.id === currentId || hasActed(anchor));
    });
    return due >= 0 ? due : ordered.findIndex(playable);
}

/* -------------------------------------------- */
/*  Foundry documents                           */
/* -------------------------------------------- */

function hasAbility(actor, slugs) {
    return !!actor?.items?.some?.((item) => item.type === "ability" && slugs.includes(item.slug));
}

/** Attention: its initiative cannot be lowered against its will. */
const ignoresInitiativeLoss = (actor) => hasAbility(actor, ABILITIES.noLoss);

/** Attention, Pied Véloce: Paralysis does not lower their initiative. */
const ignoresParalysisInitiative = (actor) => hasAbility(actor, ABILITIES.noParalysis);

function entryOf(combatant) {
    return {
        id: combatant.id,
        initiative: typeof combatant.initiative === "number" ? combatant.initiative : null,
        markers: combatant.flags?.pe?.turnOrder ?? [],
        alwaysLast: hasAbility(combatant.actor, ABILITIES.alwaysLast),
        combatant
    };
}

/** Speed, then Speed gained by level, base Speed and level: who goes first on a tie. */
function speedTieBreak(a, b) {
    const keys = [a, b].map(({ combatant }) => [
        combatant.actor?.system?.stats?.spd?.total ?? 0,
        combatant.actor?.system?.stats?.spd?.levelUp ?? 0,
        combatant.actor?.system?.stats?.spd?.value ?? 0,
        combatant.actor?.system?.level?.current ?? 0
    ]);
    for (let i = 0; i < keys[0].length; i++) {
        if (keys[0][i] !== keys[1][i]) return keys[1][i] - keys[0][i];
    }
    return a.id.localeCompare(b.id);
}

/** The Array#sort comparator of a combat's combatants, for a given round. */
function combatComparator(combat, round = combat.round ?? 0) {
    const entries = combat.combatants.contents.map(entryOf);
    const byId = new Map(entries.map((e) => [e.id, e]));
    const compare = createComparator({
        entries,
        round,
        reversed: isReversed(combat.flags?.pe?.trickRoom, round),
        tieBreak: speedTieBreak
    });
    return (a, b) => compare(byId.get(a.id) ?? entryOf(a), byId.get(b.id) ?? entryOf(b));
}

/** The combatants of a combat as playing in a round. */
function orderForRound(combat, round) {
    return combat.combatants.contents.sort(combatComparator(combat, round));
}

const combatantValue = (combatant) => effectiveValue(entryOf(combatant), combatant.parent?.round ?? 0);

/**
 * "Against targets with a lower initiative that have not yet acted this round" (Fishious
 * Rend, Prise de Bec, Vanguard).
 */
function actsBeforeTarget(actor, targetToken, combat = globalThis.game?.combat) {
    if (!combat?.started || !targetToken) return false;
    const targetId = targetToken.document?.id ?? targetToken.id;
    const own = combat.combatants.find((c) => c.actor === actor)
        ?? combat.combatants.find((c) => c.actorId === actor.id);
    const target = combat.combatants.find((c) => c.tokenId === targetId && !c.hasActed);
    if (!own || !target || own.id === target.id) return false;
    const [mine, theirs] = [combatantValue(own), combatantValue(target)];
    return mine !== null && theirs !== null && theirs < mine;
}

export {
    ABILITIES, isActive, activeMarker, addMarker, effectiveValue, isReversed, createComparator, nextIndex,
    hasAbility, ignoresInitiativeLoss, ignoresParalysisInitiative,
    entryOf, speedTieBreak, combatComparator, orderForRound, combatantValue, actsBeforeTarget
};
