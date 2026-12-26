import { sluggify } from '../../../util/misc.js';
import { PTUCondition, PTUItem } from '../index.js';
import { ALL_STATUS_DEFINITIONS } from '../../statuses/definitions.js';
import { extractApplyEffects, extractRemoveEffects } from '../../rules/helpers.js';
import { canUse, spendUse } from '../../usage/engine.js';
import { localize } from "../../i18n.js";
import { keywordKey } from '../../keywords/index.js';
import { canonicalRange } from '../../keywords/tags.js';
import { frequencyKey } from './labels.js';
import { createItemsOn } from '../../system/gm-relay.js';
import { moveAc } from './accuracy.js';
import { chooseVariant } from '../../moves/variants.js';
import { damageBaseRules, previewDamageBase } from '../../moves/damage-base.js';

/** Contest styles, by their English and French names. */
const CONTEST_STYLES = {
    cool: "cool", "sang-froid": "cool", sangfroid: "cool",
    tough: "tough", robustesse: "tough",
    beauty: "beauty", beaute: "beauty",
    smart: "smart", intelligence: "smart",
    cute: "cute", grace: "cute"
};

/** "Cool - Steady Performance", "Sang-Froid" -> "cool"; "--" or "" -> null. */
function contestStyle(contestType) {
    const head = String(contestType ?? "").split(" - ")[0]
        .normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/\s+/g, "-");
    return CONTEST_STYLES[head] ?? null;
}

/** Multi-strike keywords and the most hits each allows. */
const MULTI_STRIKES = [["ten-strike", 10], ["five-strike", 5], ["double-strike", 2]];

/** Accuracy outcomes that count as the move landing. */
const HIT_OUTCOMES = ["hit", "crit-hit"];

/**
 * One copy per effect: two rules granting the same effect apply it once, as on the damage
 * path. Keyed on `system.slug` (item data objects have no top-level slug).
 * @param {object[]} effects item data objects
 * @returns {object[]}
 */
function uniqueEffects(effects) {
    return Object.values(effects.reduce((acc, e) => {
        acc[e.system?.slug || e.name] ??= e;
        return acc;
    }, {}));
}

class PTUMove extends PTUItem {
    get rollable() {
        // Epopee: a blank AC or Damage Base is none (Number("") would read it as 0).
        return !(moveAc(this.system.ac) === null && !this.isDamaging);
    }

    get usable() {
        // Coup bas is an opposed check rolled at the table: its card applies it.
        if (this.flags?.pe?.turnAction === "low-blow") return true;
        return !this.rollable && frequencyKey(this.system.frequency) !== "static";
    }

    /** @override The ranges in the words the code reads, whatever language they are written in. */
    get range() {
        return canonicalRange(this.system.range).split(",").map(r => r.trim()).filter(Boolean);
    }

    /**
     * Where an owned move comes from (PTR 4.5.0, 67177ee4e / 2f72ec454): the value set on the move
     * (`flags.pe.learnedFrom`), otherwise worked out from the item that grants it and the species'
     * move lists. `null` for a move with no owner or no species (Trainer, Struggle).
     * @returns {"level"|"tm"|"egg"|"tutor"|"grant"|"alpha"|"unknown"|null}
     */
    get learnedFrom() {
        const set = this.flags?.pe?.learnedFrom;
        if (set) return set;
        if (this.system.isStruggle || this.system.common) return null;
        const species = this.actor?.species;
        if (!species) return null;
        if (this.grantedBy) return "grant";
        const lists = species.system?.moves ?? {};
        const has = (list) => Array.isArray(lists[list]) && lists[list].some(m => m?.slug === this.slug);
        if (has("level")) return "level";
        if (has("egg")) return "egg";
        if (has("machine")) return "tm";
        if (has("tutor")) return "tutor";
        return "unknown";
    }

    /** @override */
    get rollOptions() {
        const options = super.rollOptions;
        const learnedFrom = this.learnedFrom;
        if (learnedFrom) options.item[`move:learned-from:${learnedFrom}`] = true;
        if(this.isDamaging && this.damageBase.isStab) {
            options.all['move:is-stab'] = true;
            options.item['move:is-stab'] = true;
        }
        for(const keyword of this.system.keywords) {
            options.all[`move:${sluggify(keyword)}`] = true;
            options.item[`move:${sluggify(keyword)}`] = true;
            // The same keyword in any language: "À distance" also sets the option "Ranged" does.
            const key = keywordKey(keyword);
            if (key) {
                options.all[`move:${key}`] = true;
                options.item[`move:${key}`] = true;
            }
        }
        return options;
    }

    /** @override */
    getRollOptionsWithTarget(target, domains = []) {
        const toReturn = new Set();
        
        // calculate effectiveness
        const effectiveness = target?.iwr?.all?.[sluggify(this.system.type)] ?? 1;
        if (effectiveness > 1) {
            toReturn.add("move:super-effective");
        } else if (effectiveness < 1) {
            toReturn.add("move:not-very-effective");
        }
        
        return Array.from(new Set(toReturn)).sort();
    }

    /** @override */
    get realId() {
        // A common move lives in the compendium, not on the actor: it has no id of its own.
        if (this.system.common && !this.id) return `common-${this.slug}`;
        return this.system.isStruggle
            ? `struggle-${this.system.type.toLocaleLowerCase(game.i18n.lang)}-${this.system.category.toLocaleLowerCase(game.i18n.lang)}${this.system.isRangedStruggle ? "-ranged" : ""}`
            : super.realId;
    }

    get isDamaging() {
        // Epopee: a Damage Base worked out on use (MoveDamageBase rule) counts as one.
        return moveAc(this.system.damageBase) !== null || damageBaseRules(this).length > 0;
    }

    /**
     * Epopee: how many times a multi-strike move can hit (Double, Five, Ten Strike);
     * 1 for any other move. Its hits are rolled one by one until one misses
     * (PTUAttackCheck#executeHits).
     */
    get maxHits() {
        const options = this.rollOptions.item;
        const strike = MULTI_STRIKES.find(([key]) => options[`move:${key}`] || options[`move:range:${key}`]);
        return strike?.[1] ?? 1;
    }

    get damageBase() {
        if (!this.isDamaging) return null;
        const result = {
            preStab: previewDamageBase(this) ?? (isNaN(Number(this.system.damageBase)) ? 0 : Number(this.system.damageBase)),
            postStab: 0,
            isStab: false,
        }
        // Epopee: STAB is a flat bonus to the damage (PTUDamageCheck), never +2 Damage Base
        // as in PTR: `postStab` stays the printed value, `isStab` only says the types match.
        result.postStab = result.preStab;
        result.isStab = !this.system.isStruggle && !!this.actor?.types.includes(this.system.type);
        return result;
    }

    /** @override */
    prepareBaseData() {
        super.prepareBaseData();

        const rollOptions = {
            all: {
                [`move:type:${sluggify(this.system.type)}`]: true,
                [`move:category:${sluggify(this.system.category)}`]: true,
                [`move:frequency:${sluggify(this.system.frequency)}`]: true,
                // This very move is used ("move:<slug>" on an actor only says that it knows it).
                [`move:slug:${this.slug}`]: true,
            },
        }

        // As written, and in the code's words: "Onde 1" also sets "move:range:burst-1".
        const written = this.system.range?.split(",").map(r => r.trim()) ?? [];
        const ranges = [...new Set([...written, ...this.range])];
        for (const range of ranges) {
            rollOptions.all[`move:range:${sluggify(range)}`] = true;
        }
        // Epopee: the move covers an area - "1-Target" rules (Beam Cannon) test its absence.
        if (ranges.some(range => /blast|burst|cone|line|field/i.test(range))) rollOptions.all["move:area"] = true;

        if (this.isDamaging) {
            rollOptions.all[`move:damage-base:${this.damageBase.postStab}`] = true;
            rollOptions.all[`move:damage-base:pre-stab:${this.damageBase.preStab}`] = true;
        }
        if (moveAc(this.system.ac) !== null) rollOptions.all[`move:ac:${this.system.ac}`] = true;
        // The contest style ("Cool - Steady Performance" -> move:contest:cool), so a bonus
        // for one style (Sensibilité Esthétique) applies on its own.
        const contest = contestStyle(this.system.contestType);
        if (contest) rollOptions.all[`move:contest:${contest}`] = true;
        rollOptions.item = rollOptions.all;

        this.flags.pe = foundry.utils.mergeObject(this.flags.pe, {rollOptions});
        this.flags.pe.rollOptions.attack = Object.keys(this.flags.pe.rollOptions.all).reduce((obj, key) => {
            obj[key.replace("move:", "attack:").replace("item:", "attack:")] = true;
            return obj;
        }, {});
    }

    /**
     * Apply a status move's effects.
     *
     * @param {object} [options]
     * @param {{actor: object, outcome?: string}[]} [options.targets] From an attack message,
     *        each with its accuracy outcome. Without them, the user's current targets.
     * @param {number|null} [options.rollResult] The accuracy d100, for "on 75+" effects
     * @override
     */
    async use(options = {}) {
        if (this.isDamaging || frequencyKey(this.system.frequency) === "static") return;

        // Epopee: a move with variants (MoveVariant rule) and no accuracy roll asks here; one that
        // was rolled is already the variant picked then.
        if (!this.rollable) {
            const variant = await chooseVariant(this, { rollOptions: [...(this.actor?.getRollOptions() ?? []), ...this.getRollOptions("item")] });
            if (!variant) return;
            if (variant !== this) return variant.use(options);
        }

        // Epopee: a move that changes the turn order (Après Vous, À la Queue...). Its use is
        // spent only if it can happen; one rolled for accuracy spent it on the roll.
        if (this.flags?.pe?.turnAction) {
            if (!this.isOwner) return;
            const hit = (options.targets ?? [...game.user.targets])
                .filter(t => !t?.outcome || HIT_OUTCOMES.includes(t.outcome));
            const { runTurnAction } = await import("../../combat/turn-actions.js");
            return runTurnAction(this, { targets: hit, spend: !this.rollable });
        }

        // Epopee: a move rolled for accuracy already spent its use on the roll
        // (PTUActor#prepareAttack). One with no roll - Rock Polish, Protect - is used
        // straight from its chat card, so it spends here.
        if (!this.rollable) {
            if (!canUse(this)) return;
            if (this.isOwner) await spendUse(this);
        }

        // Only the targets the accuracy roll hit. Targets picked by hand carry no outcome
        // and are taken as hit, since nothing was rolled against them.
        const hit = (options.targets ?? [...game.user.targets])
            .filter(t => !t?.outcome || HIT_OUTCOMES.includes(t.outcome));

        let didSomething = false;

        // Epopee: Anti-Bruit and the like: the move does nothing to them, though they may answer it.
        const { moveImmunity } = await import("../../environment/rules.js");
        const attackOptions = [...this.actor.getRollOptions(["all", "attack"]), ...this.getRollOptions(["item", "attack"])];
        const targets = hit.filter((t) => {
            const actor = t?.actor ?? t;
            if (actor?.uuid === this.actor.uuid || !moveImmunity(actor, attackOptions)) return true;
            ui.notifications.info(localize("PTU.Epopee.MoveRules.Chat.MoveImmune", { name: actor.name, move: this.name }));
            didSomething = true;
            return false;
        });

        // Epopee: a move a status gives its bearer (Nuée de Poudre: Détonation de Poudre)
        // names the status action it resolves; the status engine does the rest.
        const statusAction = this.flags?.pe?.statusAction;
        if (statusAction) {
            const { runStatusAction } = await import("../../statuses/engine.js");
            if (await runStatusAction(this.actor, statusAction, { move: this })) return;
        }

        const conditions = new Set(this.actor.getFilteredRollOptions("condition"))
        if (conditions.has("condition:confused") && !ALL_STATUS_DEFINITIONS.confused) {
            await PTUCondition.HandleConfusion(this, this.actor);
            didSomething = true;
        }

        const results = [];

        // ApplyEffect rules. PTR only runs them when damage is applied, which a status move
        // never does, so Dragon Dance or Nasty Plot carried rules that could not fire. Run
        // them here, against the accuracy roll, the same way the damage path does.
        results.push(...await this._applyRuleEffects(targets, options.rollResult ?? null));

        // The reference effect, unless an ApplyEffect rule of this move already grants it:
        // the rule then decides, since it carries the conditions (Thunder Wave does not
        // paralyse an Electric type) and the threshold the reference knows nothing of.
        const grantedByRule = (this.system.rules ?? []).some(r => r?.key === "ApplyEffect" && r.uuid === this.referenceEffect);
        const reference = this.referenceEffect && !grantedByRule ? await fromUuid(this.referenceEffect) : null;
        if (reference) {
            const recipients = this.range.includes("Self") ? [this.actor] : targets;
            results.push(...await this._applyReference(reference, recipients));
        }

        // Epopee: the MoveEffect rules. With no accuracy roll, using the move is also its "use".
        const { runMoveEffects, runReactions } = await import("../../moves/outcomes.js");
        const moment = {
            actor: this.actor, move: this, roll: options.rollResult ?? null, options: options.rollOptions ?? [],
            targets: targets.map((t) => ({ actor: t?.actor ?? t })).filter((t) => t.actor instanceof CONFIG.PTU.Actor.documentClass),
            inflicted: results.reduce((map, i) => i?.type === "condition" && i.actor ? map.set(i.actor.uuid, new Set([...map.get(i.actor.uuid) ?? [], i.system?.slug ?? i.slug])) : map, new Map())
        };
        if (await runMoveEffects({ ...moment, on: "hit" })) didSomething = true;
        if (!this.rollable && await runMoveEffects({ ...moment, on: "use" })) didSomething = true;
        if (await runReactions({ ...moment, targets: hit.map((t) => ({ actor: t?.actor ?? t })).filter((t) => t.actor instanceof CONFIG.PTU.Actor.documentClass) })) didSomething = true;

        if (results.length > 0) {
            const statements = results.map((effect) =>
                game.i18n.format("PTU.Broadcast.ApplyEffect", { actor: effect.actor.link, effect: effect.link, source: this.actor.link })
            ).filter(s => s).join("<br/>")
            const enrichedHtml = await foundry.applications.ux.TextEditor.implementation.enrichHTML(statements, { async: true })
            const chatData = {
                user: game.user.id,
                speaker: ChatMessage.getSpeaker({ actor: this.actor }),
                content: await foundry.applications.handlebars.renderTemplate("systems/pe/static/templates/chat/effect-applied.hbs", { statements: enrichedHtml }),
                style: CONST.CHAT_MESSAGE_STYLES.OTHER,
                whisper: this.actor.hasPlayerOwner ? [game.user.id] : game.users.filter(u => u.isGM).map(u => u.id),
            };
            await ChatMessage.create(chatData);
            didSomething = true;
        }

        if (!didSomething) {
            ui.notifications.warn(game.i18n.localize("PTU.Notifications.NoEffect"));
        }
    }

    /**
     * Give the move's reference item to each recipient. It may be an effect (Howl) or a
     * condition (Thunder Wave's Paralysis); only effects have an `apply` of their own.
     *
     * @param {object} reference the item behind `referenceEffect`
     * @param {object[]} recipients actors, or targets carrying an `actor`
     * @returns {Promise<object[]>} the created items
     */
    async _applyReference(reference, recipients) {
        if (typeof reference.apply === "function") return (await reference.apply(recipients, this.actor)) ?? [];
        if (!(reference instanceof CONFIG.PTU.Item.documentClass)) return [];

        const { guardStageEffects } = await import("../../moves/outcomes.js");
        const created = [];
        for (const recipient of recipients) {
            const actor = recipient?.actor ?? recipient;
            if (!(actor instanceof CONFIG.PTU.Actor.documentClass)) continue;
            created.push(...await createItemsOn(actor, guardStageEffects([reference.toObject()], actor, this.actor)));
        }
        return created;
    }

    /**
     * Run this move's ApplyEffect rules for a status move: target effects on each target
     * hit, origin effects on the user. Mirrors the damage path (message/damage.js), with
     * the same domains, so a rule written for one works for the other.
     *
     * @param {{actor: object}[]} targets already filtered to the ones hit
     * @param {number|null} accuracy the accuracy d100, or null for a move with no roll
     * @returns {Promise<object[]>} the created effect items
     */
    async _applyRuleEffects(targets, accuracy) {
        if (!this.actor) return [];
        // The rule checks `roll + Effect Range >= threshold`. A move that rolls nothing has
        // no threshold to meet - its effect simply happens - so it passes as Infinity
        // rather than failing as 0.
        const roll = Number.isFinite(Number(accuracy)) && accuracy !== null ? Number(accuracy) : Infinity;
        // With the move's own options: a ranged-only Effect Range bonus must see that it is melee.
        const options = [...this.actor.getRollOptions(["all", "attack"]), ...this.getRollOptions("attack")];
        const domainsFor = (suffix) => [
            `${this.id}-damage-${suffix}`,
            `${this.slug}-damage-${suffix}`,
            `${this.system.category.toLocaleLowerCase(game.i18n.lang)}-damage-${suffix}`,
            `${this.system.type.toLocaleLowerCase(game.i18n.lang)}-damage-${suffix}`,
            `${sluggify(this.system.frequency)}-damage-${suffix}`
        ];

        const { guardStageEffects } = await import("../../moves/outcomes.js");
        const created = [];
        for (const target of targets) {
            const actor = target?.actor ?? target;
            if (!(actor instanceof CONFIG.PTU.Actor.documentClass)) continue;
            const effects = guardStageEffects(uniqueEffects(await extractApplyEffects({
                affects: "target", origin: this.actor, target: actor, item: this,
                domains: ["damage-received", ...domainsFor("received")], options, roll
            })), actor, this.actor);
            // Through the GM when the user does not own the target (a player's move on an NPC).
            if (effects.length) created.push(...await createItemsOn(actor, effects));
        }

        const own = guardStageEffects(uniqueEffects(await extractApplyEffects({
            affects: "origin", origin: this.actor, target: this.actor, item: this,
            domains: ["damage-dealt", ...domainsFor("dealt")], options, roll
        })), this.actor, this.actor);
        if (own.length) created.push(...await createItemsOn(this.actor, own));

        return created;
    }

    /**
     * Epopee: the move's attack is resolved - its damage was rolled, or its accuracy roll
     * hit no one, so no damage will follow. Runs the rules of the domains `<id>-resolved` /
     * `<slug>-resolved` on the user, and of `<id>-missed` / `<slug>-missed` too when the
     * attack hit no one:
     * - ApplyEffect with `"affects": "origin"`: "the user gains a Trump Count after the
     *   attack is resolved" (Atout);
     * - RemoveEffect: "if the move misses, its Damage Base returns to its base value"
     *   (Taillade) - takes the counter Effects off the user.
     * Called once per use, never for a reroll: by PTUDamageCheck#afterRoll, or by
     * PTUAttackCheck#afterRoll when nothing was hit or the move deals no damage.
     *
     * @param {{hit?: boolean}} [outcome] whether the attack hit (default: it did)
     * @returns {Promise<object[]>} the created effect items
     */
    async resolveUse({ hit = true, targets = [], rollResult = null, rollOptions = [] } = {}) {
        if (!this.actor) return [];
        const { runMoveEffects } = await import("../../moves/outcomes.js");
        const moment = { actor: this.actor, move: this, targets, roll: rollResult, options: rollOptions };
        await runMoveEffects({ ...moment, on: "use" });
        if (!hit) await runMoveEffects({ ...moment, on: "miss", targets: [] });

        const options = this.actor.getRollOptions(["all", "attack"]);
        // "attack-resolved": any attack, for an Effect that lasts one ("the next attack": Affilage).
        const domains = [`${this.id}-resolved`, `${this.slug}-resolved`, "attack-resolved"];
        if (!hit) domains.push(`${this.id}-missed`, `${this.slug}-missed`);

        // Counters first, so a move can drop one counter and gain another in one go.
        const slugs = extractRemoveEffects({ actor: this.actor, domains, options });
        if (slugs.length) {
            const ids = this.actor.items
                .filter(i => i.type === "effect" && slugs.includes(i.system?.slug))
                .map(i => i.id);
            if (ids.length) await this.actor.deleteEmbeddedDocuments("Item", ids);
        }

        const effects = uniqueEffects(await extractApplyEffects({
            affects: "origin", origin: this.actor, target: this.actor, item: this,
            domains, options,
            // No threshold: the effect simply happens.
            roll: Infinity
        }));
        if (!effects.length) return [];

        const created = await createItemsOn(this.actor, effects);
        if (created.length > 0) {
            await ChatMessage.create({
                content: await foundry.applications.handlebars.renderTemplate("systems/pe/static/templates/chat/damage/effects-applied.hbs", { target: this.actor, effects: created }),
                speaker: ChatMessage.getSpeaker({ actor: this.actor }),
                whisper: ChatMessage.getWhisperRecipients("GM")
            });
        }
        return created;
    }
}

export { PTUMove }