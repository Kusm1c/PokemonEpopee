/**
 * Epopee: the status resistance rolls at the start of a turn.
 *
 * "Au début du tour d'un Pokémon ou Dresseur affecté d'un ou plusieurs Statuts, il jette
 *  1d100 augmenté de son Fragment de Vitesse pour chaque statut. [...] Avant de jeter le(s)
 *  dé(s), une pop-up préalable annonce tous les statuts pour lesquels le personnage va
 *  jeter des jets de résistance. Le personnage peut dans cette pop-up sacrifier une ou
 *  plusieurs de ses Actions [...] pour augmenter les résultats de TOUS les jets de statut
 *  de son tour de +25."
 *
 * 1. promptStatusRolls: the statuses to roll for (and those skipped: immunity, Hurle-Temps),
 *    and a box per Action the character may sacrifice.
 * 2. One PTUStatusCheck per status (system/check/status.js): the standard roll dialog, the
 *    sacrifices ticked or not as chosen.
 * 3. Each result changes the condition (intensity, Trap duration, Coat countdown, clone,
 *    cure) at once; the HP lost and healed are added up and applied once at the end, as
 *    flat damage: "Les dégâts infligés par un statut n'appliquent pas les Faiblesses,
 *    Résistances, Défense ou Défense Spéciale."
 *
 * "Un Pokémon ne subit pas les effets de statut en étant dans une Pokéball": a Pokémon
 * with no token on the scene rolls nothing.
 *
 * Called at the start of a turn (requestStatusResistances, on the client of the player who
 * owns the actor, system/prompts.js), and by the sheet buttons on the client that clicks
 * (statuses/sheet-buttons.js: header "Jets de statut", dice of the status list).
 */

import { statusDefinition } from "./definitions.js";
import { SACRIFICE_ACTIONS } from "./config.js";
import { speedFragment } from "./roll.js";
import { resolveStatusRoll, detonationDamage } from "./apply-effect.js";
import { combatStages, statForFormula } from "../combat-math/actor.js";
import { fragment, mdsTerm } from "../combat-math/formula.js";
import { PTUStatusCheck } from "../system/check/status.js";
import { localize } from "../i18n.js";
import { hpLossGuarded } from "../environment/rules.js";
import { promptUserFor, queryUser, STATUS_ROLLS } from "../system/prompts.js";

const K = "PTU.Epopee.Status";

/** The name a status is shown under: its condition's, without a trailing counter. */
function statusLabel(condition) {
    const own = String(condition?._source?.name ?? condition?.name ?? "").replace(/ \d+$/, "").trim();
    return own || localize(`${K}.Label.${condition.slug}`);
}

/** A condition's value as stored (intensity, clone HP), before data preparation. */
function storedValue(condition) {
    const value = condition?._source?.system?.value?.value ?? condition?.system?.value?.value;
    return Number.isFinite(Number(value)) ? Number(value) : undefined;
}

/** Is this a Pokémon resting in its Poké Ball (no token on the scene)? */
function isInBall(actor) {
    return actor?.type === "pokemon" && actor.getActiveTokens().length === 0;
}

/** Why a status gets no roll, or null. */
function immunityOf(actor, definition) {
    if (definition.pokemonOnly && actor.type !== "pokemon") return "PokemonOnly";
    const types = actor.types ?? [];
    if (definition.typeImmunities?.some(type => types.includes(type))) return "Type";
    return null;
}

/**
 * The statuses of an actor, sorted for this turn.
 * @returns {{rolled: {condition, definition}[], immune: {condition, definition, reason}[], frozen: {condition, definition}[], inBall: boolean}}
 */
function collectStatuses(actor, { inPlay = false } = {}) {
    const result = { rolled: [], immune: [], frozen: [], inBall: false };
    if (!actor) return result;
    if (!inPlay && isInBall(actor)) {
        result.inBall = true;
        return result;
    }

    const seen = new Set();
    const entries = [];
    for (const condition of actor.conditions.active) {
        const definition = statusDefinition(condition.slug);
        // Temporary copies (a rule's) are not rolled for; one roll per status.
        if (!definition || !actor.items.has(condition.id) || seen.has(definition.slug)) continue;
        seen.add(definition.slug);
        entries.push({ condition, definition });
    }

    // Hurle-Temps: "Les PVs et les Statuts (autre que Hurle-Temps) de la victime ne peuvent changer."
    const timeHowl = entries.find(e => e.definition.slug === "time-howl");
    for (const entry of entries) {
        const reason = immunityOf(actor, entry.definition);
        if (reason) result.immune.push({ ...entry, reason });
        else if (timeHowl && entry !== timeHowl) result.frozen.push(entry);
        else result.rolled.push(entry);
    }
    return result;
}

/**
 * Step 1: the pop-up. Lists the statuses, offers the Actions to sacrifice.
 * @returns {Promise<{sacrificed: string[]}|null>} null when closed
 */
async function promptStatusRolls(actor, statuses, actions) {
    const line = ({ condition, definition }, note = "") =>
        `<li><b>${statusLabel(condition)}</b> <span style="opacity:.7">(${localize(`${K}.Kind.${definition.kind}`)})</span>${note}</li>`;

    const rolled = statuses.rolled.map(e => line(e)).join("");
    const skipped = [
        ...statuses.immune.map(e => line(e, ` - ${localize(`${K}.Prompt.Immune.${e.reason}`)}`)),
        ...statuses.frozen.map(e => line(e, ` - ${localize(`${K}.Prompt.Frozen`)}`))
    ].join("");

    const boxes = actions.map(action => `
        <label class="d-flex flex-row align-items-center" style="gap:6px;margin:3px 0;cursor:pointer;">
            <input type="checkbox" name="sacrifice" value="${action}"/>
            <span>${localize(`${K}.Action.${action}`)}</span>
        </label>`).join("");

    const content = `<form class="pe-status-prompt">
            <p style="margin:2px 0 4px;">${localize(`${K}.Prompt.Intro`, { name: actor.name })}</p>
            <ul style="margin:0 0 6px;">${rolled}</ul>
            ${skipped ? `<p style="margin:2px 0;">${localize(`${K}.Prompt.Skipped`)}</p><ul style="margin:0 0 6px;opacity:.8">${skipped}</ul>` : ""}
            <hr/>
            <p style="margin:2px 0 4px;"><b>${localize(`${K}.Prompt.Sacrifice`)}</b></p>
            <p style="margin:0 0 4px;font-size:90%;opacity:.8">${localize(`${K}.Prompt.SacrificeHint`)}</p>
            ${boxes}
            <p style="margin:6px 0 0;text-align:right;">
                <a class="pe-status-skip-all" style="font-size:85%;opacity:.65;text-decoration:underline;cursor:pointer;"
                   data-tooltip="${localize(`${K}.Prompt.SkipAllHint`)}">${localize(`${K}.Prompt.SkipAll`)}</a>
            </p>
        </form>`;

    // Resolves {sacrificed} on "Jeter", {skipped: true} on the discreet "Passer tous les statuts"
    // link, null when the window is closed (nothing is rolled either way).
    return new Promise((resolve) => {
        let settled = false;
        const settle = (value) => { if (!settled) { settled = true; resolve(value); } };
        const dialog = new Dialog({
            title: localize(`${K}.Prompt.Title`, { name: actor.name }),
            content,
            buttons: {
                roll: {
                    icon: '<i class="fas fa-dice-d20"></i>',
                    label: localize(`${K}.Prompt.Roll`),
                    callback: (html) => settle({
                        sacrificed: $(html).find("input[name=sacrifice]:checked").toArray().map(i => i.value).filter(a => actions.includes(a))
                    })
                }
            },
            default: "roll",
            render: (html) => {
                $(html).find(".pe-status-skip-all").on("click", (event) => {
                    event.preventDefault();
                    settle({ skipped: true });
                    dialog.close();
                });
            },
            close: () => settle(null)
        }, { width: 400 });
        dialog.render(true);
    });
}

/** Confusion: the highest "Modérée" value - the Fragment - of ATK and ATK SPÉ. */
function moderateSelfDamage(actor) {
    return Math.max(fragment(statForFormula(actor, "atk")), fragment(statForFormula(actor, "spatk")));
}

/** The text of the band a roll fell in. */
function bandText(definition, band) {
    if (!band) return "";
    const own = `${K}.Effect.${definition.slug}.${band.key}`;
    if (game.i18n.has(own)) return localize(own);
    if (definition.kind === "trap") return localize(`${K}.Effect.Trap.${band.key}`);
    if (definition.kind === "coat") return localize(`${K}.Effect.Coat.${band.key}`);
    return "";
}

/** The chat card's lines under the roll. */
function resultHtml({ definition, tier, band, changes }) {
    const lines = [`<p style="margin:2px 0;"><b>${localize(`${K}.Chat.Tier`, { tier: localize(`${K}.Tier.${tier.id}`) })}</b></p>`];
    const text = bandText(definition, band);
    if (text) lines.push(`<p style="margin:2px 0;">${text}</p>`);

    const facts = [];
    if (changes.hpLoss) facts.push(localize(`${K}.Chat.HpLoss`, { hp: changes.hpLoss }));
    if (changes.hpLossAtTurnEnd) facts.push(localize(`${K}.Chat.HpLossAtTurnEnd`, { hp: changes.hpLossAtTurnEnd }));
    if (changes.heal) facts.push(localize(`${K}.Chat.Heal`, { hp: changes.heal }));
    if (changes.intensity) facts.push(localize(`${K}.Chat.Intensity`, changes.intensity));
    if (changes.duration) facts.push(localize(`${K}.Chat.Duration`, { turns: Math.abs(changes.duration.delta) }));
    if (changes.decay?.to != null) facts.push(localize(`${K}.Chat.Decay`, { n: changes.decay.to }));
    if (changes.decay && changes.decay.to == null) facts.push(localize(`${K}.Chat.Renewed`));
    if (changes.clone) facts.push(localize(`${K}.Chat.Clone`, changes.clone));
    if (changes.cured) facts.push(`<b>${localize(`${K}.Chat.Cured`)}</b>`);
    if (facts.length) lines.push(`<p style="margin:2px 0;">${facts.join(" ")}</p>`);

    return `<div class="pe-status-result" style="padding:2px 4px;">${lines.join("")}</div>`;
}

/** Write a roll's changes on the condition. Its HP are applied by the caller. */
async function applyConditionChanges(condition, changes, band) {
    if (changes.cured) {
        await condition.delete();
        return;
    }
    // The turn's result, until the next roll: roll option "status:<slug>:<band>"
    // (PTUCondition#prepareActorData), which the sheet's rules test (Paralysie: -20 in skill checks).
    const update = { "flags.pe.status.band": band?.key ?? null };
    if (changes.intensity) update["system.value.value"] = changes.intensity.to;
    if (changes.clone) update["system.value.value"] = changes.clone.to;
    if (changes.duration) update["system.duration.value"] = changes.duration.to;
    if (changes.decay) update["flags.pe.status.decay"] = changes.decay.to;
    // Lost at the end of the turn: PTUCondition#onTurnEnd (applyPendingStatusDamage).
    if (changes.hpLossAtTurnEnd || condition.flags?.pe?.status?.pendingHpLoss) {
        update["flags.pe.status.pendingHpLoss"] = changes.hpLossAtTurnEnd || null;
    }
    if (Object.keys(update).length) await condition.update(update);
}

/**
 * The turn's status rolls for an actor.
 * @param {Actor} actor
 * @param {object} [options]
 * @param {Event} [options.event]
 * @param {boolean} [options.silent] say nothing when there is nothing to roll
 * @param {boolean} [options.inPlay] the caller already saw that the Pokémon is not in its ball
 * @returns {Promise<{rolled: number, hpLoss: number, heal: number}|null>}
 */
async function runStatusResistances(actor, { event = null, silent = true, inPlay = false } = {}) {
    if (!actor?.isOwner) return null;

    const statuses = collectStatuses(actor, { inPlay });
    if (statuses.inBall || !statuses.rolled.length) {
        if (!silent) ui.notifications.info(localize(statuses.inBall ? `${K}.Notify.InBall` : `${K}.Notify.Nothing`, { name: actor.name }));
        return null;
    }

    const actions = SACRIFICE_ACTIONS[actor.type] ?? [];
    const choice = await promptStatusRolls(actor, statuses, actions);
    if (!choice) return null;
    if (choice.skipped) {
        ui.notifications.info(localize(`${K}.Notify.Skipped`, { name: actor.name }));
        return { rolled: 0, hpLoss: 0, heal: 0, skipped: true };
    }

    // The Speed is read as the sheet has it: halved by Paralysie's rule (system.stats.spd.halved).
    const paralysed = (Number(actor.system.stats?.spd?.halved) || 0) > 0;
    const speed = speedFragment(statForFormula(actor, "spd") || actor.system.stats?.spd?.value || 0);
    const speedDice = mdsTerm(actor.system.level?.current ?? 1, combatStages(actor, "spd")).formula;

    let hpLoss = 0;
    let heal = 0;
    let rolled = 0;
    for (const { condition, definition } of statuses.rolled) {
        // A status cured by an earlier roll of the turn (or deleted meanwhile) is skipped.
        if (!actor.items.has(condition.id)) continue;

        const label = statusLabel(condition);
        const check = new PTUStatusCheck({
            actor,
            condition,
            definition,
            label,
            speedFragment: speed,
            paralysed,
            speedDice,
            actions,
            sacrificed: choice.sacrificed,
            event,
            resolve: async (total) => {
                const remaining = condition.remainingDuration?.remaining;
                const result = resolveStatusRoll(definition, total, {
                    maxHp: actor.system.health?.max ?? 0,
                    // The stored value: the prepared one turns a 0 into 1 (PTUCondition#prepareBaseData).
                    intensity: storedValue(condition),
                    decay: condition.flags?.pe?.status?.decay ?? null,
                    clone: storedValue(condition),
                    moderateDamage: moderateSelfDamage(actor),
                    durationTotal: condition.system.duration?.unit === "rounds" ? Number(condition.system.duration.value) : null,
                    durationRemaining: Number.isFinite(remaining) ? remaining : undefined
                });
                // Soin Poison, Ignifugé: this status takes no HP.
                if (!hpLossGuarded(actor, definition.slug)) hpLoss += result.changes.hpLoss;
                heal += result.changes.heal;
                await applyConditionChanges(condition, result.changes, result.band);
                return resultHtml({ definition, ...result });
            }
        });
        const result = await check.executeCheck();
        if (result) rolled += 1;
    }

    // Garde Magik: no HP lost to a status.
    if (hpLossGuarded(actor)) hpLoss = 0;
    const net = hpLoss - heal;
    const timeHowl = actor.conditions.active.some(c => c.slug === "time-howl");
    if (net !== 0 && !timeHowl) await actor.applyDamage({ damage: net, effectiveness: -1, skipIWR: true });

    return { rolled, hpLoss, heal };
}

/**
 * The start of a turn: the rolls are asked of the connected player who owns the actor, of
 * the GM when there is none. Waits for them, so the turn goes on once they are made.
 */
async function requestStatusResistances(actor) {
    const { rolled, inBall } = collectStatuses(actor);
    if (inBall || !rolled.length) return;
    await queryUser(promptUserFor(actor), STATUS_ROLLS, { actorUuid: actor.uuid }, () => runStatusResistances(actor));
}

/**
 * The end-of-turn damage of a status rolled at the start of the turn (Brûlure, Engelure):
 * applied as flat damage, then cleared. Called by PTUCondition#onTurnEnd.
 * @param {Item} condition
 */
async function applyPendingStatusDamage(condition) {
    const actor = condition?.actor;
    const pending = Number(condition?.flags?.pe?.status?.pendingHpLoss) || 0;
    if (!actor || pending <= 0) return;
    await condition.update({ "flags.pe.status.pendingHpLoss": null });
    // Hurle-Temps: "Les PVs [...] de la victime ne peuvent changer."
    if (actor.conditions.active.some(c => c.slug === "time-howl") || hpLossGuarded(actor) || hpLossGuarded(actor, condition.slug)) return;
    await actor.applyDamage({ damage: pending, effectiveness: -1, skipIWR: true });
}

/**
 * "[...] est purgé si le Pokémon est rappelé dans sa Pokéball pendant au moins un tour."
 * Amoureux, Confusion, the Traps and the Coats end; Empoisonnement and Sommeil go back to
 * their starting intensity. No recall is tracked by the system: the "Rappel" button of a Pokémon sheet (sheet-buttons.js).
 * @returns {Promise<string[]>} the names of the statuses changed
 */
async function purgeOnRecall(actor) {
    const changed = [];
    for (const condition of actor?.conditions.active ?? []) {
        const definition = statusDefinition(condition.slug);
        if (!definition || !actor.items.has(condition.id)) continue;
        if (definition.onRecall === "cure") {
            changed.push(statusLabel(condition));
            await condition.delete();
        } else if (definition.onRecall === "resetIntensity" && definition.intensity) {
            changed.push(statusLabel(condition));
            await condition.update({ "system.value.value": definition.intensity.recall });
        }
    }
    if (changed.length) {
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content: `<p>${localize(`${K}.Chat.Recall`, { name: actor.name, statuses: changed.join(", ") })}</p>`
        });
    }
    return changed;
}

/**
 * A move a status gives its bearer resolves one of the status's effects
 * (flags.pe.statusAction, read by PTUMove#use).
 *   "powder-cloud-detonation": Nuée de Poudre explodes when its bearer uses a Fire move:
 *   4 Fragments de PV per level of intensity as status damage, then the coat ends (its
 *   move goes with it, GrantItem cascade).
 * @returns {Promise<boolean>} whether the action was handled (the move does nothing else)
 */
async function runStatusAction(actor, action, { move = null } = {}) {
    if (!actor || !action) return false;
    const entry = (actor.conditions?.active ?? [])
        .map(condition => ({ condition, definition: statusDefinition(condition.slug) }))
        .find(({ definition }) => definition?.detonation?.action === action);
    if (!entry) {
        ui.notifications.warn(localize(`${K}.Notify.NoStatusFor`, { name: actor.name, move: move?.name ?? action }));
        return true;
    }

    const { condition, definition } = entry;
    const intensity = storedValue(condition);
    const damage = detonationDamage(actor.system.health?.max ?? 0, intensity, definition.detonation.hpFragmentsPerIntensity);
    const label = statusLabel(condition);

    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="pe-status-result" style="padding:2px 4px;">
            <p style="margin:2px 0;"><b>${localize(`${K}.Chat.Detonation`, { name: actor.name, status: label })}</b></p>
            <p style="margin:2px 0;">${localize(`${K}.Chat.HpLoss`, { hp: damage })} ${localize(`${K}.Chat.DetonationDetail`, { intensity })}</p>
            <p style="margin:2px 0;"><b>${localize(`${K}.Chat.Cured`)}</b></p>
        </div>`
    });

    await condition.delete();
    // Hurle-Temps: "Les PVs [...] de la victime ne peuvent changer."
    const timeHowl = actor.conditions.active.some(c => c.slug === "time-howl");
    if (damage > 0 && !timeHowl) await actor.applyDamage({ damage, effectiveness: -1, skipIWR: true });
    return true;
}

export { collectStatuses, requestStatusResistances, runStatusResistances, applyPendingStatusDamage, purgeOnRecall, runStatusAction, statusLabel, storedValue };
