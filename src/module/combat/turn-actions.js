/**
 * Epopee: the Capacités and Talents that move someone in the turn order (turn-order.js).
 *
 * An item declares what it does in `flags.pe.turnAction`; it is used from its chat card
 * (PTUMove#use, PTUItem#use). What it changes on the combat is a list of operations, run by
 * the active GM: a player cannot write on a combatant they do not own.
 *
 * A use is only spent once the action is known to be possible (Après Vous on a target that
 * has already played is refused and costs nothing).
 */

import { localize } from "../i18n.js";
import { emitSocket, onSocket } from "../travel/socket.js";
import { createItemsOn } from "../system/gm-relay.js";
import { canUse, spendUse } from "../usage/engine.js";
import { addMarker, combatantValue, ignoresInitiativeLoss, isReversed } from "./turn-order.js";

const RUN = "turn.run";
const DONE = "turn.done";
const TIMEOUT_MS = 15000;
const TAILWIND = "Compendium.pe.effects.Item.kQdPof3rxBVN6BiS";
const BLUFF_TRAITS = ["entrée-maîtrisée", "entree-maitrisee"];

const KEY = "PTU.Epopee.TurnOrder";

/** requestId -> resolve */
const pending = new Map();

/* -------------------------------------------- */
/*  Reading the combat                          */
/* -------------------------------------------- */

const activeCombat = () => (game.combat?.started ? game.combat : null);
const nameOf = (combatant) => combatant.token?.name ?? combatant.name;

/**
 * The combatant an action applies to. A boss has several: its next one that has not
 * played, else its main one.
 */
function combatantFor(combat, { actor, token } = {}) {
    let found = token ? combat.turns.filter((c) => c.tokenId === token.id) : [];
    if (!found.length && actor) found = combat.turns.filter((c) => c.actor === actor);
    if (!found.length && actor) found = combat.turns.filter((c) => c.actorId === actor.id);
    return found.find((c) => !c.hasActed) ?? found.find((c) => c.isPrimaryBossCombatant) ?? found[0] ?? null;
}

/** A target from the user's targets (Token) or from an attack message ({actor, token}). */
function targetCombatants(combat, targets) {
    const found = (targets ?? []).flatMap((t) => combatantFor(combat, { actor: t.actor, token: t.document ?? t.token }) ?? []);
    return [...new Set(found)];
}

const ownCombatant = (combat, actor) => combatantFor(combat, { actor, token: actor.token ?? null });

const sameSide = (a, b) => !!a?.alliance && a.alliance === b?.alliance;

const trainerOf = (actor) => (actor?.type === "pokemon" ? actor.partyTrainer ?? actor.trainer : null);

/* -------------------------------------------- */
/*  Running operations (GM)                     */
/* -------------------------------------------- */

/**
 * @param {string} combatId
 * @param {object[]} operations
 *   {type: "mark", combatantId, marker}   add a marker
 *   {type: "clear", combatantId}          remove every marker
 *   {type: "trickRoom", value}            {from, until}
 *   {type: "takeTurn", combatantId}       this combatant plays now (start of the round)
 *   {type: "endTurn", combatantId}        end its turn, if it is the one playing
 */
async function runOperations(combatId, operations) {
    const combat = game.combats.get(combatId);
    if (!combat) return false;
    const currentId = combat.combatant?.id ?? null;
    const stamp = Date.now();

    const markers = new Map();
    for (const [i, operation] of operations.entries()) {
        const combatant = combat.combatants.get(operation.combatantId ?? "");
        if (!combatant) continue;
        if (operation.type === "clear") markers.set(combatant.id, []);
        if (operation.type === "mark") {
            const list = markers.get(combatant.id) ?? combatant.flags.pe?.turnOrder ?? [];
            markers.set(combatant.id, addMarker(list, { ...operation.marker, stamp: stamp + i }, combat.round));
        }
    }
    if (markers.size) {
        await combat.updateEmbeddedDocuments("Combatant",
            [...markers].map(([_id, list]) => ({ _id, "flags.pe.turnOrder": list })));
    }

    const trickRoom = operations.find((o) => o.type === "trickRoom");
    if (trickRoom) await combat.update({ "flags.pe.trickRoom": trickRoom.value });

    combat.setupTurns();
    const takeTurn = combat.combatants.get(operations.find((o) => o.type === "takeTurn")?.combatantId ?? "");
    if (takeTurn) {
        const turn = combat.turns.findIndex((c) => c.id === takeTurn.id);
        // diff: false - the index may not change while the combatant at it does.
        await combat.update({ turn }, { diff: false, peTakeTurn: true, turnEvents: false });
        if (takeTurn.roundOfLastTurn !== combat.round) await takeTurn.startTurn();
    } else if (currentId) {
        // The same combatant keeps playing, whatever index the new order gives it.
        const turn = combat.turns.findIndex((c) => c.id === currentId);
        if (turn >= 0 && turn !== combat.turn) await combat.update({ turn }, { peReorder: true, turnEvents: false });
    }
    ui.combat?.render();

    await remindBluff(combat, [...markers].filter(([, list]) => list.length).map(([id]) => id));

    const endTurn = operations.find((o) => o.type === "endTurn");
    if (endTurn && combat.combatant?.id === endTurn.combatantId) await combat.nextTurn();
    return true;
}

/** Run operations here when this client is a GM, else ask the active one. */
async function requestOperations(combat, operations) {
    if (!operations.length) return true;
    if (game.user.isGM) return runOperations(combat.id, operations);

    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications.warn(localize(`${KEY}.NoGm`));
        return false;
    }
    const requestId = foundry.utils.randomID();
    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            pending.delete(requestId);
            ui.notifications.warn(localize(`${KEY}.NoGm`));
            resolve(false);
        }, TIMEOUT_MS);
        pending.set(requestId, (ok) => {
            clearTimeout(timer);
            resolve(ok === true);
        });
        emitSocket(RUN, { requestId, userId: game.user.id, gmId: gm.id, combatId: combat.id, operations });
    });
}

onSocket(RUN, async ({ requestId, userId, gmId, combatId, operations }) => {
    if (game.user.id !== gmId) return;
    let ok = false;
    try {
        ok = Array.isArray(operations) && await runOperations(combatId, operations);
    } finally {
        emitSocket(DONE, { requestId, userId, ok });
    }
});

onSocket(DONE, ({ requestId, userId, ok }) => {
    if (game.user.id !== userId) return;
    const resolve = pending.get(requestId);
    pending.delete(requestId);
    resolve?.(ok === true);
});

/* -------------------------------------------- */
/*  Chat                                        */
/* -------------------------------------------- */

async function announce(key, data, { combatants = [], whisper = null } = {}) {
    const escaped = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Handlebars.escapeExpression(v)]));
    const hidden = combatants.some((c) => c?.hidden);
    await ChatMessage.create({
        content: `<p>${localize(`${KEY}.${key}`, escaped)}</p>`,
        speaker: { alias: localize(`${KEY}.Speaker`) },
        whisper: hidden ? ChatMessage.getWhisperRecipients("GM").map((u) => u.id) : whisper ?? []
    });
}

/** Entrée Maîtrisée: a Pokémon that changes place in the order may roll Bluff at once. */
async function remindBluff(combat, combatantIds) {
    for (const id of combatantIds) {
        const combatant = combat.combatants.get(id);
        const trainer = trainerOf(combatant?.actor);
        if (!trainer?.items.some((i) => i.type === "feat" && BLUFF_TRAITS.includes(i.slug))) continue;
        const whisper = game.users.filter((u) => u.isGM || trainer.testUserPermission(u, "OWNER")).map((u) => u.id);
        await announce("Bluff", { name: nameOf(combatant), trainer: trainer.name }, { combatants: [combatant], whisper });
    }
}

/* -------------------------------------------- */
/*  The actions                                 */
/* -------------------------------------------- */

const refuse = (key, data) => ({ refused: localize(`${KEY}.Refused.${key}`, data) });

const mark = (combatant, marker) => ({ type: "mark", combatantId: combatant.id, marker });

/** Drop the targets Attention protects, and say so. */
async function spareProtected(targets) {
    const kept = [];
    for (const target of targets) {
        if (ignoresInitiativeLoss(target.actor)) await announce("Protected", { name: nameOf(target) }, { combatants: [target] });
        else kept.push(target);
    }
    return kept;
}

/** "Le tour de table" actions need a combat and the user's place in it. */
function context(item, targets) {
    const combat = activeCombat();
    if (!combat) return null;
    return { combat, round: combat.round, user: ownCombatant(combat, item.actor), targets: targetCombatants(combat, targets) };
}

/**
 * Each action checks that it can happen, and returns `{refused}` or `{apply}`.
 */
const ACTIONS = {
    /** À la Queue: initiative 0 until the end of the round. */
    quash(item, targets) {
        const c = context(item, targets);
        if (!c) return refuse("NoCombat");
        if (!c.targets.length) return refuse("NoTarget");
        const pendingTargets = c.targets.filter((t) => !t.hasActed);
        if (!pendingTargets.length) return refuse("Acted", { name: c.targets.map(nameOf).join(", ") });
        return {
            apply: async () => {
                for (const t of await spareProtected(pendingTargets)) {
                    if (!await requestOperations(c.combat, [mark(t, { mode: "value", value: 0, from: c.round, until: c.round })])) return;
                    await announce("Zero", { name: nameOf(t), source: item.name }, { combatants: [t] });
                }
            }
        };
    },

    /** Après Vous: the target plays right after the user. */
    "after-you"(item, targets) {
        const c = context(item, targets);
        if (!c) return refuse("NoCombat");
        const [target] = c.targets;
        if (!target || c.targets.length > 1) return refuse("OneTarget");
        const current = c.combat.combatant;
        if (target.hasActed) return refuse("Acted", { name: nameOf(target) });
        if (target === current) return refuse("Playing", { name: nameOf(target) });
        // After the user's turn; once the user has played, after the one playing.
        const anchor = c.user && (c.user === current || !c.user.hasActed) ? c.user : current;
        if (!anchor || anchor === target) return refuse("Self");
        return {
            apply: async () => {
                if (!await requestOperations(c.combat, [mark(target, { mode: "after", anchorId: anchor.id, from: c.round, until: c.round })])) return;
                await announce("After", { name: nameOf(target), anchor: nameOf(anchor) }, { combatants: [target, anchor] });
            }
        };
    },

    /** Speed Swap: the two initiatives are exchanged until the end of the combat. */
    "speed-swap"(item, targets) {
        const c = context(item, targets);
        if (!c) return refuse("NoCombat");
        const [target] = c.targets;
        if (!c.user) return refuse("NotInCombat", { name: item.actor.name });
        if (!target || c.targets.length > 1 || target === c.user) return refuse("OneTarget");
        const [mine, theirs] = [combatantValue(c.user), combatantValue(target)];
        if (mine === null || theirs === null) return refuse("NoInitiative");
        if (mine < theirs && ignoresInitiativeLoss(target.actor)) return refuse("Protected", { name: nameOf(target) });
        return { apply: () => swap(c.combat, c.user, target) };
    },

    /**
     * Sous les feux des projecteurs: at the start of the Trainer's turn, their initiative
     * with an ally Trainer's, or one of their Pokémon's with an ally Pokémon's.
     */
    spotlight(item, targets) {
        const c = context(item, targets);
        if (!c) return refuse("NoCombat");
        const { user } = c;
        if (!user || c.combat.combatant !== user || user.hasActed) return refuse("NotYourTurn");
        const trainer = item.actor;
        const allies = c.combat.turns.filter((t) => t !== user && sameSide(t.actor, trainer) && combatantValue(t) !== null);
        const own = c.combat.turns.filter((t) => trainerOf(t.actor) === trainer && combatantValue(t) !== null);
        const pairs = [
            ...allies.filter((t) => t.actor.type === "character").map((t) => [user, t]),
            ...own.flatMap((mine) => allies.filter((t) => t.actor.type === "pokemon" && t !== mine).map((t) => [mine, t]))
        ];
        if (!pairs.length) return refuse("NoPartner");
        return {
            // Asked before the use is spent, so a closed window costs nothing.
            choose: () => choosePair(item, pairs),
            apply: async ([mine, other]) => {
                await swap(c.combat, mine, other, mine === user ? [{ type: "endTurn", combatantId: user.id }] : []);
            }
        };
    },

    /** Bash!: initiative 0 for one turn still to come (this round, else the next). */
    "zero-next"(item, targets) {
        const c = context(item, targets);
        if (!c) return refuse("NoCombat");
        if (!c.targets.length) return refuse("NoTarget");
        return {
            apply: async () => {
                for (const t of await spareProtected(c.targets)) {
                    const round = t.hasActed ? c.round + 1 : c.round;
                    if (!await requestOperations(c.combat, [mark(t, { mode: "value", value: 0, from: round, until: round })])) return;
                    await announce("ZeroNext", { name: nameOf(t), source: item.name, round }, { combatants: [t] });
                }
            }
        };
    },

    /** Coup bas: the same, once the opposed check (rolled at the table) is won. */
    "low-blow"(item, targets) {
        const plan = ACTIONS["zero-next"](item, targets);
        if (plan.refused) return plan;
        return {
            choose: async () => (await foundry.applications.api.DialogV2.confirm({
                window: { title: localize(`${KEY}.LowBlow.Title`) },
                content: `<p>${localize(`${KEY}.LowBlow.Question`)}</p>`,
                rejectClose: false
            })) || null,
            apply: plan.apply
        };
    },

    /** Distorsion: from the next round, for 5 rounds; used again, it lasts 5 rounds anew. */
    "trick-room"(item) {
        const combat = activeCombat();
        if (!combat) return refuse("NoCombat");
        const round = combat.round;
        const current = combat.flags.pe?.trickRoom;
        const value = { from: isReversed(current, round) ? current.from : round + 1, until: round + 5 };
        return {
            apply: async () => {
                if (!await requestOperations(combat, [{ type: "trickRoom", value }])) return;
                await announce("TrickRoom", { from: value.from, until: value.until });
            }
        };
    },

    /** Vent Arrière: every ally gets the Effect; it does not stack. */
    tailwind(item, targets) {
        const combat = activeCombat();
        const actors = combat
            ? combat.turns.map((c) => c.actor).filter((a) => a && sameSide(a, item.actor))
            : [item.actor, ...(targets ?? []).map((t) => t.actor)];
        const recipients = [...new Set([item.actor, ...actors])]
            .filter((a) => a && !a.items.some((i) => i.type === "effect" && i.slug === "effect-tailwind"));
        if (!recipients.length) return refuse("Tailwind");
        return {
            apply: async () => {
                const effect = await fromUuid(item.referenceEffect || TAILWIND);
                if (!effect) return;
                for (const actor of recipients) await createItemsOn(actor, [effect.toObject()]);
                await announce("Tailwind", { names: recipients.map((a) => a.name).join(", ") });
            }
        };
    },

    /** Quick Charge, Rocket: first of the round, as long as nobody has finished a turn. */
    "round-first"(item) {
        const c = context(item);
        if (!c) return refuse("NoCombat");
        if (!c.user) return refuse("NotInCombat", { name: item.actor.name });
        if (c.combat.turns.some((t) => t.hasActed)) return refuse("RoundStarted");
        return {
            apply: async () => {
                const operations = [
                    mark(c.user, { mode: "first", from: c.round, until: c.round }),
                    { type: "takeTurn", combatantId: c.user.id }
                ];
                if (!await requestOperations(c.combat, operations)) return;
                await announce("First", { name: nameOf(c.user), source: item.name }, { combatants: [c.user] });
            }
        };
    },

    /** Mycelium Might: act last this round. */
    "round-last"(item) {
        const c = context(item);
        if (!c) return refuse("NoCombat");
        if (!c.user) return refuse("NotInCombat", { name: item.actor.name });
        if (c.user.hasActed) return refuse("Acted", { name: nameOf(c.user) });
        return {
            apply: async () => {
                // Playing right now: the turn is delayed, not ended, so it is taken again.
                const operations = [mark(c.user, { mode: "last", from: c.round, until: c.round })];
                if (c.combat.combatant === c.user) {
                    const next = c.combat.turns.find((t) => t !== c.user && !t.hasActed && !t.isDefeated);
                    if (next) operations.push({ type: "takeTurn", combatantId: next.id });
                }
                if (!await requestOperations(c.combat, operations)) return;
                await announce("Last", { name: nameOf(c.user), source: item.name }, { combatants: [c.user] });
            }
        };
    },

    /** Steadfast: the Effect of the Talent, on its holder. */
    "effect-self"(item) {
        return effectOn(item, [item.actor]);
    },

    /** Dazzling: the Effect of the Talent, on the targets. */
    "effect-targets"(item, targets) {
        const actors = (targets ?? []).map((t) => t.actor).filter(Boolean);
        if (!actors.length) return refuse("NoTarget");
        return effectOn(item, actors);
    }
};

function effectOn(item, actors) {
    return {
        apply: async () => {
            const effect = item.referenceEffect ? await fromUuid(item.referenceEffect) : null;
            if (!effect) return;
            for (const actor of actors) {
                if (ignoresInitiativeLoss(actor) && lowersInitiative(effect)) {
                    await announce("Protected", { name: actor.name });
                    continue;
                }
                if (actor.items.some((i) => i.type === "effect" && i.slug === effect.slug)) continue;
                await createItemsOn(actor, [effect.toObject()]);
                await announce("Effect", { name: actor.name, effect: effect.name });
            }
        }
    };
}

const lowersInitiative = (effect) =>
    (effect.system.rules ?? []).some((r) => r?.key === "FlatModifier" && r.selectors === "initiative" && Number(r.value) < 0);

/** Exchange two combatants' initiatives until the end of the combat. */
async function swap(combat, a, b, more = []) {
    const [va, vb] = [combatantValue(a), combatantValue(b)];
    const operations = [
        mark(a, { mode: "value", value: vb, from: combat.round, until: null }),
        mark(b, { mode: "value", value: va, from: combat.round, until: null }),
        ...more
    ];
    // The message first: ending the turn posts the next one's.
    await announce("Swap", { a: nameOf(a), b: nameOf(b), va: vb, vb: va }, { combatants: [a, b] });
    await requestOperations(combat, operations);
}

async function choosePair(item, pairs) {
    const options = pairs.map(([a, b], i) => {
        const label = `${nameOf(a)} (${combatantValue(a)}) ↔ ${nameOf(b)} (${combatantValue(b)})`;
        return `<option value="${i}">${Handlebars.escapeExpression(label)}</option>`;
    }).join("");
    const chosen = await foundry.applications.api.DialogV2.prompt({
        window: { title: item.name },
        content: `<div class="form-group"><label>${localize(`${KEY}.Swapping`)}</label><select name="pair">${options}</select></div>`,
        ok: { callback: (event, button) => Number(button.form.elements.pair.value) },
        rejectClose: false
    });
    return pairs[chosen] ?? null;
}

/**
 * Use an item that changes the turn order.
 *
 * @param {object} item an item of an actor, with `flags.pe.turnAction`
 * @param {object} [options]
 * @param {object[]} [options.targets] the user's targets, or an attack message's
 * @param {boolean} [options.spend] spend a use (false when the accuracy roll already did)
 * @returns {Promise<boolean>} whether the action was done
 */
async function runTurnAction(item, { targets = [...game.user.targets], spend = true } = {}) {
    const action = ACTIONS[item.flags?.pe?.turnAction];
    if (!action || !item.actor) return false;

    const plan = action(item, targets);
    if (plan.refused) {
        ui.notifications.warn(plan.refused);
        return false;
    }
    if (spend && !canUse(item)) return false;

    let choice;
    if (plan.choose) {
        choice = await plan.choose();
        if (choice === null || choice === undefined) return false;
    }
    if (spend && item.isOwner) await spendUse(item);
    await plan.apply(choice);
    return true;
}

export { runTurnAction, runOperations, requestOperations };
