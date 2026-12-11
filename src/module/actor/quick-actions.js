/**
 * Epopee: the "Actions rapides" menu of the Trainer and Pokémon sheets, and the attrition
 * rules it applies (Repos, Fatigue, Partage des rations).
 *
 * One header button opens a drop-down listing, in this order:
 *   Fin de Scène, Fin de Jour, Soigner, Entraînement, Jets de Statut,
 *   ---, Repos Complet, Fatigue Partielle, Fatigue Complète, Partager les Rations.
 *
 * The rules, from "Attrition":
 *   - Fatigue COMPLÈTE: 5 Fragments de PV and -25 to every Modifier of the Mechanics tab
 *     (Initiative, Stat, Crit Range, Effect Range, Skill, Damage Reductions).
 *   - Fatigue PARTIELLE: Athlétisme and Concentration rolls, DD 75. A failed Athlétisme
 *     costs the HP, a failed Concentration the Modifiers.
 *   - The Modifier losses stack from day to day and last until the next Repos Complet.
 *   - Repos Complet: 5 Fragments de PV recovered, daily effects reset, Fatigue removed.
 *     It also ends the day (Fin de Jour = Fin de Scène + daily resets).
 *   - Partager les Rations: the penalties of the missing food are split between every
 *     character who ate a partial share.
 *
 * The Modifier penalty is kept on the actor (`flags.pe.fatigue.modifier`, a positive
 * number) and taken off in prepareDerivedData (applyFatiguePenalty), so it is not an
 * Effect: "Soigner" (which removes Effects and Statuses) leaves it, only a Repos Complet
 * clears it.
 */

import { localize } from "../i18n.js";
import { PERIODS, resetUses } from "../usage/engine.js";
import { hpFragment } from "../statuses/roll.js";
import { rollStatuses } from "../statuses/sheet-buttons.js";
import { updateActorOn } from "../system/gm-relay.js";
import { FATIGUE_MODIFIER_PATHS, applyFatiguePenalty, fatiguePenalty } from "./fatigue.js";

const K = "PTU.Epopee.QuickActions";

/** Fatigue Complète: Fragments de PV lost and Modifier penalty. */
const FATIGUE_HP_FRAGMENTS = 5;
const FATIGUE_MODIFIER = 25;
/** Fatigue Partielle: the DD of the Athlétisme and Concentration rolls. */
const FATIGUE_DC = 75;
/** Repos Complet: Fragments de PV recovered. */
const REST_HP_FRAGMENTS = 5;

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

function notify(message) {
    ui.notifications.info(message);
}

async function chat(actor, html) {
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: html
    });
}

/** HP lost for a number of Fragments de PV (fractions round up). */
function fragmentsToHp(actor, fragments) {
    const fragment = hpFragment(actor.system.health?.max ?? actor.system.health?.total ?? 0);
    return Math.ceil(fragments * fragment);
}

/**
 * Apply a Fatigue penalty: HP and/or stacked Modifier loss.
 * @param {Actor} actor
 * @param {object} penalty
 * @param {number} [penalty.fragments] Fragments de PV lost
 * @param {number} [penalty.modifier]  Modifier penalty added to the stack
 * @returns {Promise<{hp: number, modifier: number, total: number, ok: boolean}>}
 */
async function applyFatigue(actor, { fragments = 0, modifier = 0 } = {}) {
    const update = {};
    const hp = fragments > 0 ? fragmentsToHp(actor, fragments) : 0;
    if (hp > 0) update["system.health.value"] = (Number(actor.system.health?.value) || 0) - hp;

    const total = fatiguePenalty(actor) + (modifier > 0 ? modifier : 0);
    if (modifier > 0) update["flags.pe.fatigue.modifier"] = total;

    const ok = Object.keys(update).length ? await updateActorOn(actor, update) : true;
    return { hp, modifier: modifier > 0 ? modifier : 0, total, ok };
}

/* -------------------------------------------- */
/*  Actions                                     */
/* -------------------------------------------- */

/**
 * Fin de Scène: refills the Scene pools (EOT and per-turn ones too). A Pokémon also hands
 * its Objet Trouvé to its trainer (`handOver`, from the Pokémon sheet).
 * @returns {Promise<{refilled: string[], moved: string[]}>}
 */
async function endOfScene(actor, { handOver = null } = {}) {
    const refilled = await resetUses(actor, PERIODS.SCENE);
    const moved = handOver ? await handOver() : [];

    if (handOver) {
        const parts = [];
        if (refilled.length) parts.push(localize("PTU.Epopee.Notify.SceneRefilledPart", { n: refilled.length }));
        if (moved.length) parts.push(localize("PTU.Epopee.Notify.SceneHandedPart", { list: moved.join(", ") }));
        notify(parts.length
            ? localize("PTU.Epopee.Notify.SceneSummary", { name: actor.name, parts: parts.join("; ") })
            : localize("PTU.Epopee.Notify.SceneNothingPokemon", { name: actor.name }));
    } else {
        notify(refilled.length
            ? localize("PTU.Epopee.Notify.SceneRefilled", { name: actor.name, n: refilled.length, list: refilled.join(", ") })
            : localize("PTU.Epopee.Notify.SceneNothing", { name: actor.name }));
    }
    return { refilled, moved };
}

/**
 * The parts shared by Fin de Jour and Repos Complet: the Fin de Scène (Objet Trouvé
 * handed over), then every daily pool - and the Scene / EOT / per-turn ones, which a day
 * contains - refilled.
 * @returns {Promise<string[]>} the summary parts
 */
async function dayParts(actor, { handOver = null } = {}) {
    const moved = handOver ? await handOver() : [];
    const refilled = await resetUses(actor, PERIODS.DAILY);

    const parts = [];
    if (refilled.length) parts.push(localize(`${K}.Notify.RefilledPart`, { n: refilled.length }));
    if (moved.length) parts.push(localize("PTU.Epopee.Notify.SceneHandedPart", { list: moved.join(", ") }));
    return parts;
}

/** Fin de Jour: Fin de Scène + reset of the daily effects. */
async function endOfDay(actor, { handOver = null } = {}) {
    const parts = await dayParts(actor, { handOver });
    notify(parts.length
        ? localize(`${K}.Notify.DaySummary`, { name: actor.name, parts: parts.join("; ") })
        : localize(`${K}.Notify.DayNothing`, { name: actor.name }));
}

/**
 * The Statuses and Effects "Soigner" removes. An Effect granted by something else than a
 * Status or an Effect (a Talent's passive Effect) belongs to its granter and stays; one
 * granted by an item being removed goes with it (GrantItem cascade), so it is not listed.
 */
function removableAilments(actor) {
    const kinds = ["condition", "effect"];
    const candidates = actor.items.filter(item => kinds.includes(item.type));
    const ids = new Set(candidates.map(item => item.id));

    return candidates.filter(item => {
        const granterId = item.flags?.pe?.grantedBy?.id;
        if (!granterId) return true;
        const granter = actor.items.get(granterId);
        if (!granter) return true;
        if (!kinds.includes(granter.type)) return false; // owned by a Talent, an Edge...
        return !ids.has(granterId);                      // leaves with its granter
    });
}

/** Soigner: 100% of the HP, and every Status and Effect removed. */
async function healFully(actor) {
    const from = Number(actor.system.health?.value) || 0;
    const to = Number(actor.system.health?.total ?? actor.system.health?.max) || 0;
    const ailments = removableAilments(actor);

    if (from >= to && !ailments.length) {
        return notify(localize(`${K}.Notify.HealNothing`, { name: actor.name }));
    }

    const names = ailments.map(item => item.name);
    if (from < to) await actor.update({ "system.health.value": to });
    if (ailments.length) {
        const ids = ailments.map(item => item.id).filter(id => actor.items.has(id));
        if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
    }

    const lines = [];
    if (from < to) lines.push(localize("PTU.Epopee.Notify.Healed", { name: actor.name, from, to }));
    else lines.push(localize(`${K}.Notify.HealFull`, { name: actor.name }));
    if (names.length) lines.push(localize(`${K}.Notify.HealCleared`, { list: names.join(", ") }));
    await chat(actor, lines.map(line => `<p>${line}</p>`).join(""));
}

/** Repos Complet: 5 Fragments de PV, Fatigue removed, then Fin de Jour. */
async function fullRest(actor, { handOver = null } = {}) {
    const max = Number(actor.system.health?.max ?? actor.system.health?.total) || 0;
    const current = Number(actor.system.health?.value) || 0;
    const healed = Math.max(0, Math.min(max, current + fragmentsToHp(actor, REST_HP_FRAGMENTS)) - current);
    const fatigue = fatiguePenalty(actor);

    const update = {};
    if (healed > 0) update["system.health.value"] = current + healed;
    if (fatigue) update["flags.pe.-=fatigue"] = null;
    if (Object.keys(update).length) await actor.update(update);

    const parts = [localize(`${K}.Notify.RestHealedPart`, { heal: healed, n: REST_HP_FRAGMENTS })];
    if (fatigue) parts.push(localize(`${K}.Notify.RestFatiguePart`, { value: fatigue }));
    parts.push(...await dayParts(actor, { handOver }));

    const message = localize(`${K}.Notify.RestSummary`, { name: actor.name, parts: parts.join("; ") });
    notify(message);
    await chat(actor, `<p>${message}</p>`);
}

/** Fatigue Complète: 5 Fragments de PV and -25 to the Modifiers. */
async function completeFatigue(actor) {
    const result = await applyFatigue(actor, { fragments: FATIGUE_HP_FRAGMENTS, modifier: FATIGUE_MODIFIER });
    if (!result.ok) return;
    await chat(actor, `<p>${localize(`${K}.Notify.FatigueComplete`, {
        name: actor.name,
        hp: result.hp,
        n: FATIGUE_HP_FRAGMENTS,
        modifier: result.modifier,
        total: result.total
    })}</p>`);
}

/**
 * One roll of the Fatigue Partielle.
 * @returns {Promise<boolean|null>} success, or null when the roll was cancelled
 */
async function rollFatigueSkill(actor, skill, event) {
    const action = actor.attributes?.skills?.[skill];
    if (!action?.roll) {
        ui.notifications.warn(localize(`${K}.Notify.NoSkill`, { name: actor.name, skill: localize(`PTU.Skills.${skill}`) }));
        return null;
    }

    const result = await action.roll({
        event,
        title: localize(`${K}.Fatigue.RollTitle`, { skill: localize(`PTU.Skills.${skill}`), dc: FATIGUE_DC }),
        dc: {
            value: FATIGUE_DC,
            slug: localize(`${K}.Fatigue.DcLabel`),
            uuids: { actor: actor.uuid, token: null }
        },
        targets: []
    });
    if (!result) return null;

    const outcome = result.targets?.[0]?.outcome;
    if (outcome) return outcome === "hit";
    const total = result.rolls?.[0]?.total;
    return Number.isFinite(total) ? total >= FATIGUE_DC : null;
}

/** Fatigue Partielle: Athlétisme (HP) and Concentration (Modifiers), DD 75. */
async function partialFatigue(actor, event = null) {
    const athletics = await rollFatigueSkill(actor, "athletics", event);
    const focus = await rollFatigueSkill(actor, "focus", event);

    if (athletics === null && focus === null) {
        return notify(localize(`${K}.Notify.FatigueCancelled`, { name: actor.name }));
    }

    const result = await applyFatigue(actor, {
        fragments: athletics === false ? FATIGUE_HP_FRAGMENTS : 0,
        modifier: focus === false ? FATIGUE_MODIFIER : 0
    });
    if (!result.ok) return;

    const line = (skill, outcome, failText) => {
        const label = localize(`PTU.Skills.${skill}`);
        if (outcome === null) return localize(`${K}.Notify.PartialSkipped`, { skill: label });
        if (outcome) return localize(`${K}.Notify.PartialSuccess`, { skill: label });
        return localize(`${K}.Notify.PartialFailure`, { skill: label, effect: failText });
    };

    const lines = [
        localize(`${K}.Notify.FatiguePartial`, { name: actor.name }),
        line("athletics", athletics, localize(`${K}.Notify.HpPart`, { hp: result.hp, n: FATIGUE_HP_FRAGMENTS })),
        line("focus", focus, localize(`${K}.Notify.ModifierPart`, { modifier: result.modifier, total: result.total }))
    ];
    await chat(actor, `<p>${lines[0]}</p><ul>${lines.slice(1).map(l => `<li>${l}</li>`).join("")}</ul>`);
}

/* -------------------------------------------- */
/*  Partager les Rations                        */
/* -------------------------------------------- */

/** The characters a ration can be shared with: player characters this user can see. */
function rationCandidates(actor) {
    return game.actors
        .filter(a => a.id !== actor.id && a.type === "character" && a.visible && (a.hasPlayerOwner || a.isOwner))
        .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
}

/** The share of each participant: the missing rations' penalty, split evenly. */
function rationShare(missing, count) {
    const n = Math.max(1, count);
    const m = Math.max(1, missing);
    return {
        fragments: (FATIGUE_HP_FRAGMENTS * m) / n,
        modifier: Math.ceil((FATIGUE_MODIFIER * m) / n)
    };
}

function formatNumber(value) {
    return Number.isInteger(value) ? String(value) : value.toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 });
}

/** Ask who shares the rations, and how many rations are missing. */
function promptRationShare(actor) {
    const candidates = rationCandidates(actor);
    const row = (a, locked) => `
        <label class="pe-ration-row">
            <input type="checkbox" name="participant" value="${a.id}" ${locked ? "checked disabled" : ""}/>
            <img src="${a.img}" width="24" height="24"/>
            <span>${foundry.utils.escapeHTML?.(a.name) ?? a.name}</span>
        </label>`;

    const content = `<form class="pe-ration-share">
            <p class="pe-ration-hint">${localize(`${K}.Share.Intro`)}</p>
            <div class="form-group">
                <label>${localize(`${K}.Share.Missing`)}</label>
                <input type="number" name="missing" value="1" min="1" step="1"/>
            </div>
            <p class="pe-ration-hint">${localize(`${K}.Share.Participants`)}</p>
            <div class="pe-ration-list">
                ${row(actor, true)}
                ${candidates.map(a => row(a, false)).join("") || `<p class="pe-ration-hint">${localize(`${K}.Share.NoCandidates`)}</p>`}
            </div>
            <p class="pe-ration-preview"></p>
        </form>`;

    const read = (html) => {
        const root = $(html);
        const missing = Math.max(1, Math.floor(Number(root.find("input[name=missing]").val()) || 1));
        const ids = root.find("input[name=participant]:checked:not(:disabled)").toArray().map(i => i.value);
        return { missing, ids };
    };

    return new Promise((resolve) => {
        let settled = false;
        const settle = (value) => { if (!settled) { settled = true; resolve(value); } };
        new Dialog({
            title: localize(`${K}.Share.Title`, { name: actor.name }),
            content,
            buttons: {
                share: {
                    icon: '<i class="fas fa-utensils"></i>',
                    label: localize(`${K}.Share.Confirm`),
                    callback: (html) => settle(read(html))
                },
                cancel: {
                    icon: '<i class="fas fa-times"></i>',
                    label: localize(`${K}.Share.Cancel`),
                    callback: () => settle(null)
                }
            },
            default: "share",
            render: (html) => {
                const root = $(html);
                const refresh = () => {
                    const { missing, ids } = read(html);
                    const count = ids.length + 1;
                    const share = rationShare(missing, count);
                    root.find(".pe-ration-preview").text(localize(`${K}.Share.Preview`, {
                        count,
                        fragments: formatNumber(share.fragments),
                        modifier: share.modifier
                    }));
                };
                root.find("input").on("change input", refresh);
                refresh();
            },
            close: () => settle(null)
        }, { width: 380 }).render(true);
    });
}

/** Partager les Rations: the missing food's Fatigue, split between the participants. */
async function shareRations(actor) {
    const answer = await promptRationShare(actor);
    if (!answer) return;

    const participants = [actor, ...answer.ids.map(id => game.actors.get(id)).filter(Boolean)];
    const share = rationShare(answer.missing, participants.length);

    const lines = [];
    for (const participant of participants) {
        const result = await applyFatigue(participant, share);
        lines.push(result.ok
            ? localize(`${K}.Share.Line`, { name: participant.name, hp: result.hp, modifier: result.modifier, total: result.total })
            : localize(`${K}.Share.Failed`, { name: participant.name }));
    }

    await chat(actor, `<p>${localize(`${K}.Share.Chat`, {
        missing: answer.missing,
        count: participants.length,
        fragments: formatNumber(share.fragments),
        modifier: share.modifier
    })}</p><ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul>`);
}

/* -------------------------------------------- */
/*  Menu                                        */
/* -------------------------------------------- */

const SEPARATOR = "separator";

/**
 * The menu's entries, in the order of the rules.
 * @param {Actor} actor
 * @param {object} handlers
 * @param {Function} [handlers.training]   (event) => void - Pokémon: the Jet d'Entraînement (Trainers have none)
 * @param {Function} [handlers.handOver]    () => Promise<string[]> - Pokémon: Objet Trouvé to the trainer
 */
function quickActionEntries(actor, { training = null, handOver = null }) {
    const entries = [
        { key: "EndOfScene", icon: "fas fa-hourglass-end", run: () => endOfScene(actor, { handOver }) },
        { key: "EndOfDay", icon: "fas fa-moon", run: () => endOfDay(actor, { handOver }) },
        { key: "Heal", icon: "fas fa-heart", run: () => healFully(actor) },
        training ? { key: "Training", icon: "fas fa-dumbbell", run: (event) => training(event) } : null,
        { key: "StatusRolls", icon: "fas fa-dice-d20", run: (event) => rollStatuses(actor, event) },
        SEPARATOR,
        { key: "FullRest", icon: "fas fa-bed", run: () => fullRest(actor, { handOver }) },
        { key: "PartialFatigue", icon: "fas fa-person-hiking", run: (event) => partialFatigue(actor, event) },
        { key: "CompleteFatigue", icon: "fas fa-face-tired", run: () => completeFatigue(actor) },
        { key: "ShareRations", icon: "fas fa-utensils", run: () => shareRations(actor) }
    ];
    return entries.filter(Boolean);
}

/** The open menu, if any: one at a time. */
let openMenu = null;

function closeQuickActionsMenu() {
    if (!openMenu) return;
    openMenu.cleanup();
    openMenu.element.remove();
    openMenu = null;
}

/**
 * Open the drop-down under the header button.
 * @param {Event} event the header button's click
 * @param {object[]} entries from quickActionEntries
 */
function openQuickActionsMenu(event, entries) {
    event?.preventDefault?.();
    const anchor = event?.currentTarget ?? event?.target?.closest?.(".header-button");
    const wasOpenHere = openMenu?.anchor === anchor;
    closeQuickActionsMenu();
    if (wasOpenHere || !anchor) return;

    const menu = document.createElement("menu");
    menu.className = "pe-quick-actions-menu";

    for (const entry of entries) {
        const li = document.createElement("li");
        if (entry === SEPARATOR) {
            li.className = "pe-quick-actions-separator";
            li.setAttribute("role", "separator");
        } else {
            li.className = "pe-quick-actions-item";
            li.dataset.action = entry.key;
            li.dataset.tooltip = localize(`${K}.Hint.${entry.key}`);
            li.dataset.tooltipDirection = "RIGHT";
            li.innerHTML = `<i class="${entry.icon}"></i><span>${localize(`${K}.Action.${entry.key}`)}</span>`;
            li.addEventListener("click", async (clickEvent) => {
                clickEvent.preventDefault();
                clickEvent.stopPropagation();
                closeQuickActionsMenu();
                game.tooltip?.deactivate?.();
                try {
                    await entry.run(clickEvent);
                } catch (error) {
                    console.error(`PE | Quick action "${entry.key}" failed:`, error);
                    ui.notifications.error(localize(`${K}.Notify.Failed`, { action: localize(`${K}.Action.${entry.key}`) }));
                }
            });
        }
        menu.appendChild(li);
    }

    document.body.appendChild(menu);
    const rect = anchor.getBoundingClientRect();
    const left = Math.min(rect.left, window.innerWidth - menu.offsetWidth - 4);
    menu.style.left = `${Math.max(4, left)}px`;
    menu.style.top = `${rect.bottom + 2}px`;

    const onPointerDown = (e) => {
        if (menu.contains(e.target) || anchor.contains(e.target)) return;
        closeQuickActionsMenu();
    };
    const onKey = (e) => { if (e.key === "Escape") closeQuickActionsMenu(); };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", closeQuickActionsMenu);

    openMenu = {
        anchor,
        element: menu,
        cleanup: () => {
            document.removeEventListener("pointerdown", onPointerDown, true);
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", closeQuickActionsMenu);
        }
    };
}

/**
 * The "Actions rapides" header button, for `_getHeaderButtons`.
 * @param {Actor} actor
 * @param {object} handlers see quickActionEntries
 */
function quickActionsHeaderButton(actor, handlers) {
    return {
        label: localize(`${K}.Label`),
        class: "pe-quick-actions",
        icon: "fas fa-bolt",
        onclick: (event) => openQuickActionsMenu(event, quickActionEntries(actor, handlers))
    };
}

export {
    FATIGUE_MODIFIER_PATHS,
    applyFatiguePenalty,
    fatiguePenalty,
    quickActionsHeaderButton,
    closeQuickActionsMenu,
    endOfScene,
    endOfDay,
    healFully,
    fullRest,
    partialFatigue,
    completeFatigue,
    shareRations
};
