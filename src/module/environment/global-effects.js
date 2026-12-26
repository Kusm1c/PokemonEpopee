/**
 * Epopee: weather, fields and zones as global Effects (PTR 4.5.0's weather made real Effects,
 * 231f03788 / 3861b1391, rebuilt for Épopée's rules).
 *
 * The list of what is in play is the world setting `pe.weatherEffects`: Effect sources, each
 * with
 *   - `system.mode`: who receives it - "all", "players" (alliance party), "opposition",
 *     "disabled";
 *   - `flags.pe.environment`: { kind, key, remaining, total, source } - kind "weather",
 *     "field" or "zone" (or none: a plain global Effect), remaining rounds (null = until
 *     removed), the user and item that started it.
 *
 * Only the actors of the combat in progress receive a copy (flagged `flags.pe.globalEffect`),
 * and an actor that joins it receives the copies at once; nothing else in the world is touched
 * (the old window reset every actor of the world at each change).
 *
 * What an Effect does comes from its rules; what the rules cannot express is read from its
 * `flags.pe.environment` definition (the compendium Effect):
 *   kind, key, duration (5), extendedDuration (8), extenders: [item slugs], side: "caster",
 *   grounded, turnStart: { hp (fragments, + heals, - hurts), exceptTypes, exceptOptions, actorTypes,
 *   grounded },
 *   onApply: { purgeStages, purgeStatuses }, trickRoom
 *
 * Limits: one weather and one field at a time; two weathers when the one who starts it has the
 * option `environment:climate-control` (Climate Control). Zones stack.
 *
 * The active GM does every write; a player's request travels over the system socket.
 */

import { localize } from "../i18n.js";
import { emitSocket, onSocket } from "../travel/socket.js";
import { hpFragment } from "../statuses/roll.js";
import { STATUS_SLUGS, hpLossGuarded, isGrounded } from "./rules.js";

const SETTING = "weatherEffects";
const KINDS = ["weather", "field", "zone"];
const LIMITS = { weather: 1, field: 1 };
const EXTRA_WEATHER = "environment:climate-control";
/** Weather keys a Poké Ball bonus can name (item/sheet/ball-tab.js). */
const WEATHER_KEYS = ["sunny", "rainy", "sandstorm", "snowstorm", "mist"];

const REQUEST = "environment.request";
const CLEAR = "environment.clear";

/** @type {Map<string, object>} id -> temporary Effect */
const cache = new Map();

/* -------------------------------------------- */
/*  Reading                                     */
/* -------------------------------------------- */

const definitionOf = (effect) => effect?.flags?.pe?.environment ?? null;
const kindOf = (effect) => (KINDS.includes(definitionOf(effect)?.kind) ? definitionOf(effect).kind : null);

/** Rebuild the in-memory list from the setting (every client, on load and on change). */
function refreshCache() {
    cache.clear();
    for (const source of game.settings.get("pe", SETTING) ?? []) {
        try {
            const item = new CONFIG.PTU.Item.proxy(foundry.utils.deepClone(source), { temporary: true });
            cache.set(item.id, item);
        }
        catch (error) {
            console.error("PE | weather: invalid global effect", source, error);
        }
    }
}

/** The global Effects in play. */
function globalEffects() {
    return [...cache.values()];
}

/** Keys of the weathers in play ("sunny"...), for Poké Ball bonuses and roll options. */
function activeWeatherKeys() {
    return globalEffects()
        .filter((e) => kindOf(e) === "weather" && e.system.mode !== "disabled")
        .map((e) => definitionOf(e).key)
        .filter(Boolean);
}

async function save(effects) {
    await game.settings.set("pe", SETTING, effects.map((e) => (e.toObject ? e.toObject() : e)));
    refreshCache();
}

/* -------------------------------------------- */
/*  Who receives what                           */
/* -------------------------------------------- */

function modeMatches(mode, actor) {
    switch (mode) {
        case "all": return true;
        case "players": return actor.alliance === "party";
        case "opposition": return actor.alliance === "opposition";
        default: return false;
    }
}

/** The actors of the combat in progress, once each (a boss's several combatants: one actor). */
function combatActors(combat = game.combat) {
    if (!combat) return [];
    const actors = new Map();
    for (const combatant of combat.combatants) {
        const actor = combatant.actor;
        if (actor) actors.set(actor.uuid, actor);
    }
    return [...actors.values()];
}

/** The copy of a global Effect put on an actor. */
function copyOf(effect) {
    const data = effect.toObject();
    delete data._id;
    foundry.utils.setProperty(data, "flags.pe.globalEffect", effect.id);
    data.system.duration = { value: -1, unit: "unlimited", expiry: null };
    return data;
}

/**
 * Give each actor of the combat the copies it should have, and take away the others.
 * Active GM only.
 * @param {object} [options]
 * @param {object[]} [options.actors] only these actors (a combatant that joins)
 */
async function sync({ actors = null } = {}) {
    if (!game.user.isActiveGM) return;
    const effects = globalEffects().filter((e) => e.system.mode !== "disabled");
    for (const actor of actors ?? combatActors()) {
        const wanted = effects.filter((e) => modeMatches(e.system.mode, actor));
        const copies = actor.items.filter((i) => i.flags?.pe?.globalEffect);
        const toDelete = copies.filter((i) => !wanted.some((e) => e.id === i.flags.pe.globalEffect)).map((i) => i.id);
        const missing = wanted.filter((e) => !copies.some((i) => i.flags.pe.globalEffect === e.id));
        if (toDelete.length) await actor.deleteEmbeddedDocuments("Item", toDelete, { globalEffect: true });
        if (missing.length) {
            await actor.createEmbeddedDocuments("Item", missing.map(copyOf), { globalEffect: true });
            for (const effect of missing) await onApply(effect, actor);
        }
    }
}
let debouncedSync = null;
/** sync(), at most once per burst of changes. */
function syncSoon() {
    debouncedSync ??= foundry.utils.debounce(() => sync(), 200);
    debouncedSync();
}

/** Take every copy off these actors (they left the combat, or it ended). */
async function strip(actors) {
    if (!game.user.isActiveGM) return;
    for (const actor of actors) {
        const ids = actor.items.filter((i) => i.flags?.pe?.globalEffect).map((i) => i.id);
        if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids, { globalEffect: true });
    }
}

/** What an Effect does once, as it lands (Brume, Champ Brumeux). */
async function onApply(effect, actor) {
    const definition = definitionOf(effect);
    const apply = definition?.onApply;
    if (!apply) return;
    if (definition.grounded && !isGrounded(actor)) return;
    if (apply.purgeStages) {
        const updates = {};
        const source = actor._source?.system ?? {};
        const paths = [
            ...["atk", "def", "spatk", "spdef", "spd"].map((stat) => `stats.${stat}.stage`),
            "secondaryStats.precision.stage",
            "secondaryStats.esquive.stage"
        ];
        for (const path of paths) {
            const stage = foundry.utils.getProperty(source, path);
            if (stage?.value) updates[`system.${path}.value`] = 0;
            if (stage?.mod) updates[`system.${path}.mod`] = 0;
        }
        if (Object.keys(updates).length) await actor.update(updates);
    }
    if (apply.purgeStatuses) {
        const ids = actor.itemTypes.condition
            .filter((c) => STATUS_SLUGS.has(c.slug) || STATUS_SLUGS.has(c.system?.slug))
            .map((c) => c.id);
        if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
    }
}

/* -------------------------------------------- */
/*  Durations                                   */
/* -------------------------------------------- */

/** A new round: every timed entry loses one; those at 0 end. Active GM. */
async function tickRound(combat) {
    if (!game.user.isActiveGM || combat !== game.combat) return;
    const effects = globalEffects();
    const ended = [];
    let changed = false;
    for (const effect of effects) {
        const env = effect.flags?.pe?.environment;
        if (!env || env.remaining === null || env.remaining === undefined) continue;
        const remaining = Number(env.remaining) - 1;
        changed = true;
        if (remaining <= 0) ended.push(effect);
        else effect.updateSource({ "flags.pe.environment.remaining": remaining });
    }
    if (!changed) return syncTrickRoom(combat);
    const kept = effects.filter((e) => !ended.includes(e));
    await save(kept);
    await syncTrickRoom(combat);
    for (const effect of ended) await announce("End", { name: effect.name });
}

/** Timed entries end with the combat; those without an end stay in the window. */
async function onCombatEnd(combat) {
    if (!game.user.isActiveGM) return;
    await strip(combatActors(combat));
    const effects = globalEffects();
    const kept = effects.filter((e) => {
        const remaining = e.flags?.pe?.environment?.remaining;
        return remaining === null || remaining === undefined;
    });
    if (kept.length !== effects.length) await save(kept);
}

/* -------------------------------------------- */
/*  Turn start: Tempête de Sable, Champ Herbu   */
/* -------------------------------------------- */

async function onTurnStart(combatant, combat, userId) {
    if (userId !== game.user.id) return;
    const actor = combatant?.actor;
    if (!actor || combat !== game.combat) return;
    for (const copy of actor.items.filter((i) => i.flags?.pe?.globalEffect)) {
        const effect = cache.get(copy.flags.pe.globalEffect) ?? copy;
        const turnStart = definitionOf(effect)?.turnStart;
        if (!turnStart?.hp) continue;
        if (turnStart.grounded && !isGrounded(actor)) continue;
        if (turnStart.actorTypes && !turnStart.actorTypes.includes(actor.type)) continue;
        const types = actor.types ?? [];
        if (turnStart.exceptTypes?.some((t) => types.includes(t))) continue;
        // Sand Stream, Overcoat...: the roll options that spare an actor.
        if (turnStart.exceptOptions?.some((o) => actor.rollOptions?.all?.[o])) continue;
        // Garde Magik, Permafrost.
        if (turnStart.hp < 0 && hpLossGuarded(actor, "weather")) continue;
        const max = Number(actor.system.health?.max) || 0;
        const amount = hpFragment(max) * Math.abs(Number(turnStart.hp));
        if (!amount) continue;
        const current = Number(actor.system.health?.value) || 0;
        const value = turnStart.hp > 0 ? Math.min(max, current + amount) : Math.max(0, current - amount);
        if (value === current) continue;
        await actor.update({ "system.health.value": value });
        await announce(turnStart.hp > 0 ? "Heal" : "Hurt", { name: actor.name, amount, effect: copy.name });
    }
}

/* -------------------------------------------- */
/*  Adding and removing (GM)                    */
/* -------------------------------------------- */

/**
 * The default duration of an entry: none (until removed) when the GM drops it, its duration
 * when a move or ability starts it, its extended duration when the one who starts it carries
 * one of its extenders (a Roche, a Champ'Duit).
 */
function defaultDuration(definition, sourceActor) {
    if (!definition || !sourceActor) return null;
    const base = Number(definition.duration) || null;
    const extenders = definition.extenders ?? [];
    const extended = extenders.length && sourceActor.items.some((i) => i.type === "item" && extenders.includes(i.slug)
        && (Number(i.system?.quantity ?? 1) > 0));
    return extended ? Number(definition.extendedDuration) || base : base;
}

/** The side a "caster" zone (Vent Arrière) helps. */
function defaultMode(definition, sourceActor) {
    if (definition?.side !== "caster") return "all";
    if (sourceActor?.alliance === "opposition") return "opposition";
    return "players";
}

/** Climate Control (the Trainer's Feature, or the user's own): two weathers at a time. */
function hasClimateControl(actor) {
    if (!actor) return false;
    if (actor.getRollOptions?.().includes(EXTRA_WEATHER)) return true;
    const trainer = actor.type === "pokemon" ? actor.partyTrainer ?? actor.trainer ?? null : null;
    return !!trainer?.getRollOptions?.().includes(EXTRA_WEATHER);
}

/**
 * Ask the GM how long, for whom, and what it replaces.
 * @returns {Promise<{remaining: number|null, mode: string, remove: string[]}|null>}
 */
async function promptAdd(effect, { sourceActor = null, sourceName = "" } = {}) {
    const definition = definitionOf(effect) ?? {};
    const kind = kindOf(effect);
    const duration = defaultDuration(definition, sourceActor);
    const mode = defaultMode(definition, sourceActor);

    const limit = (LIMITS[kind] ?? Infinity) + (kind === "weather" && hasClimateControl(sourceActor) ? 1 : 0);
    const sameKind = kind && LIMITS[kind] ? globalEffects().filter((e) => kindOf(e) === kind) : [];
    // Pre-ticked: the oldest ones, as many as needed to stay within the limit.
    const toFree = Math.max(0, sameKind.length + 1 - limit);
    // The same entry already in play is replaced (it does not stack); a "caster" zone only on
    // the same side (a Vent Arrière on each side is two entries).
    const sameKey = globalEffects().filter((e) => definition.key && definitionOf(e)?.key === definition.key && kindOf(e) === kind
        && (definition.side !== "caster" || e.system.mode === mode));

    const modes = CONFIG.PTU.data.weather.modeOptions;
    const options = Object.entries(modes)
        .filter(([key]) => key !== "disabled")
        .map(([key, label]) => `<option value="${key}"${key === mode ? " selected" : ""}>${game.i18n.localize(label)}</option>`)
        .join("");
    const removable = [...new Set([...sameKind, ...sameKey])];
    const removeRows = removable.map((e, i) => `<label class="pe-env-remove"><input type="checkbox" name="remove" value="${e.id}"${(i < toFree || sameKey.includes(e)) ? " checked" : ""}/> ${Handlebars.escapeExpression(e.name)}${remainingText(e)}</label>`).join("");

    const content = `
        <div class="pe-env-prompt">
            ${sourceName ? `<p class="pe-env-source">${localize("PTU.Epopee.Environment.Prompt.Source", { source: Handlebars.escapeExpression(sourceName) })}</p>` : ""}
            <div class="form-group">
                <label>${localize("PTU.Epopee.Environment.Prompt.Duration")}</label>
                <div class="form-fields">
                    <label><input type="radio" name="timed" value="no"${duration === null ? " checked" : ""}/> ${localize("PTU.Epopee.Environment.Prompt.Forever")}</label>
                    <label><input type="radio" name="timed" value="yes"${duration !== null ? " checked" : ""}/> <input type="number" name="rounds" min="1" step="1" value="${duration ?? definition.duration ?? 5}" style="width:4em"/> ${localize("PTU.Epopee.Environment.Prompt.Rounds")}</label>
                </div>
                ${definition.extendedDuration ? `<p class="hint">${localize("PTU.Epopee.Environment.Prompt.DurationHint", { base: definition.duration, extended: definition.extendedDuration })}</p>` : ""}
            </div>
            <div class="form-group">
                <label>${localize("PTU.Epopee.Environment.Prompt.Mode")}</label>
                <select name="mode">${options}</select>
            </div>
            ${removeRows ? `<fieldset><legend>${localize(sameKey.length && !toFree ? "PTU.Epopee.Environment.Prompt.Refresh" : `PTU.Epopee.Environment.Prompt.Replace.${kind}`, { limit })}</legend>${removeRows}</fieldset>` : ""}
        </div>`;

    const result = await foundry.applications.api.DialogV2.prompt({
        window: { title: effect.name, icon: "fas fa-cloud-sun-rain" },
        content,
        ok: {
            label: localize("PTU.Epopee.Environment.Prompt.Apply"),
            callback: (_event, button) => {
                const form = button.form;
                const timed = form.querySelector("input[name=timed]:checked")?.value === "yes";
                const rounds = Math.max(1, Math.floor(Number(form.querySelector("input[name=rounds]")?.value) || 1));
                return {
                    remaining: timed ? rounds : null,
                    mode: form.querySelector("select[name=mode]")?.value ?? mode,
                    remove: [...form.querySelectorAll("input[name=remove]:checked")].map((i) => i.value)
                };
            }
        },
        rejectClose: false
    }).catch(() => null);
    return result ?? null;
}

const remainingText = (effect) => {
    const remaining = effect.flags?.pe?.environment?.remaining;
    return remaining === null || remaining === undefined ? "" : ` (${localize("PTU.Epopee.Environment.RoundsLeft", { n: remaining })})`;
};

/**
 * Put an Effect in play (GM).
 * @param {object} effect an Effect document (compendium or world)
 * @param {object} [options]
 * @param {string} [options.sourceActorUuid] who starts it (a move, an ability)
 * @param {string} [options.sourceName] the move or ability
 * @param {boolean} [options.prompt] ask the GM (default true)
 */
async function addGlobalEffect(effect, { sourceActorUuid = null, sourceName = "", prompt = true } = {}) {
    if (!game.user.isGM) return requestAdd(effect.uuid, { sourceActorUuid, sourceName });
    if (!(effect instanceof CONFIG.PTU.Item.documentClass) || !["effect", "condition"].includes(effect.type)) return false;

    const sourceActor = sourceActorUuid ? await fromUuid(sourceActorUuid).catch(() => null) : null;
    const definition = definitionOf(effect) ?? {};
    const choice = prompt
        ? await promptAdd(effect, { sourceActor, sourceName })
        : { remaining: defaultDuration(definition, sourceActor), mode: defaultMode(definition, sourceActor), remove: [] };
    if (!choice) return false;

    const removed = globalEffects().filter((e) => choice.remove.includes(e.id));
    const kept = globalEffects().filter((e) => !choice.remove.includes(e.id));

    const data = effect.toObject();
    data._id = foundry.utils.randomID();
    foundry.utils.setProperty(data, "flags.core.sourceId", effect.flags?.core?.sourceId ?? effect.uuid);
    foundry.utils.setProperty(data, "system.mode", choice.mode);
    foundry.utils.setProperty(data, "system.global", true);
    foundry.utils.setProperty(data, "flags.pe.environment", {
        ...definition,
        remaining: choice.remaining,
        total: choice.remaining,
        source: sourceName ? { name: sourceName, actor: sourceActor?.name ?? null } : null
    });

    await save([...kept, data]);
    for (const effect of removed) await afterRemove(effect, game.combat);
    await afterAdd(data, game.combat);
    await announce("Start", {
        name: data.name,
        duration: choice.remaining === null ? localize("PTU.Epopee.Environment.Forever") : localize("PTU.Epopee.Environment.RoundsLeft", { n: choice.remaining }),
        source: sourceName ? ` (${sourceName})` : ""
    });
    return true;
}

/** Take an entry out of play (GM). */
async function removeGlobalEffect(id) {
    if (!game.user.isGM) return;
    const effect = cache.get(id);
    if (!effect) return;
    await save(globalEffects().filter((e) => e.id !== id));
    await afterRemove(effect, game.combat);
}

/** Change who receives an entry, or how many rounds it has left (GM). */
async function updateGlobalEffect(id, { mode, remaining } = {}) {
    if (!game.user.isGM) return;
    const effect = cache.get(id);
    if (!effect) return;
    const updates = {};
    if (mode !== undefined) updates["system.mode"] = mode;
    if (remaining !== undefined) updates["flags.pe.environment.remaining"] = remaining;
    effect.updateSource(updates);
    await save(globalEffects());
    await syncTrickRoom(game.combat);
}

/** Last round of a Distorsion with no end (flags cannot hold Infinity). */
const OPEN_ROUND = 9999;

/**
 * Distorsion reverses the turn order while it is in play, from the round in progress: the
 * combat flag `flags.pe.trickRoom` (combat/turn-order.js) follows the entries in play. The
 * combatant playing keeps its turn; the next one is the first who has not acted in the
 * reversed order, so play goes on from the end of the list. Active GM.
 */
async function syncTrickRoom(combat = game.combat) {
    if (!game.user.isActiveGM || !combat?.started) return;
    const rooms = globalEffects().filter((e) => definitionOf(e)?.trickRoom && e.system.mode !== "disabled");
    const current = combat.flags?.pe?.trickRoom ?? null;
    let value = null;
    if (rooms.length) {
        const until = Math.max(...rooms.map((e) => {
            const remaining = definitionOf(e).remaining;
            return remaining === null || remaining === undefined ? OPEN_ROUND : combat.round + Number(remaining) - 1;
        }));
        const running = current && current.from <= combat.round && (current.until ?? -Infinity) >= combat.round;
        value = { from: running ? current.from : combat.round, until };
    }
    if (current?.from === value?.from && current?.until === value?.until) return;
    const currentId = combat.combatant?.id ?? null;
    await combat.update({ "flags.pe.trickRoom": value });
    combat.setupTurns();
    if (currentId) {
        const turn = combat.turns.findIndex((c) => c.id === currentId);
        if (turn >= 0 && turn !== combat.turn) await combat.update({ turn }, { peReorder: true, turnEvents: false });
    }
    ui.combat?.render();
}
const afterAdd = (_data, combat) => syncTrickRoom(combat);
const afterRemove = (_effect, combat) => syncTrickRoom(combat);

/* -------------------------------------------- */
/*  From a move or an ability                   */
/* -------------------------------------------- */

/**
 * Start the Effect an item names (`flags.pe.environmentEffect`, an Effect UUID), from any
 * client: a player's request goes to the active GM, who answers the prompt.
 */
async function startFromItem(item) {
    const uuid = item?.flags?.pe?.environmentEffect;
    if (!uuid) return false;
    return requestAdd(uuid, { sourceActorUuid: item.actor?.uuid ?? null, sourceName: item.name });
}

async function requestAdd(uuid, { sourceActorUuid = null, sourceName = "" } = {}) {
    if (game.user.isGM) {
        const effect = await fromUuid(uuid).catch(() => null);
        if (!effect) {
            ui.notifications.warn(localize("PTU.Epopee.Environment.Notify.Missing", { uuid }));
            return false;
        }
        return addGlobalEffect(effect, { sourceActorUuid, sourceName });
    }
    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications.warn(localize("PTU.Epopee.Environment.Notify.NoGm"));
        return false;
    }
    emitSocket(REQUEST, { gmId: gm.id, uuid, sourceActorUuid, sourceName, userName: game.user.name });
    ui.notifications.info(localize("PTU.Epopee.Environment.Notify.Sent"));
    return true;
}

onSocket(REQUEST, async ({ gmId, uuid, sourceActorUuid, sourceName }) => {
    if (game.user.id !== gmId) return;
    await requestAdd(uuid, { sourceActorUuid, sourceName });
});

/**
 * End every entry of these kinds (Anti-Brume, Ciel Gris, Air Lock: "the weather becomes
 * Clear"), from any client.
 * @param {string[]} kinds
 * @param {object} [options]
 * @param {string} [options.sourceName] the move or ability
 */
async function requestClear(kinds, { sourceName = "" } = {}) {
    if (!game.user.isGM) {
        const gm = game.users.activeGM;
        if (!gm) {
            ui.notifications.warn(localize("PTU.Epopee.Environment.Notify.NoGm"));
            return false;
        }
        emitSocket(CLEAR, { gmId: gm.id, kinds, sourceName });
        return true;
    }
    const ended = globalEffects().filter((e) => kinds.includes(kindOf(e)));
    if (!ended.length) return false;
    await save(globalEffects().filter((e) => !ended.includes(e)));
    await syncTrickRoom(game.combat);
    for (const effect of ended) await announce("End", { name: effect.name });
    return true;
}

onSocket(CLEAR, async ({ gmId, kinds, sourceName }) => {
    if (game.user.id !== gmId) return;
    await requestClear(kinds, { sourceName });
});

/* -------------------------------------------- */
/*  Chat                                        */
/* -------------------------------------------- */

async function announce(key, data) {
    if (!game.user.isGM) return;
    const escaped = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Handlebars.escapeExpression(v)]));
    await ChatMessage.create({
        content: `<p><i class="fas fa-cloud-sun-rain"></i> ${localize(`PTU.Epopee.Environment.Chat.${key}`, escaped)}</p>`,
        speaker: { alias: localize("PTU.Epopee.Environment.Speaker") }
    });
}

export {
    WEATHER_KEYS, KINDS, refreshCache, globalEffects, activeWeatherKeys, kindOf, definitionOf, sync, syncSoon, strip,
    tickRound, onCombatEnd, onTurnStart, addGlobalEffect, removeGlobalEffect, updateGlobalEffect,
    startFromItem, requestAdd, requestClear, defaultDuration, defaultMode, syncTrickRoom, OPEN_ROUND
};
