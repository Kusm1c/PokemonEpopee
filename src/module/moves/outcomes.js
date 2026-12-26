/**
 * Epopee: what a move does besides its damage - statuses, MdS, HP, cures, weather, hazards - as
 * written by its MoveEffect rules (rules/rule-element/move-effect.js).
 *
 * `runMoveEffects` is called at these moments:
 *  - "hit": the damage is applied to the targets (message/damage.js), or a status move is used on
 *    them (PTUMove#use);
 *  - "use": the move was used, whoever it hit (PTUMove#resolveUse, or #use for a move with no roll);
 *  - "miss": the accuracy roll hit no one (PTUMove#resolveUse);
 *  - "struck": the other side of "hit" - the rules of whoever was hit (Statik, Peau Dure). There the
 *    "user" is the bearer of the rule, and the "target" the one who attacked;
 *  - "activate": the Talent is used from its chat card (PTUItem#use), on the user's targets;
 *  - "turn-start", "turn-end", "enter": the bearer's turn, its entry in the fight
 *    (scripts/hooks/talents.js).
 *
 * A rule carried by a Talent (or a Trait...) whose frequency is limited asks its owner first, and
 * spends a use: `gate`.
 *
 * Everything done is listed on one chat card, with an "Annuler" button: the person at the table
 * always has the last word.
 */
import { localize } from "../i18n.js";
import { WALL_DEFINITIONS } from "../environment/definitions.js";
import { ALL_STATUS_DEFINITIONS } from "../statuses/definitions.js";
import { createItemsOn, deleteItemsOn, updateActorOn } from "../system/gm-relay.js";
import "./placement.js";
import { COMBAT_STATS, STAGE_STATS, askInFormula, evaluateFormula, formulaData, sideValues, stageOf, stagePath } from "./formula.js";
import { TYPES } from "./variants.js";

const EFFECTS_PACK = "Compendium.pe.effects.Item.";

/** The statuses the editor offers, by slug: the entry of the Effects compendium. */
const STATUSES = Object.freeze({
    burned: "NA1Vn8A2h6JIIUhj", paralysis: "bzZaLfYxVyKbJOCo", poisoned: "299X6pActAV8ITz7", "badly-poisoned": "39Ty93ddaWcIhagZ",
    frozen: "7F4dkJoDuD7wNcEK", frostbite: "vd7Sh6RojKr9NM9W", sleep: "RekZDOcIsADhrfH3", "bad-sleep": "eV20dozhkjLHhciF",
    confused: "pLKjxFPUOZQHAcXH", flinch: "xE6uIFWZoYXAZQxA", fear: "zGr1FlK64uYBUK5q", infatuation: "ABTHN2VM50QVabZq",
    cursed: "Su7r4LU2xSVK9WY6", rage: "XWqLLq9Vb9h0eZwh", suppressed: "uxkB2vhF5HGjQAZY", disabled: "GUKAMwsFi0EJ56WD",
    blindness: "g2QutQJutABxFIw6", "total-blindness": "bgmIrNI1jJHTVwVN", slowed: "I2nVAxBFKDMe8EQt", stuck: "OzGm9ZwyLd8yEhCK",
    trapped: "uqo5H1DwUuAiaYRA", tripped: "4lqKV4CxikZxxNWJ", vulnerable: "wqzPWKMbwvOWLVoI", vortex: "BuK1xNKNhBn1DZDu",
    seeded: "h3mI5ak5eazEafbP", substitute: "iWk6Uh0bSHcgfNVQ", "aqua-ring": "JlLB3E8uAkZfihg0", roots: "kiW2Hx2diF5h8MzJ",
    block: "Z3tza7p3inc4O3Cq", immobilized: "AuKz7cwYyMoZm7hE", "spirit-lock": "WZYN0RRtDymUSHGR", "free-fall": "iLNNLh93o94Uswb5",
    harassment: "r0z1xoNA9CyRVfZY", cheered: "pZO043r8mNBFfbCD", "mist-coat": "h6r9oR5pTZrVkLzB", "power-coat": "zHK3QzqET40nqQHN"
});

/** What "every status" cures: the lasting and the volatile ones, not the coats nor the grapples. */
const CURABLE = ["burned", "paralysis", "poisoned", "badly-poisoned", "frozen", "frostbite", "sleep", "bad-sleep", "confused", "flinch", "fear", "infatuation", "cursed", "rage", "suppressed", "disabled", "blindness", "total-blindness"];
const PERSISTENT = ["burned", "paralysis", "poisoned", "badly-poisoned", "frozen", "frostbite", "sleep"];

/** Units of an HP amount. "damage": of what the hit just dealt. */
const HP_UNITS = ["max", "current", "damage", "tick", "fragment", "flat"];

/** When a rule acts, in the order the editor offers them. */
const MOMENTS = ["hit", "use", "miss", "struck", "activate", "turn-start", "turn-end", "enter"];

const WITHOUT_MOVE = ["turn-start", "turn-end", "enter"];

/** To whom. The last three are the tokens of the scene within `radius` metres of the bearer, itself left out. */
const RECIPIENTS = ["target", "user", "allies", "foes", "around"];

/** Stats that are only known at the time: the bearer's best one, those the attack goes through. */
const VIRTUAL_STATS = ["highest", "moveAttack", "moveDefense"];

/** Fixed bonuses an Effect can carry beside MdS (points of d100 for Precision, Esquive, crits, effect range). */
const BONUSES = Object.freeze({
    ...Object.fromEntries(COMBAT_STATS.map((stat) => [stat, [`system.stats.${stat}.mod.mod`]])),
    precision: ["system.secondaryStats.precision.mod.mod"],
    esquive: ["system.secondaryStats.esquive.mod.mod"],
    reduction: ["system.modifiers.damageReduction.physical.mod", "system.modifiers.damageReduction.special.mod"],
    damage: null,
    crit: ["system.modifiers.critRange.mod"],
    effectRange: ["system.modifiers.effectRange.mod"],
    initiative: ["system.modifiers.initiative.mod"],
    skills: ["system.modifiers.skillBonus.mod"],
    movement: ["system.modifiers.capabilities.all"]
});

/* -------------------------------------------- */
/*  Pure part                                    */
/* -------------------------------------------- */

/**
 * An amount in HP. Percentages and formulas are rounded down, never to 0 when they were not 0.
 * @param {number} value @param {string} unit @param {{hp: number, hpMax: number}} side @param {number} damage
 */
function hpAmount(value, unit, side, damage = 0) {
    const raw = {
        max: () => side.hpMax * value / 100,
        current: () => side.hp * value / 100,
        damage: () => damage * value / 100,
        tick: () => Math.floor(side.hpMax / 10) * value,
        fragment: () => Math.ceil(side.hpMax / 20) * value
    }[unit]?.() ?? value;
    const amount = Math.floor(Math.abs(raw));
    return raw === 0 ? 0 : Math.sign(raw) * Math.max(1, amount);
}

/** HP and temporary HP after a gain or a loss: temporary HP go first, a heal stops at the maximum. */
function applyHp({ hp, hpMax, temp }, amount) {
    if (amount >= 0) return { hp: Math.max(hp, Math.min(hpMax, hp + amount)), temp };
    const absorbed = Math.min(temp, -amount);
    return { hp: hp + amount + absorbed, temp: temp - absorbed };
}

/** Only the MdS that are numbers other than 0. */
function cleanStages(stages) {
    return Object.fromEntries(STAGE_STATS.map((stat) => [stat, Math.trunc(Number(stages?.[stat]) || 0)]).filter(([, n]) => n !== 0));
}

/**
 * "Its best stat", "the attack stat of the triggering move": real stats, for this actor and this move.
 * @param {Record<string, number>} stages @param {{actor?: object|null, category?: string|null}} context
 */
function resolveStages(stages, { actor = null, category = null } = {}) {
    const special = category === "Special";
    const value = (stat) => Number(actor?.system?.stats?.[stat]?.preStage ?? actor?.system?.stats?.[stat]?.total) || 0;
    const real = {
        highest: () => COMBAT_STATS.reduce((best, stat) => value(stat) > value(best) ? stat : best),
        moveAttack: () => special ? "spatk" : "atk",
        moveDefense: () => special ? "spdef" : "def"
    };
    const result = {};
    for (const [key, n] of Object.entries(stages ?? {})) {
        const amount = Math.trunc(Number(n) || 0);
        if (!amount) continue;
        const stat = real[key]?.() ?? key;
        result[stat] = (result[stat] ?? 0) + amount;
    }
    return cleanStages(result);
}

/**
 * What becomes of a change of MdS on an actor, by the roll options its Talents give (RollOption rules):
 *   immunity:stages, immunity:stages:<stat>   cannot be lowered by someone else (Corps Sain, Hyper Cutter)
 *   stages:no-raise                           cannot be raised, even by itself (Tension)
 *   stages:double                             twice as much, up or down (Simple)
 *   stages:invert                             up becomes down, down becomes up (Contestation)
 *   stages:answer:<stat>:<n>                  +n when someone else lowers one (Acharné, Battant)
 * @param {Record<string, number>} stages
 * @param {Record<string, boolean>} options the actor's roll options
 * @param {{own?: boolean}} [context] own: the actor does it to itself
 * @returns {{stages: Record<string, number>, blocked: string[], answer: Record<string, number>}}
 */
function guardStages(stages, options = {}, { own = false } = {}) {
    const factor = (options["stages:invert"] ? -1 : 1) * (options["stages:double"] ? 2 : 1);
    const result = cleanStages(Object.fromEntries(Object.entries(stages).map(([stat, n]) => [stat, n * factor])));
    const blocked = [];
    const answer = {};
    if (options["stages:no-raise"]) {
        for (const stat of Object.keys(result).filter((s) => result[s] > 0)) {
            blocked.push(stat);
            delete result[stat];
        }
    }
    if (own) return { stages: result, blocked, answer };
    for (const [stat, n] of Object.entries(result)) {
        if (n >= 0 || !(options["immunity:stages"] || options[`immunity:stages:${stat}`])) continue;
        blocked.push(stat);
        delete result[stat];
    }
    if (Object.values(result).some((n) => n < 0)) {
        for (const option of Object.keys(options)) {
            const match = options[option] && option.match(/^stages:answer:(\w+):(-?\d+)$/);
            if (match) answer[match[1]] = (answer[match[1]] ?? 0) + Number(match[2]);
        }
    }
    return { stages: result, blocked, answer: cleanStages(answer) };
}

/**
 * MdS taken from one another: what each side has to gain or lose for the user to end up with the
 * target's ("copy": Boost), or both with the other's ("swap": Permugarde), or the target with the
 * opposite of its own ("invert": Renversement).
 * @param {"copy"|"swap"|"invert"} mode @param {string[]} stats @param {object} user @param {object} target
 * @returns {{user: Record<string, number>, target: Record<string, number>}}
 */
function tradeStages(mode, stats, user, target) {
    const result = { user: {}, target: {} };
    for (const stat of stats?.length ? stats : STAGE_STATS) {
        const [mine, theirs] = [stageOf(user, stat), stageOf(target, stat)];
        if (mode === "invert") result.target[stat] = -2 * theirs;
        else result.user[stat] = theirs - mine;
        if (mode === "swap") result.target[stat] = mine - theirs;
    }
    return { user: cleanStages(result.user), target: cleanStages(result.target) };
}

/** The rules of an Effect that carries fixed bonuses. */
function bonusRules(bonuses, label = "") {
    return Object.entries(bonuses ?? {}).flatMap(([key, n]) => {
        const value = Number(n) || 0;
        if (!value || !(key in BONUSES)) return [];
        if (key === "damage") return [{ key: "FlatModifier", selectors: ["damage-roll"], value, label, predicate: [], hideIfDisabled: false }];
        return BONUSES[key].map((path) => ({ key: "ActiveEffectLike", mode: "add", phase: "applyAEs", path, value, predicate: [] }));
    });
}

/**
 * The Effect that carries a change of MdS: one item on the target, that anyone can delete.
 * @param {Record<string, number>} stages @param {{name: string, slug: string, img?: string, rounds?: number|null, text?: string}} options
 */
function stageEffect(stages, { name, slug, img, rounds = null, text = "" }) {
    return {
        name,
        type: "effect",
        img: img || "/systems/pe/static/css/images/icons/effect_icon.png",
        system: {
            slug,
            stackSlugs: true,
            effect: text,
            rules: Object.entries(stages).map(([stat, value]) => ({ key: "ActiveEffectLike", mode: "add", phase: "applyAEs", path: `${stagePath(stat)}.mod`, value, predicate: [] })),
            duration: rounds > 0 ? { value: rounds, unit: "rounds", expiry: "turn-end" } : { value: -1, unit: "encounter", expiry: null }
        },
        flags: { pe: { moveEffect: true } }
    };
}

/** Is an Effect nothing but MdS? Then clearing the MdS (Buée Noire) takes it off. */
function stageSum(item) {
    const rules = item?.system?.rules ?? [];
    if (item?.type !== "effect" || !rules.length || !rules.every((r) => r.key === "ActiveEffectLike" && /\.stage\.mod$/.test(String(r.path)))) return null;
    return rules.reduce((total, r) => total + (Number(r.value) || 0), 0);
}

/** The Effect that changes the types of its bearer. The whole list is written: nothing else is read. */
function typeEffect(types, { name, slug, img, rounds = null }) {
    const effect = stageEffect({}, { name, slug, img, rounds, text: types.join(", ") });
    effect.system.rules = [{ key: "TypeOverwrite", overwrite: true, value: types.join(","), predicate: [] }];
    return effect;
}

/** The types someone has after a change. A pure Fire type that loses Fire is Normal. */
function changedTypes(current, mode, type) {
    if (mode === "set") return [type];
    if (mode === "lose") {
        const left = current.filter((t) => t !== type);
        return left.length ? left : ["Normal"];
    }
    return current.includes(type) ? current : [...current, type];
}

/** Rules of a same choice group become one entry, in the order they are written. */
function groupChoices(rules) {
    const groups = new Map();
    for (const rule of rules) {
        const key = String(rule.choice ?? "").trim();
        if (!key) groups.set(rule, { rules: [rule], choice: false });
        else if (groups.has(key)) groups.get(key).rules.push(rule);
        else groups.set(key, { rules: [rule], choice: true, name: key });
    }
    return [...groups.values()];
}

/* -------------------------------------------- */
/*  Foundry side                                 */
/* -------------------------------------------- */

/** The MoveEffect rules that apply to a move: its own, and those of the user's other items. */
function effectRules(actor, move, on) {
    const MoveEffect = CONFIG.PTU.rule.elements.builtin.MoveEffect;
    // Someone else's move ("struck"), or none (a turn): only what the bearer carries.
    const theirs = !move || on === "struck";
    const own = theirs || actor.items?.has?.(move.id) ? [] : CONFIG.PTU.rule.elements.fromOwnedItem(move, { suppressWarnings: true });
    const isMove = (item) => !theirs && (item === move || (move.id && item.id === move.id));
    return [...(actor.rules ?? []), ...own].filter((rule) => rule instanceof MoveEffect && !rule.ignored && rule.on === on
        // The Talent that is used speaks alone ; a move speaks with the Talents and Effects of its user.
        && (on === "activate" ? isMove(rule.item) : rule.item.type !== "move" || isMove(rule.item)));
}

/**
 * What the predicates see: the move, its user, and its target if there is one. For "struck", the
 * sides are turned over: `self` is the one who was hit, `target` the attacker ; how effective the
 * move is, is always said of the one it hit. `near`: someone around, for the rules that affect
 * them ("nearby:condition:sleep", "nearby:types:grass").
 */
function testOptions({ actor, move, target, options, situation, struck = false, tags = [], near = null }) {
    const sides = struck ? /^(?:self|target|origin|move:(?:super-effective|not-very-effective)$)/ : /^target:/;
    const hit = struck ? actor : target;
    return new Set([
        ...(options ?? []).filter((o) => !sides.test(o)),
        ...actor.getRollOptions(["all", "attack"]),
        ...(move?.getRollOptions?.(["all", "item", "attack"]) ?? []),
        ...(target?.getSelfRollOptions?.("target") ?? []),
        ...(hit ? move?.getRollOptionsWithTarget?.(hit) ?? [] : []),
        ...(move?.variantOptions ?? []),
        ...(near?.getSelfRollOptions?.("nearby") ?? []),
        ...(near ? Object.keys(near.rollOptions?.all ?? {}).filter((o) => near.rollOptions.all[o] && /^(?:condition|effect|ability):/.test(o)).map((o) => `nearby:${o}`) : []),
        ...tags,
        ...situation(actor, target)
    ]);
}

/** Whoever stands within `radius` metres of an actor on the scene, on the side asked for. */
function nearby(actor, who, radius) {
    const own = actor.getActiveTokens?.() ?? [];
    const reach = Number(radius) || 1;
    const found = new Map();
    for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
        const other = token.actor;
        if (!other || other.uuid === actor.uuid || !other.system?.health || found.has(other.uuid)) continue;
        if (who === "allies" && !actor.isAllyOf(other)) continue;
        if (who === "foes" && !actor.isEnemyOf(other)) continue;
        if (own.some((t) => t.distanceTo(token) <= reach)) found.set(other.uuid, other);
    }
    return [...found.values()];
}

/** The item a rule speaks for: the move that is used (its variant), or the Talent that carries it. */
const sourceOf = (rule, move) => !rule.item || rule.item.type === "move" ? move : rule.item;

/**
 * May this Talent act now? One with a limited frequency asks the player it belongs to, then spends
 * a use ; one that is spent stays quiet. A move already paid on its roll, a used Talent on its use.
 * @param {object} item @param {{actor: object, on: string}} context
 */
async function gate(item, { actor, on }) {
    if (!item || item.type === "move" || on === "activate") return true;
    const { itemUsage, spendUse } = await import("../usage/engine.js");
    const usage = itemUsage(item);
    if (usage.unlimited) return true;
    if (usage.exhausted) return false;
    const { confirmAs, promptUserFor } = await import("../system/prompts.js");
    const agreed = await confirmAs(promptUserFor(actor), {
        title: "PTU.Epopee.MoveRules.GateTitle", text: "PTU.Epopee.MoveRules.GateText",
        data: { name: actor.name, item: item.name, left: usage.label }
    });
    if (!agreed) return false;
    if (item.isOwner) await spendUse(item);
    else {
        const { updateItemsOn } = await import("../system/gm-relay.js");
        await updateItemsOn(actor, [{ _id: item.id, "system.uses.spent": usage.used + 1 }]);
    }
    return true;
}

async function ask(title, text, rules) {
    const buttons = rules.map((rule, i) => ({ action: `pick-${i}`, label: rule.title, callback: () => rule }));
    buttons.push({ action: "none", label: localize("PTU.Epopee.MoveRules.Nothing"), callback: () => null });
    return await foundry.applications.api.DialogV2.wait({
        window: { title, icon: "fas fa-list-check" }, content: `<p>${Handlebars.escapeExpression(text)}</p>`, buttons, rejectClose: false
    }).catch(() => null) ?? null;
}

const threshold = (rule) => Number(rule.range) || 0;

/** An untouchable type: a poisoned Steel type, or a move whose own type does nothing to the target. */
function isImmune(rule, actor, move, sameActor) {
    if (!rule.status || rule.ignoreImmunity) return false;
    const types = ALL_STATUS_DEFINITIONS[rule.status]?.typeImmunities ?? [];
    return (actor.types ?? []).some((type) => types.includes(type)) && !sameActor;
}

/**
 * Do everything the rules say for one moment of a move.
 * @param {object} params
 * @param {object} params.actor the user
 * @param {object} params.move the move, or its variant
 * @param {string} params.on one of MOMENTS
 * @param {{actor: object, damage?: number, tags?: string[]}[]} [params.targets] the targets hit ; tags: "hit:critical"...
 * @param {number|null} [params.roll] the accuracy d100 ; null when there was none ("on 70+" then happens)
 * @param {string[]} [params.options] the options of the roll
 * @param {boolean} [params.skipUser] the user's part was already done for this card
 * @param {Map<string, Set<string>>} [params.inflicted] the statuses this use gave, by actor uuid: read as
 *        "hit:inflicted:<slug>" by the Talents (Soufre), and by those who were hit (Synchro)
 * @param {object} [params.helpers] what the tests put in place of the Foundry side
 * @returns {Promise<number>} how many things were done
 */
async function runMoveEffects({ actor, move, on, targets = [], roll = null, options = [], skipUser = false, inflicted = new Map(), helpers = null }) {
    if (!actor || (!move && !WITHOUT_MOVE.includes(on)) || !game.settings.get("pe", "automation.moveEffects")) return 0;
    const rules = effectRules(actor, move, on);
    if (!rules.length) return 0;

    const struck = on === "struck";
    const { effectRangeBonus, situationOptions: situation } = helpers ?? { ...await import("../rules/rule-element/apply-effect.js"), ...await import("./situation.js") };
    const reached = (rule, test) => !threshold(rule) || roll === null || Number(roll) + effectRangeBonus(actor, move, test) >= threshold(rule);
    const totalDamage = targets.reduce((total, t) => total + Math.max(0, Number(t.damage) || 0), 0);
    const done = { lines: [], undo: [], inflicted };

    const passes = (rule, { actor: target = null, tags = [] } = {}, near = null) => {
        const given = struck ? [] : [...inflicted.get(target?.uuid) ?? []].map((slug) => `hit:inflicted:${slug}`);
        const test = testOptions({ actor, move, target, options, situation, struck, tags: [...tags, ...given], near });
        return rule.test(test) && reached(rule, test);
    };
    // What a KO decides (Impudence) follows each target, like a drain.
    const followsTargets = (rule) => rule.hpUnit === "damage" || JSON.stringify(rule.predicate ?? []).includes("target:ko");
    const recipients = (rule) => {
        if (rule.affects !== "target") {
            if (skipUser && !followsTargets(rule)) return [];
            // On the user, or around it, one target is enough to answer for "if the target is...".
            const anyone = targets.length ? targets : [{}];
            if (rule.affects === "user") {
                const entry = anyone.find((t) => passes(rule, t));
                return entry ? [{ actor, target: entry.actor ?? null, damage: totalDamage }] : [];
            }
            return (helpers?.nearby ?? nearby)(actor, rule.affects, rule.radius)
                .filter((other) => anyone.some((t) => passes(rule, t, other)))
                .map((other) => ({ actor: other, target: other, damage: totalDamage }));
        }
        // Écran Poudre: spared by what depends on the accuracy roll of a damaging move.
        const spared = (other) => on === "hit" && threshold(rule) > 0 && move?.system?.category !== "Status" && other.uuid !== actor.uuid && !!other.rollOptions?.all?.["self:immunity:secondary"];
        return targets.filter((t) => t.actor && !spared(t.actor) && passes(rule, t)).map(({ actor: target, damage = 0 }) => ({ actor: target, target, damage }));
    };

    // Asked once for all the rules of a Talent.
    const allowed = new Map();
    const mayAct = async (item) => {
        if (!allowed.has(item)) allowed.set(item, await (helpers?.gate ?? gate)(item, { actor, on }));
        return allowed.get(item);
    };

    // The move first, then the Talents. Within each, who is concerned is settled before anything is
    // done: "if it is enraged, +1 Attack" is not true of the rage the rule above has just given.
    const isMoveRule = (rule) => rule.item?.type === "move";
    const stages = [rules.filter(isMoveRule), rules.filter((rule) => !isMoveRule(rule))];
    for (const step of stages) for (const group of groupChoices(step).map((g) => ({ ...g, ready: g.rules.map((rule) => ({ rule, to: recipients(rule) })).filter(({ to }) => to.length) }))) {
        const { ready } = group;
        if (!ready.length || !await mayAct(ready[0].rule.item)) continue;
        const title = sourceOf(ready[0].rule, move)?.name ?? "";

        let chosen = ready;
        // "Roll a d6: on 1...": the die picks, among every rule of the group.
        if (group.rules.some((rule) => rule.random)) {
            const rule = group.rules[Math.floor(CONFIG.Dice.randomUniform() * group.rules.length)];
            chosen = ready.filter((r) => r.rule === rule);
            if (chosen.length) done.lines.push(localize("PTU.Epopee.MoveRules.Chat.Drawn", { result: chosen[0].rule.summary }));
        }
        else if (group.choice || ready[0].rule.optional) {
            const pick = await ask(title, group.choice ? group.name : localize("PTU.Epopee.MoveRules.OptionalPrompt"), ready.map((r) => ({ ...r, title: r.rule.summary })));
            if (!pick) continue;
            chosen = [pick];
        }
        for (const { rule, to } of chosen) {
            // "@ask": asked once, for every recipient.
            const question = { title, question: rule.label === rule.item.name ? "" : rule.label };
            rule.amounts = { hp: await askInFormula(rule.hp, question), tempHp: await askInFormula(rule.tempHp, question) };
            for (const recipient of to) {
                if (await luckFails({ rule, recipient, user: actor, done })) continue;
                await applyRule({ rule, recipient, user: actor, move, on, done });
            }
        }
    }
    if (done.lines.length) {
        const names = [...new Set(rules.filter((rule) => rule.item?.type !== "move" && allowed.get(rule.item)).map((rule) => rule.item.name))];
        const own = rules.some((rule) => rule.item?.type === "move" && allowed.get(rule.item));
        await report({ actor, name: [...(own || !names.length ? [move?.name ?? ""] : []), ...names].filter(Boolean).join(", "), done });
    }
    return done.lines.length;
}

/** "Roll 1d100, on X or lower": the roll is said on the card. */
async function luckFails({ rule, recipient, user, done }) {
    if (rule.chance === null || rule.chance === undefined || rule.chance === "") return false;
    const { total } = await evaluateFormula(rule.chance, formulaData({ user, target: recipient.target, damage: recipient.damage }));
    const roll = await new Roll("1d100").evaluate();
    done.lines.push(localize("PTU.Epopee.MoveRules.Chat.Luck", { name: Handlebars.escapeExpression(recipient.actor.name), roll: roll.total, chance: Math.floor(total) }));
    return roll.total > total;
}

async function applyRule({ rule, recipient, user, move, on, done }) {
    const { actor, target, damage } = recipient;
    const source = sourceOf(rule, move) ?? {};
    const own = actor.uuid === user.uuid;
    const name = Handlebars.escapeExpression(actor.name);
    const say = (key, data = {}) => done.lines.push(localize(`PTU.Epopee.MoveRules.Chat.${key}`, { name, ...data }));

    // The environment is nobody's: it goes to the GM's list of weathers, fields and zones.
    if (rule.uuid) {
        const effect = await fromUuid(rule.resolveInjectedProperties(rule.uuid)).catch(() => null);
        if (effect?.flags?.pe?.environment) {
            const { requestAdd } = await import("../environment/global-effects.js");
            if (await requestAdd(effect.uuid, { sourceActorUuid: user.uuid, sourceName: source.name })) done.lines.push(localize("PTU.Epopee.MoveRules.Chat.Environment", { effect: effect.name }));
        }
        else if (effect) await give(actor, [effect.toObject()], done);
    }

    if (rule.status) {
        if (isImmune(rule, actor, move, own)) say("Immune", { status: statusName(rule.status) });
        else {
            const status = await fromUuid(`${EFFECTS_PACK}${STATUSES[rule.status] ?? rule.status}`).catch(() => null);
            if (status) await give(actor, [status.toObject()], done);
        }
    }

    const wanted = resolveStages(rule.stages, { actor, category: move?.system?.category });
    const ignoresTalents = !own && !!user.rollOptions?.all?.["self:ignores:defensive"];
    const { stages, blocked, answer } = guardStages(wanted, ignoresTalents ? {} : actor.rollOptions?.all ?? {}, { own });
    if (blocked.length) say("StagesBlocked", { stats: blocked.map(statName).join(", ") });
    const extra = bonusRules(rule.bonuses, source.name);
    if (Object.keys(stages).length || extra.length) {
        const text = [stagesText(stages), bonusesText(rule.bonuses)].filter(Boolean).join(", ");
        const effect = stageEffect(stages, {
            name: localize("PTU.Epopee.MoveRules.StageEffect", { move: source.name }),
            slug: `effet-${source.slug}-${Object.entries(stages).map(([s, n]) => `${s}${n}`).join("-") || "bonus"}`,
            img: source.img, rounds: Number(rule.rounds) || null, text
        });
        effect.system.rules.push(...extra);
        await give(actor, [effect], done, text);
    }
    if (Object.keys(answer).length) {
        await give(actor, [stageEffect(answer, {
            name: localize("PTU.Epopee.MoveRules.AnswerEffect"), slug: "effet-reponse-mds", text: stagesText(answer)
        })], done, stagesText(answer));
    }

    if (rule.trade && !own) {
        const traded = tradeStages(rule.trade, rule.tradeStats, user, actor);
        for (const [side, who] of [["user", user], ["target", actor]]) {
            const text = stagesText(traded[side]);
            if (!text) continue;
            await give(who, [stageEffect(traded[side], { name: localize("PTU.Epopee.MoveRules.StageEffect", { move: source.name }), slug: `effet-${source.slug}-echange`, img: source.img, text })], done, text);
        }
    }

    if (rule.typeChange && rule.type) {
        // "move": the Type of the move that is used (Protéen).
        const type = rule.type === "choose" ? await askType(source) : rule.type === "move" ? move?.system?.type : rule.type;
        if (type) {
            const types = changedTypes([...(actor.types ?? [])], rule.typeChange, type);
            await give(actor, [typeEffect(types, {
                name: localize("PTU.Epopee.MoveRules.StageEffect", { move: source.name }), slug: `effet-${source.slug}-type`, img: source.img, rounds: Number(rule.rounds) || null
            })], done, types.map(typeName).join(", "));
        }
    }

    if (rule.clearStages) {
        const items = actor.items.filter((i) => {
            const sum = stageSum(i);
            return sum !== null && (rule.clearStages === "all" || (rule.clearStages === "raised" ? sum > 0 : sum < 0));
        });
        const sheet = {};
        for (const stat of STAGE_STATS) {
            const value = Number(foundry.utils.getProperty(actor, `${stagePath(stat)}.value`)) || 0;
            if (value && (rule.clearStages === "all" || (rule.clearStages === "raised") === (value > 0))) sheet[`${stagePath(stat)}.value`] = 0;
        }
        const removed = await take(actor, items, done);
        if (Object.keys(sheet).length) await update(actor, sheet, done);
        if (removed || Object.keys(sheet).length) say("StagesCleared");
    }

    if (rule.cure?.length) {
        const slugs = new Set(rule.cure.flatMap((s) => s === "all" ? CURABLE : s === "persistent" ? PERSISTENT : [s]));
        const items = actor.items.filter((i) => i.type === "condition" && slugs.has(i.system?.slug));
        if (await take(actor, items, done)) say("Cured", { statuses: items.map((i) => i.name).join(", ") });
    }

    let amount = await hpOf(rule.amounts.hp, rule.hpUnit, { actor, user, target, damage });
    // Garde Magik: HP lost to something else than an attack ; Tête de Roc: the recoil of its own.
    const recoil = amount < 0 && own && source.type === "move" && /@damage/.test(String(rule.hp));
    if ((amount < 0 && source.type !== "move" && actor.rollOptions?.all?.["immunity:hp-loss"]) || (recoil && actor.rollOptions?.all?.["immunity:recoil"])) {
        say("HpGuarded");
        amount = 0;
    }
    // Anti-Soin: no HP gained, from anything.
    if (amount > 0 && actor.rollOptions?.all?.["immunity:heal"]) {
        say("HealBlocked");
        amount = 0;
    }
    if (amount) {
        const health = actor.system.health;
        const before = { hp: Number(health.value) || 0, hpMax: Number(health.max) || 1, temp: Number(actor.system.tempHp?.value) || 0 };
        // A move that takes HP outright still does nothing to a type it cannot touch.
        const immune = amount < 0 && source.type === "move" && rule.affects === "target" && move.system.category !== "Status" && actor.iwr?.all?.[String(move.system.type).toLowerCase()] === 0;
        const after = applyHp(before, amount);
        if (immune) say("HpImmune");
        else if (after.hp !== before.hp || after.temp !== before.temp) {
            await update(actor, { "system.health.value": after.hp, ...(after.temp !== before.temp ? { "system.tempHp.value": after.temp } : {}) }, done);
            say(amount > 0 ? "Healed" : "Lost", { n: amount > 0 ? after.hp - before.hp : -amount });
        }
        else if (amount > 0) say("FullHp");
    }

    const temp = await hpOf(rule.amounts.tempHp, rule.tempHpUnit, { actor, user, target, damage });
    if (temp > (Number(actor.system.tempHp?.value) || 0) && !actor.rollOptions?.all?.["immunity:heal"]) {
        await update(actor, { "system.tempHp.value": temp, "system.tempHp.max": temp }, done);
        say("TempHp", { n: temp });
    }

    if (rule.endEnvironment) {
        const { requestClear } = await import("../environment/global-effects.js");
        const kinds = rule.endEnvironment === "all" ? ["weather", "field", "zone"] : [rule.endEnvironment];
        if (await requestClear(kinds, { sourceName: source.name })) done.lines.push(localize(`PTU.Epopee.MoveRules.EndEnvironment.${rule.endEnvironment}`));
    }

    if (rule.hazard) {
        const { pickAndPlace } = await import("./placement.js");
        const placed = await pickAndPlace({ slug: rule.hazard, count: Math.max(1, Number(rule.hazardCount) || 1), title: source.name });
        if (placed) done.lines.push(localize("PTU.Epopee.MoveRules.Chat.Hazard", { n: placed, hazard: hazardName(rule.hazard) }));
    }

    if (rule.note) done.lines.push(Handlebars.escapeExpression(rule.note));
}

async function askType(move) {
    return await foundry.applications.api.DialogV2.wait({
        window: { title: move.name, icon: "fas fa-code-branch" }, classes: ["pe-move-variant"], position: { width: 520 },
        content: `<p>${localize("PTU.Epopee.MoveRules.WhichType")}</p>`,
        buttons: TYPES.map((type) => ({ action: type, label: typeName(type), callback: () => type })), rejectClose: false
    }).catch(() => null) ?? null;
}

async function hpOf(formula, unit, { actor, user, target, damage }) {
    if (formula === null || formula === undefined || formula === "") return 0;
    const { total } = await evaluateFormula(formula, formulaData({ user, target, damage }));
    return hpAmount(total, HP_UNITS.includes(unit) ? unit : "max", sideValues(actor), damage);
}

async function give(actor, data, done, detail = "") {
    const created = await createItemsOn(actor, data);
    for (const item of created) {
        const slug = item.type === "condition" ? item.system?.slug ?? item.slug : null;
        if (slug) done.inflicted.set(actor.uuid, new Set([...done.inflicted.get(actor.uuid) ?? [], slug]));
        done.undo.push({ kind: "item", actor: actor.uuid, id: item.id });
        done.lines.push(localize("PTU.Epopee.MoveRules.Chat.Gains", { name: Handlebars.escapeExpression(actor.name), effect: item.link ?? Handlebars.escapeExpression(item.name) }) + (detail ? ` (${detail})` : ""));
    }
}

async function take(actor, items, done) {
    if (!items.length) return 0;
    const sources = items.map((i) => i.toObject());
    if (!await deleteItemsOn(actor, items.map((i) => i.id))) return 0;
    done.undo.push({ kind: "removed", actor: actor.uuid, items: sources });
    return sources.length;
}

async function update(actor, data, done) {
    const before = Object.fromEntries(Object.keys(data).map((path) => [path.replaceAll(".", "/"), foundry.utils.getProperty(actor, path) ?? null]));
    if (await updateActorOn(actor, data)) done.undo.push({ kind: "update", actor: actor.uuid, before });
}

const statusName = (slug) => fromUuidSync(`${EFFECTS_PACK}${STATUSES[slug] ?? slug}`, { strict: false })?.name ?? slug;
const typeName = (type) => type === "choose" || type === "move" ? localize(`PTU.Epopee.MoveRules.${type === "move" ? "TypeOfMove" : "TypeChoose"}`) : localize(`PTU.Type.${String(type).toLowerCase()}`);
const hazardName = (slug) => localize(`PTU.Epopee.Environment.${slug in WALL_DEFINITIONS ? "Wall" : "Hazard"}.${slug}`);
const statName = (stat) => localize(`PTU.Epopee.MoveRules.Stat.${stat}`);
const signed = (n) => `${n > 0 ? "+" : ""}${n}`;
const stagesText = (stages) => [...VIRTUAL_STATS, ...STAGE_STATS].map((stat) => [stat, Math.trunc(Number(stages?.[stat]) || 0)])
    .filter(([, n]) => n).map(([stat, n]) => `${signed(n)} MdS ${statName(stat)}`).join(", ");
const bonusesText = (bonuses) => Object.entries(bonuses ?? {}).filter(([key, n]) => key in BONUSES && Number(n))
    .map(([key, n]) => `${signed(Number(n))} ${localize(`PTU.Epopee.MoveRules.Bonus.${key}`)}`).join(", ");

/** Seen from the one who is hit, the "user" is the bearer and the "target" the attacker. */
const WHO = { struck: { user: "bearer", target: "attacker" } };

/** One line that says what a rule does: button of a choice, title in the editor. */
function describe(rule) {
    const parts = [];
    if (rule.status) parts.push(statusName(rule.status));
    const stages = stagesText(rule.stages);
    if (stages) parts.push(stages);
    const bonuses = bonusesText(rule.bonuses);
    if (bonuses) parts.push(bonuses);
    if (rule.trade) parts.push(localize(`PTU.Epopee.MoveRules.Trade.${rule.trade}`) + (rule.tradeStats?.length ? ` (${rule.tradeStats.map(statName).join(", ")})` : ""));
    const amount = (value, unit, key) => {
        if (value === null || value === undefined || value === "") return;
        parts.push(localize(`PTU.Epopee.MoveRules.${key}`, { value: String(value), unit: localize(`PTU.Epopee.MoveRules.Unit.${unit || "max"}`) }));
    };
    amount(rule.hp, rule.hpUnit, "HpText");
    amount(rule.tempHp, rule.tempHpUnit, "TempHpText");
    if (rule.cure?.length) parts.push(localize("PTU.Epopee.MoveRules.CureText", { statuses: rule.cure.map((s) => ["all", "persistent"].includes(s) ? localize(`PTU.Epopee.MoveRules.CureGroup.${s}`) : statusName(s)).join(", ") }));
    if (rule.clearStages) parts.push(localize(`PTU.Epopee.MoveRules.ClearStages.${rule.clearStages}`));
    if (rule.typeChange && rule.type) parts.push(localize(`PTU.Epopee.MoveRules.TypeChange.${rule.typeChange}`, { type: typeName(rule.type) }));
    if (rule.uuid) parts.push(fromUuidSync(rule.uuid, { strict: false })?.name ?? "?");
    if (rule.endEnvironment) parts.push(localize(`PTU.Epopee.MoveRules.EndEnvironment.${rule.endEnvironment}`));
    if (rule.hazard) parts.push(hazardName(rule.hazard));
    if (rule.note) parts.push(rule.note);
    if (!parts.length) return localize("PTU.Epopee.MoveRules.Empty");
    const who = localize(`PTU.Epopee.MoveRules.Who.${WHO[rule.on]?.[rule.affects ?? "target"] ?? rule.affects ?? "target"}`, { n: Number(rule.radius) || 1 });
    return `${who} : ${parts.join(" ; ")}`;
}

/**
 * The other side of a hit: what the ones it struck do about it (Statik, Peau Dure, Motorisé).
 * @param {object} params
 * @param {object} params.actor the attacker @param {object} params.move
 * @param {{actor: object, damage?: number, tags?: string[]}[]} params.targets the ones hit
 * @param {number|null} [params.roll] @param {string[]} [params.options] the options of the attack
 */
async function runReactions({ actor, move, targets = [], roll = null, options = [], inflicted = new Map(), helpers = null }) {
    let count = 0;
    for (const { actor: bearer, damage = 0, tags = [] } of targets) {
        if (!bearer || bearer.uuid === actor?.uuid) continue;
        const struckTags = [...tags.map((t) => t.replace(/^hit:/, "struck:")), ...(damage > 0 ? ["struck:damaged"] : []),
            ...[...inflicted.get(bearer.uuid) ?? []].map((slug) => `struck:inflicted:${slug}`)];
        count += await runMoveEffects({ actor: bearer, move, on: "struck", targets: [{ actor, damage, tags: struckTags }], roll, options, helpers });
    }
    return count;
}

/**
 * The same protections, for the MdS an ApplyEffect rule brings: an Effect made only of MdS.
 * @param {object[]} effects item sources @param {object} actor who receives them @param {object|null} user
 * @returns {object[]}
 */
function guardStageEffects(effects, actor, user = null) {
    const options = actor?.rollOptions?.all ?? {};
    const own = !!user && user.uuid === actor?.uuid;
    if (!own && user?.rollOptions?.all?.["self:ignores:defensive"]) return effects;
    return effects.flatMap((effect) => {
        if (stageSum(effect) === null || effect.system.rules.some((r) => !Number.isFinite(Number(r.value)) || (Array.isArray(r.predicate) ? r.predicate.length : Object.keys(r.predicate ?? {}).length))) return [effect];
        const statOf = (rule) => STAGE_STATS.find((stat) => `${stagePath(stat)}.mod` === rule.path);
        const before = {};
        for (const rule of effect.system.rules) if (statOf(rule)) before[statOf(rule)] = (before[statOf(rule)] ?? 0) + Number(rule.value);
        const { stages, blocked, answer } = guardStages(before, options, { own });
        for (const [stat, n] of Object.entries(answer)) stages[stat] = (stages[stat] ?? 0) + n;
        const same = Object.keys({ ...before, ...stages }).every((stat) => before[stat] === stages[stat]);
        if (same) return [effect];
        if (blocked.length) ui.notifications?.info(localize("PTU.Epopee.MoveRules.Chat.StagesBlocked", { name: actor.name, stats: blocked.map(statName).join(", ") }));
        if (!Object.keys(cleanStages(stages)).length) return [];
        const changed = foundry.utils.deepClone(effect);
        changed.system.rules = stageEffect(stages, { name: "", slug: "" }).system.rules.filter((r) => Number(r.value));
        return [changed];
    });
}

/* -------------------------------------------- */
/*  Card                                         */
/* -------------------------------------------- */

async function report({ actor, name, done }) {
    const undo = done.undo.length
        ? `<div class="message-buttons"><button type="button" data-pe-undo-move><i class="fas fa-rotate-left"></i> ${localize("PTU.Epopee.MoveRules.Undo")}</button></div>` : "";
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="pe-move-effects"><p><b>${Handlebars.escapeExpression(name)}</b></p><ul>${done.lines.map((line) => `<li>${line}</li>`).join("")}</ul>${undo}</div>`,
        flags: { pe: { moveUndo: done.undo } }
    });
}

/** The "Annuler" button of the card: everything back as it was, last thing first. */
async function undoMoveEffects(message) {
    const steps = message.flags?.pe?.moveUndo ?? [];
    if (!steps.length || message.flags?.pe?.moveUndone) return;
    if (!message.isOwner) return ui.notifications.warn(localize("PTU.Epopee.MoveRules.UndoNotAuthor"));
    await message.update({ "flags.pe.moveUndone": true });
    for (const step of [...steps].reverse()) {
        const actor = await fromUuid(step.actor);
        if (!actor) continue;
        if (step.kind === "item" && actor.items.has(step.id)) await deleteItemsOn(actor, [step.id]);
        else if (step.kind === "removed") await createItemsOn(actor, step.items);
        else if (step.kind === "update") await updateActorOn(actor, Object.fromEntries(Object.entries(step.before).map(([path, value]) => [path.replaceAll("/", "."), value])));
    }
}

/** Wire the button; once undone, it only says so. */
function activateUndo(message, html) {
    const button = html.querySelector?.("[data-pe-undo-move]");
    if (!button) return;
    if (message.flags?.pe?.moveUndone) {
        button.disabled = true;
        button.textContent = localize("PTU.Epopee.MoveRules.Undone");
        return;
    }
    button.addEventListener("click", async (event) => {
        event.preventDefault();
        button.disabled = true;
        await undoMoveEffects(message);
    });
}

export { STATUSES, CURABLE, PERSISTENT, HP_UNITS, MOMENTS, RECIPIENTS, VIRTUAL_STATS, BONUSES, hpAmount, applyHp, cleanStages, resolveStages, tradeStages, guardStages, guardStageEffects, bonusRules, stageEffect, stageSum, typeEffect, changedTypes, groupChoices, testOptions, describe, runMoveEffects, runReactions, undoMoveEffects, activateUndo };
