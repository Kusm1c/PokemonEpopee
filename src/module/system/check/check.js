import { localizedTypeImage } from "../../types/images.js";
import { AttackRoll } from "./rolls/attack-roll.js";
import { CaptureRoll } from "./rolls/capture-roll.js";
import { CheckModifiersDialog } from "./dialogs/dialog.js";
import { CheckDiceModifiersDialog } from "./dialogs/diceDialog.js";
import { InitiativeRoll } from "./rolls/initiative-roll.js";
import { CheckRoll } from "./rolls/roll.js";
import { PTUToken } from "../../canvas/token/index.js";
import { CheckDialog } from "./dialogs/dialog.js";
import { PTUTokenDocument } from "../../canvas/token/document.js";
import { CheckModifier } from "../../actor/modifiers.js";
import { ACCURACY_DIE, critFaces, critFacesOnD20 } from "../../combat-math/config.js";
import { clampRollCount, multiDie, multiPool } from "./roll-count.js";
import { captureDegree } from "../capture.js";
import { localize } from "../../i18n.js";

/** The chat tag for a roll made several times, or none for a single roll. */
function rollCountTags(count) {
    if (count <= 1) return [];
    return [localize("PTU.Epopee.Dialog.RollCountTag", { n: count })];
}

/**
 * The dice formula with the check's flat modifier written into it: "1d100 + 7".
 *
 * Foundry's own total then includes the bonus, so the live roll that decides hit or miss,
 * the stored chat message and the card all read the same number. The modifier used to
 * ride beside the dice in `options.modifierValue` and be added back by the CheckRoll#total
 * getter, which left the outcome and the card at the mercy of how Foundry stores and
 * restores a roll's total. The sign is written by hand: Foundry's Number#signedString
 * may use a typographic minus that the formula parser does not read.
 *
 * @param {string} dice e.g. "1d100" or "3d100kh"
 * @param {number} modifier the statistic's totalModifier
 * @returns {string}
 */
function withFlatModifier(dice, modifier) {
    const value = Number(modifier);
    if (!Number.isFinite(value) || value === 0) return dice;
    return `${dice} ${value > 0 ? "+" : "-"} ${Math.abs(value)}`;
}

/**
 * Splice a signed dice term ("+2d4", "-1d6") after the check's die: "1d100 + 2d4".
 * @param {string} dice
 * @param {string|undefined} term
 * @returns {string}
 */
function withExtraDice(dice, term) {
    const trimmed = String(term ?? "").trim();
    const match = /^([+-])\s*(\d+d\d+)$/.exec(trimmed);
    if (!match) return dice;
    return `${dice} ${match[1]} ${match[2]}`;
}

class PTUDiceCheck {
    /** @type {PTUToken[]} */
    _tokenTargets = [];
    /** @type {Map<string, TargetContext>} */
    _contexts = new Map();

    /** @type {CheckSource} */
    _source;

    /**
     * @param {Object} source
     * @param {PTUActor} source.actor
     * @param {PTUItem} source.item
     * @param {PTUTokenDocument} source.token
     * @param {Set<string>} source.options
     * @param {PTUToken[]} targets
     * @param {string[]} selectors
     * @param {Event?} event
     * @param {typeof CheckRoll} rollCls
     */
    constructor({ source, targets, selectors, event, rollCls }) {
        this._tokenTargets = targets;
        this._source = {
            actor: source.actor,
            item: source.item,
            token: source.token ?? canvas?.tokens?.controlled.find(t => t.actor === source.actor) ?? source.actor.getActiveTokens().shift() ?? null,
            options: source.options instanceof Set ? source.options : new Set(source.options),
        }
        /** @type {string[]} */
        this.selectors = selectors;

        /** @type {Set<string>} */
        this.conditionOptions = new Set([...(source.actor.getFilteredRollOptions("condition") ?? [])]);

        /** @type {Event?} */
        this.event = event;

        this._rollCls = rollCls ?? CheckRoll;

        /** @type {Set<string>} */
        this.targetOptions = new Set();
    }

    /** @type {TargetContext[]} */
    get contexts() {
        return this._contexts.contents;
    }

    get actor() {
        return this._source.actor;
    }
    get token() {
        return this._source.token;
    }
    get item() {
        return this._source.item;
    }
    get options() {
        return this._source.options;
    }

    get rollCls() {
        return this._rollCls;
    }

    /* -------------------------------------------- */
    /* Preperation                                  */
    /* -------------------------------------------- */

    /**
     * Prepares all contexts for the check
     * @returns {Promise<PTUDiceCheck>}
     */
    async prepareContexts(statistic = null) {
        this._contexts = new Collection();
        this.targetOptions = new Set(this.options);

        for (const target of this._tokenTargets) {
            const context = await this.actor.getContext({
                selfToken: this.token,
                targetToken: target,
                selfItem: this.item,
                domains: this.selectors,
                statistic
            });
            this._contexts.set(context.actor.uuid, context);
            this.targetOptions = new Set([...this.targetOptions, ...context.targetOptions]);
        }
        
        return this;
    }

    pushOptions(options) {
        this.targetOptions = new Set([...this.targetOptions, ...options]);
    }

    /**
     * Epopee: the toggleable RollOptions that apply to this check, offered in its roll
     * dialog - ticked if the option is already there (a reroll).
     * @returns {{option: string, label: string, checked: boolean}[]}
     */
    collectToggles() {
        const toggles = new Map();
        for (const rule of this.actor.rules) {
            const toggle = rule.toggleFor?.(this.selectors, this.targetOptions) ?? null;
            if (toggle && !toggles.has(toggle.option)) {
                toggles.set(toggle.option, { ...toggle, checked: this.options.has(toggle.option) });
            }
        }
        return [...toggles.values()];
    }

    /**
     * Epopee: the options ticked in the roll dialog become roll options of the check, and
     * of its message: its damage roll and the effects it applies test them in turn.
     * @param {string[]} options
     * @param {DcCollection} [dcs]
     */
    applyToggles(options, dcs) {
        for (const option of options ?? []) {
            this.options.add(option);
            this.targetOptions.add(option);
        }
        if (options?.length) this.statistic.calculateTotal(this.targetOptions);
    }

    /**
     * Prepares all modifiers for the check
     * @returns {PTUDiceCheck}
     */
    prepareModifiers() {
        /** @type {CheckModifier[]} */
        const modifiers = []

        modifiers.push(
            ...extractModifiers(this.actor.synthetics, this.selectors, {injectables: {move: this.item, item: this.item, actor: this.actor}, test: this.targetOptions})
        )

        this.modifiers = modifiers;
        return this;
    }

    /**
     * Prepare StatisticModifiers for the check
     * @param {string} slug The slug of the statistic to prepare
     * @returns {PTUDiceCheck}
     */
    prepareStatistic(slug) {
        this.statistic = CheckModifier.create({
            slug: slug ?? this.item.name,
            modifiers: this.modifiers,
            rollOptions: this.targetOptions,
        })
        return this;
    }

    /* -------------------------------------------- */
    /* Execution                                    */
    /* -------------------------------------------- */

    /**
     * Any code that should be executed before the roll is made
     */
    async beforeRoll() {
        for(const rule of this.actor.rules.filter(r => !r.ignored)) {
            await rule.beforeRollAsync?.(this);
        }
    }

    /**
     * @param {Object} context
     * @param {number} context.diceSize
     * @param {boolean} context.isReroll
     * @param {Object} context.attack
     * @param {DcCollection} context.dcs
     * @param {string} context.title
     * @param {object} [context.dialogContext] choices of a roll dialog already answered
     *        (the later hits of a multi-strike move): no dialog is opened
     * @param {{index: number, max: number}} [context.hit] which hit of a multi-strike move
     * @param {CheckCallback} callback
     * @returns 
     */
    async execute(context = { isReroll: false, dcs: { base: null, targets: [] }, title, type: "check" }, callback) {
        const { diceSize, isReroll, attack, dcs, title, type, rollModeArg, skipDialogArg } = context;
        
        const skipDialog  = skipDialogArg ?? eventToRollParams(this.event).skipDialog;

        const rollMode = rollModeArg ?? (this.options.has("secret") ? (game.user.isGM ? "gmroll" : "blindroll") : "roll");

        const toggles = this.collectToggles();
        const dialogContext = context.dialogContext ?? await (async () => {
            if (skipDialog) return {
                rollMode,
                fortuneType: null,
                statistic: this.statistic,
                rollCount: context.rollCount ?? 1,
                toggles: toggles.filter(t => t.checked).map(t => t.option)
            };

            return await CheckDialog.DisplayDialog({
                title,
                rollMode,
                statistic: this.statistic,
                type,
                rollCount: context.rollCount ?? 1,
                toggles,
                rollOptions: this.targetOptions
            });
        })();
        if (!dialogContext) return null;
        this.dialogContext = dialogContext;

        // Epopee: "If used as a Pass Move" and the like, ticked in the dialog.
        const toggled = dialogContext.toggles ?? [];
        this.applyToggles(toggled, dcs);
        const toggleTags = toggles.filter(t => toggled.includes(t.option)).map(t => t.label);

        // Epopee: "Nombre de jets" - the die rolled that many times, the best one kept.
        const rollCount = isReroll ? 1 : clampRollCount(dialogContext.rollCount);
        const dice = multiDie(diceSize, rollCount);

        const options = {
            origin: {
                actor: this.actor.uuid,
                item: this.item?.uuid,
                uuid: this.item?.uuid,
                type: this.item?.type
            },
            rollerId: game.userId,
            isReroll,
            totalModifiers: this.statistic.totalModifier,
            domains: this.selectors,
            targets: this.contexts.map(context => ({
                actor: context.actor.uuid,
                token: context.token.uuid,
                dc: dcs?.targets.get(context.actor.uuid),
            })),
            dcs,
            outcomes: {}
        }
        if (attack) options.attack = attack;

        const isInfinity = this.statistic.totalModifier === Infinity;
        const totalModifiersPart = this.statistic.totalModifier?.signedString() ?? "";
        options.modifierPart = totalModifiersPart;

        // The modifiers picked in the roll dialog are part of the formula, so the total the
        // outcome is decided on below is the one the chat card shows. A move with no AC
        // (an Infinity modifier) cannot miss: nothing is added to its die.
        // Epopee: dice a check adds to its own die - the attacker's MdS of Précision (PRE),
        // "+2d4" (PTUAttackCheck#prepareModifiers).
        const withDice = isInfinity ? dice : withExtraDice(dice, this.extraDice);
        options.extraDice = isInfinity ? "" : (this.extraDice ?? "");
        const rollFormula = isInfinity ? dice : withFlatModifier(withDice, this.statistic.totalModifier);
        const roll = new this.rollCls(rollFormula, {}, options);
        const rollResult = await roll.evaluate();
        
        const result =
            (rollResult.isDeterministic
                ? rollResult.terms.find(t => t instanceof foundry.dice.terms.NumericTerm)
                : rollResult.dice.find(d => d instanceof foundry.dice.terms.Die && d.faces === diceSize
                ))?.total ?? 1;

        // Epopee: fumbles read the d20 face the d100 result corresponds to (1-5 is a
        // natural 1). Crits and "on 85+" move effects read the d100 itself: the crit range
        // and the ApplyEffect thresholds are written in d100 points since schema 0.116.
        // The message's `rollResult` (below) is that d100 result.
        const natural = diceSize > 20 ? Math.ceil((result * 20) / diceSize) : result;
        options.rollResult = natural;

        const total = rollResult.total;
        const targets = [];
        if (options.dcs?.targets.size > 0) {
            for (const dcTarget of options.dcs.targets.values()) {
                const context = this._contexts.get(dcTarget.uuid);
                const degree = (() => {
                    if (!context) return null;

                    if (natural === 1 && !isInfinity) return "crit-miss"
                    // Crits are set on the die itself (95+ on the d100), not on its d20 face.
                    if (dcTarget.critRange.includes(diceSize > 20 ? result : natural)) return "crit-hit";
                    if (isInfinity || total >= dcTarget.value) return "hit";
                    return "miss";
                })();
                if (degree !== null) {
                    options.outcomes[dcTarget.uuid] = degree;

                    targets.push({
                        actor: context.actor.uuid,
                        token: context.token.uuid,
                        dc: dcTarget.value,
                        outcome: degree,
                        modifiers: context.modifiers,
                    })
                }
            }
        }
        else {
            const degree = (() => {
                if (type === "initiative") return null;
                if (natural === 1 && !isInfinity) return "crit-miss"
                if (options.dcs?.baseCritRange.includes(natural)) return "crit-hit";
                if (isInfinity || total >= options.dcs?.base) return "hit";
                return null;
            })();
            if (degree !== null) {
                options.outcomes.base = degree;

                targets.push({
                    actor: this.actor.uuid,
                    token: this.token.uuid,
                    dc: options.dcs.base,
                    outcome: degree,
                })
            }
        }

        const flags = {
            core: {
                canPopout: true
            },
            pe: {
                context: {
                    actor: this.actor?.id ?? null,
                    token: this.token?.id ?? null,
                    domains: this.selectors ?? [],
                    targets,
                    options: Array.from(this.options).sort(),
                    rollMode: dialogContext.rollMode,
                    rollTwice: !!dialogContext.fortuneType ?? false,
                    title,
                    type,
                    skipDialog,
                    isReroll,
                    rollResult: result,
                    hit: context.hit ?? null
                },
                modifierName: this.statistic.slug,
                modifiers: this.statistic.modifiers.map(m => m.toObject()),
                origin: options.origin,
                // A move with no damage has nothing to roll automatically: left unresolved,
                // its message keeps the "Use" button that applies its effects to the targets hit.
                // A multi-strike move always rolls its own damage.
                resolved: targets.length > 0 && this.item?.isDamaging !== false ? !!context.hit || game.settings.get("pe", "autoRollDamage") : false,
            }
        }
        if (attack) flags.pe.attack = attack;
        if (type === "initiative") flags.core.initiativeRoll = true;

        const hitTags = context.hit ? [localize("PTU.Epopee.MultiStrike.Hit", context.hit)] : [];
        const message = await this.createMessage({roll, rollMode, flags, type, extraTags: [...(this.item?.variantLabels ?? []), ...hitTags, ...rollCountTags(rollCount), ...toggleTags]});

        if (callback) {
            const msg = message instanceof ChatMessage ? message : new ChatMessage(message);
            const evt = !!this.event && this.event instanceof Event ? this.event : this.event?.originalEvent ?? null;
            await callback([roll], targets, msg, evt);
        }

        this.rolls = [roll];
        // The die itself (the d100 of an accuracy roll), read by "on 70+" effects.
        this.rollResult = result;

        return {
            rolls: this.rolls,
            targets,
            rollResult: result,
            message,
        }
    }

    /**
     * Any code that should be executed after the roll is made
     */
    async afterRoll() {
        for(const rule of this.actor.rules.filter(r => !r.ignored)) {
            await rule.afterRollAsync?.(this, this.rolls);
        }
    }

    /**
     * Creates a chat message for the check
     * @param {Roll} roll 
     * @param {string} rollMode 
     * @param {Object} flags 
     * @returns {ChatMessage}
     */
    async createMessage({roll, rollMode, flags, extraTags = [], inverse = false, critRoll = null, type}) {
        const flavor = this.createFlavor({title: flags.pe.title ?? flags.pe.context.title, extraTags, inverse, type})
            .flat()
            .map(e => (typeof e === "string" ? e : e.outerHTML))
            .join("");

        flags.pe.unsafe = flavor;

        const speaker = ChatMessage.getSpeaker({ actor: this.actor, token: this.token });
        return roll.toMessage({
            speaker,
            flavor,
            flags
        }, {
            rollMode,
            create: true,
            critRoll
        })
    }

    /**
     * Creates the flavor for the check
     * @param {Object} context
     * @param {string[]} context.extraTags
     * @param {boolean} context.inverse to be used for Skill Checks to reverse order of modifiers & extra tags
     * @param {string} context.title
     * @returns 
     */
    createFlavor(context = { extraTags: [], inverse: false, title, type }) {
        const { extraTags, inverse, type } = context;
        const header = document.createElement("div");
        header.classList.add("header-bar", "title-bar");
        const isAttackOrDamageRoll = ["damage-roll", "attack-roll"].includes(type)
        if(isAttackOrDamageRoll) {
            header.append((() => {
                const h4 = document.createElement("h4");
                h4.classList.add("roll-type", type);
                h4.innerText = game.i18n.localize(`PTU.Action.${type}`);
                return h4;
            })());
        }
        header.append((() => {
            const h3 = document.createElement("h3");
            h3.classList.add("action");
            h3.innerHTML = isAttackOrDamageRoll ? this.item.name : ( context.title || this.item?.name);
            return h3;
        })());

        const tags = (() => {
            const toTagElement = (tag, cssClass = null) => {
                const span = document.createElement("span");
                span.classList.add("tag");
                if (cssClass) span.classList.add(`tag-${cssClass}`);

                span.innerText = tag.label;

                if (tag.name) span.dataset.slug = tag.name;
                if (tag.description) span.dataset.description = tag.description;

                return span;
            }

            const modifiers = this.statistic.modifiers
                .filter(m => m.enabled)
                .map(m => {
                    const sign = m.modifier < 0 ? "" : "+";
                    const label = `${m.label} ${sign}${m.modifier}`;
                    return toTagElement({ label, name: m.slug }, "transparent");
                })
            const tagsFromOptions = extraTags.map(t => toTagElement({label: game.i18n.localize(t)}, "transparent"));
            if (modifiers.length + tagsFromOptions.length === 0) return [];

            const modifiersAndExtras = document.createElement("div");
            modifiersAndExtras.classList.add("header-bar");
            modifiersAndExtras.classList.add("tags");
            if (inverse) modifiersAndExtras.append(...tagsFromOptions, ...modifiers);
            else modifiersAndExtras.append(...modifiers, ...tagsFromOptions);
            return [modifiersAndExtras];
        })();

        return [header, tags]
    }
}

/**
 * @deprecated Use PTUDiceCheck instead
 */
class PTUCheck {
    static async roll(check, context, event, callback, diceStatistic = null) {
        if (event) foundry.utils.mergeObject(context, eventToRollParams(event));

        context.skipDialog ??= game.settings.get("pe", "skipRollDialog");
        context.createMessage ??= true;

        if (Array.isArray(context.options)) context.options = new Set(context.options);
        const rollOptions = context.options ?? new Set();

        if (rollOptions.has("secret")) context.rollMode ??= game.user.isGM ? "gmroll" : "blindroll";
        context.rollMode ??= "roll";

        if (rollOptions.size > 0 && !context.isReroll) {
            check.calculateTotal(rollOptions)
        }

        context.title ??= `${context.item?.name}: Attack Roll` ?? check.slug;

        if (!context.skipDialog && diceStatistic) {
            const dialogClosed = new Promise((resolve) => {
                new CheckDiceModifiersDialog(diceStatistic, resolve, context).render(true);
            });
            const rolled = await dialogClosed;
            if (!rolled) return null;
        }
        if (!context.skipDialog) {
            const dialogClosed = new Promise((resolve) => {
                new CheckModifiersDialog(check, resolve, context).render(true);
            });
            const rolled = await dialogClosed;
            if (!rolled) return null;
        }

        const isReroll = context.isReroll ?? false;
        if (isReroll) context.rollTwice = false;
        const substitutions = context.substitutions ?? [];
        const extraTags = [];

        // Epopee: "Nombre de jets" - rolled that many times and the highest kept. Above 1 it
        // takes over from Fortune; a substitution, which replaces the die, still comes first.
        const rollCount = isReroll ? 1 : clampRollCount(context.rollCount);

        const [dice, tagsFromDice] = (() => {
            const substitutions = context.substitutions?.filter((s) => (!s.ignored && s.predicate?.test(rollOptions)) ?? true) ?? [];

            if(diceStatistic) {
                const isOverwrite = context.type === "skill-check";
                if(isOverwrite) {
                    return [
                        multiPool(diceStatistic.totalModifier, rollCount),
                        [...(diceStatistic.tags ?? []), ...rollCountTags(rollCount)]
                    ];
                }
            }

            const rollTwice = context.rollTwice ?? false;

            const fortuneMisfortune = new Set(
                substitutions
                    .map((s) => s.effectType)
                    .concat(rollTwice === "keep-higher" ? "fortune" : rollTwice === "keep-lower" ? "misfortune" : [])
                    .flat()
            );
            for (const trait of fortuneMisfortune) {
                rollOptions.add(trait);
            }

            // Epopee: a Poke Ball's throw and its capture check are both rolled on a d100.
            const faces = ["capture-throw", "capture-calculation"].includes(context.type) ? ACCURACY_DIE : 20;

            const substitution = substitutions.at(-1);
            if (rollOptions.has("fortune") && rollOptions.has("misfortune")) {
                return [`1d${faces}`, ["PTU.Trait.Fortune", "PTU.Trait.Misfortune"]];
            }
            else if (substitution) {
                const extraTag = game.i18n.format("PTU.Check.Substitution", { substitution: substitution.label, type: substitution.effectType == "fortune" ? "PTU.Trait.Fortune" : "PTU.Trait.Misfortune" })

                return [substitution.value.toString(), [extraTag]];
            }
            else if (rollCount > 1) {
                return [multiDie(faces, rollCount), rollCountTags(rollCount)];
            }
            else if (context.rollTwice === "keep-higher") {
                return [`2d${faces}kh`, ["PTU.Trait.Fortune"]];
            }
            else if (context.rollTwice === "keep-lower") {
                return [`2d${faces}kl`, ["PTU.Trait.Misfortune"]]
            }
            else {
                return [`1d${faces}`, []];
            }
        })();
        extraTags.push(...tagsFromDice);

        const isAttack = context.type === "attack-roll";
        const RollCls = (() => {
            switch (context.type) {
                case "attack-roll": return AttackRoll;
                case "capture-throw": return CheckRoll;
                case "capture-calculation": return CaptureRoll;
                case "initiative": return InitiativeRoll;
                case "skill-check": return CheckRoll;
                default: return CheckRoll;
            }
        })();

        const attack = (() => {
            const item = context.item;
            if (isAttack && item && context.actor) {
                const attacks = context.actor?.system.attacks ?? [];
                const attack = attacks.get(item.realId);//attacks.find(a => a.item?.id === item.id && a.item.slug === item.slug);

                if (attack) {
                    return {
                        actor: context.actor.uuid,
                        id: attack.item.realId ?? attack.item._id,
                        name: attack.item.name,
                        targets: (() => {
                            const targets = context.targets;
                            if (!targets) return null;

                            return targets.map(target => ({
                                actor: target.actor?.uuid,
                                token: target.token?.uuid ?? target.token?.id
                            }));
                        })(),
                    }
                }
            }
            return null;
        })();

        const options = {
            origin: {
                actor: context.actor.uuid,
                item: context.item?.uuid,
                uuid: context.item?.uuid,
                type: context.item?.type
            },
            rollerId: game.userId,
            isReroll,
            totalModifiers: check.totalModifiers,
            domains: context.domains,
            targets: (context.targets ?? []).map(target => ({
                ...target, dc: (() => {
                    if (!target.dc) return null;
                    return {
                        value: Math.abs(target.dc.value) === Infinity ? "" + target.dc.value : target.dc.value,
                        flat: target.dc.flat,
                        slug: target.dc.slug
                    }
                })()
            }))
        };
        if (attack) options.attack = attack;

        const isInfinity = check.totalModifier === Infinity;
        const totalModifiersPart = check.totalModifier?.signedString() ?? "";
        options.modifierPart = totalModifiersPart;

        if (context.captureModifier) {
            options.captureModifier = context.captureModifier;
            options.checkModifier = totalModifiersPart;
        }

        // As in PTUDiceCheck#execute: the modifiers go into the formula, so the outcome
        // below and the chat card read the same total. Epopee: so do the dice the caller
        // adds to its die (a Poké Ball throw: the thrower's MdS of Précision (PRE)) - not
        // to a substituted result, which is a number.
        const withDice = isInfinity || !/d\d/.test(dice) ? dice : withExtraDice(dice, context.extraDice);
        options.extraDice = withDice === dice ? "" : String(context.extraDice ?? "");
        const rollFormula = isInfinity ? dice : withFlatModifier(withDice, check.totalModifier);
        const roll = await new RollCls(rollFormula, {}, options).evaluate();

        for (const target of context.targets ?? []) {
            const [success, degree] = target.dc ? (() => {
                const critModifier = (() => {
                    const actor = context.actor;
                    if (!actor) return 0;

                    return actor.system.modifiers?.critRange?.total ?? 0;
                })();

                const result =
                    (roll.isDeterministic
                        ? roll.terms.find(t => t instanceof foundry.dice.terms.NumericTerm)
                        : roll.dice.find(d => d instanceof foundry.dice.terms.Die && (d.faces === 20 || d.faces === 100))
                    )?.total ?? 1;
                const total = roll.total;
                const dc = target.dc;

                if (roll instanceof CaptureRoll) {
                    const degree = captureDegree({ natural: result, total, dc: dc.value });
                    return [degree !== "miss", degree];
                }

                if (dc.flat) {
                    if (total >= dc.value) return [true, "hit"];
                    return [false, "miss"];
                }

                // A throw reads its d100 like an attack's accuracy roll: 1-5 fumbles, 95+ crits.
                const isThrow = context.type === "capture-throw";
                const natural = isThrow ? Math.ceil((result * 20) / ACCURACY_DIE) : result;

                if (natural === 1 && !isInfinity) return [false, "crit-miss"];
                if (isThrow || result > 20 ? critFaces(critModifier).includes(result) : result >= 20 - critFacesOnD20(critModifier)) {
                    // If target is immune to crit; return hit
                    if (target.options.has("target:immune:crit")) return [true, "blocked-crit"];

                    return [true, "crit-hit"];
                }
                if (isInfinity || total >= dc.value) return [true, "hit"];
                return [false, "miss"];
            })() : [null, null];

            if (context.dc && success === null && degree === null) {
                const result = roll.total;
                const dc = context.dc.value;

                if (result >= dc) {
                    target.outcome = "hit";
                    if (!roll.options.outcome) roll.options.outcome = {};
                    roll.options.outcome[target.actor?._id] = "hit";
                }
            }
            else if (success !== null) {
                target.outcome = degree;
                if (!roll.options.outcome) roll.options.outcome = {};
                roll.options.outcome[target.actor?._id] = degree;
            }
        }

        const item = context.item ?? null;

        const flavor = await (async () => {
            const result = undefined;// await this.createResultFlavor({ dc: context.dc, success, target: context.targets ?? null });
            const tags = this.createTagFlavor({ check, context, extraTags })
            const typeAndCategoryHeader = (() => {
                if (!item || !isAttack) return null;

                const header = document.createElement("div");
                header.classList.add("header-bar");
                header.classList.add("type-category");

                const type = document.createElement("div");
                type.classList.add("type-img");

                const typeImg = document.createElement("img");
                typeImg.src = localizedTypeImage(CONFIG.PTU.data.typeEffectiveness[item.system.type].images.bar);
                type.append(typeImg);

                const category = document.createElement("div");
                category.classList.add("type-img");

                const categoryImg = document.createElement("img");
                categoryImg.src = `/systems/pe/static/css/images/categories/${item.system.category}.png`;
                category.append(categoryImg);

                header.append(category, type);
                return [header]
            })();

            const header = document.createElement("div");
            header.classList.add("header-bar");
            header.append((() => {
                const h3 = document.createElement("h3");
                h3.classList.add("action");
                h3.innerHTML = item?.name ?? context.title;
                return h3;
            })());
            return [header, result ?? [], typeAndCategoryHeader ?? [], tags]
                .flat()
                .map(e => (typeof e === "string" ? e : e.outerHTML))
                .join("");
        })();

        const contextFlag = {
            ...context,
            item: undefined,
            actor: context.actor?.id ?? null,
            token: context.token?.id ?? null,
            domains: context.domains ?? [],
            targets: context.targets ? context.targets.map(target => ({ actor: target.actor?.uuid, token: target.token?.uuid, dc: target.dc, outcome: target.outcome })) : null,
            options: Array.from(rollOptions).sort(),
            rollMode: context.rollMode,
            rollTwice: context.rollTwice ?? false,
            title: context.title ?? "PTU.Check.Label",
            type: context.type ?? "check",
            substitutions,
            skipDialog: context.skipDialog,
            isReroll: context.isReroll ?? false,
        }
        delete contextFlag.item;

        const resolved = context.targets?.length > 0
            ? game.settings.get("pe", "autoRollDamage")
            : false;

        const message = await (() => {
            const origin = item && { uuid: item.uuid, type: item.type };
            const coreFlags = {
                canPopout: true
            }
            if (context.type === "initiative") coreFlags.initiativeRoll = true;
            const flags = {
                core: coreFlags,
                pe: {
                    context: contextFlag,
                    unsafe: flavor,
                    modifierName: check.slug,
                    modifiers: check.modifiers.map(m => m.toObject()),
                    origin,
                    attack,
                    resolved
                }
            }

            const speaker = ChatMessage.getSpeaker({ actor: context.actor, token: context.token });
            return roll.toMessage({ speaker, flavor, flags }, { rollMode: contextFlag.rollMode, create: context.createMessage });
        })();

        const rolls = [roll];

        if (callback) {
            const msg = message instanceof ChatMessage ? message : new ChatMessage(message);
            const evt = !!event && event instanceof Event ? event : event?.originalEvent ?? null;
            await callback(rolls, contextFlag.targets, msg, evt);
        }

        return roll;
    }

    static async createResultFlavor({ dc, success, target }) {
        if (success === null) return null;

        const label = `<dc>${game.i18n.localize(dc.slug)}: ${dc.value}</dc>`;

        const targetActor = await (async () => {
            if (!target?.actor) return null;
            if (target.actor instanceof CONFIG.PTU.Actor.documentClass) return target.actor;

            const maybeActor = await fromUuid(target.actor);
            return maybeActor instanceof CONFIG.PTU.Actor.documentClass
                ? maybeActor
                : maybeActor instanceof CONFIG.PTU.Token.objectClass
                    ? maybeActor.actor
                    : null;
        })();

        const targetData = await (async () => {
            if (!target) return null;

            const token = await (async () => {
                if (!target.token) return null;
                if (target.token instanceof CONFIG.PTU.Token.objectClass) return target.token;
                if (target.token instanceof CONFIG.Token.documentClass) return target.token.object;
                if (targetActor?.token) return targetActor.token;

                return fromUuid(target.token);
            })();

            const canSeeTokenName = (() => {
                const tokenDocument = (token ?? new CONFIG.Token.documentClass(targetActor?.prototypeToken.toObject() ?? {}))
                return [CONST.TOKEN_DISPLAY_MODES.ALWAYS, CONST.TOKEN_DISPLAY_MODES.HOVER].includes(tokenDocument.displayName);
            })();

            return {
                name: token?.name ?? targetActor?.name ?? "",
                visible: !!canSeeTokenName
            }
        })();

        const dcData = {
            visible: targetActor?.hasPlayerOwner ?? false,
            markup: `<target>Target: ${targetData?.name ?? game.user.name}</target> ${label}`
        }

        const resultData = {
            visible: game.user.isGM,
            markup: `<result>${success}</result>`
        }

        return await foundry.applications.handlebars.renderTemplate("systems/pe/static/templates/chat/check/target-dc-result.hbs", {
            target: targetData,
            dc: dcData,
            result: resultData
        });

    }

    static createTagFlavor({ check, context, extraTags }) {
        const toTagElement = (tag, cssClass = null) => {
            const span = document.createElement("span");
            span.classList.add("tag");
            if (cssClass) span.classList.add(`tag-${cssClass}`);

            span.innerText = tag.label;

            if (tag.name) span.dataset.slug = tag.name;
            if (tag.description) span.dataset.description = tag.description;

            return span;
        };

        const modifiers = check.modifiers
            .filter(m => m.enabled)
            .map(m => {
                const sign = m.modifier < 0 ? "" : "+";
                const label = `${m.label} ${sign}${m.modifier}`;
                return toTagElement({ label, name: m.slug }, "transparent");
            })
        const tagsFromOptions = extraTags.map(t => toTagElement({ label: game.i18n.localize(t) }, "transparent"));

        const modifiersAndExtras = document.createElement("div");
        modifiersAndExtras.classList.add("header-bar");
        modifiersAndExtras.classList.add("tags");
        if (modifiers?.length + tagsFromOptions?.length === 0) return [];
        if(context.type === "skill-check") modifiersAndExtras.append(...tagsFromOptions, ...modifiers);
        else modifiersAndExtras.append(...modifiers, ...tagsFromOptions);

        return [modifiersAndExtras];
    }
}

function eventToRollParams(event) {
    const skipDefault = game.settings.get("pe", "skipRollDialog");
    if (!isRelevantEvent(event)) return { skipDialog: skipDefault };

    const params = { skipDialog: event.shiftKey ? !skipDefault : skipDefault };
    if (event.ctrlKey || event.metaKey) {
        params.rollMode = game.user.isGM ? "gmroll" : "blindroll";
    }

    return params;
}

function isRelevantEvent(event) {
    return (!!event) && ("ctrlKey" in event) && ("shiftKey" in event);
}

/**
 * @typedef {Object} CheckContext
 * @property {PTUActor} actor The actor that is the origin of the check
 * @property {PTUItem} item The item that is the origin of the check
 * @property {PTUTokenDocument} token The token that is the origin of the check
 * @property {string[]} domains Domains related tot his check for fetching actor roll options
 * @property {Set<string>} options Roll options for this check
 * @property {Object[]} substitutions
 * @property {string} type
 * @property {TargetObject[]} targets
 */

/**
 * @typedef {Object} TargetObject
 * @property {PTUActor} actor The actor that is the target of the check
 * @property {PTUTokenDocument} token The token that is the target of the check
 * @property {Object} dc The difficulty class of the check against this target
 * @property {number} dc.value The difficulty class of the check against this target
 * @property {string} dc.slug The slug of the difficulty class of the check against this target
 * @property {number} distance The distance between the origin and the target
 * @property {Set<string>} options Roll options for this check against this target
 */

/** 
 * @typedef {Object} CheckSource
 * @property {PTUActor} actor
 * @property {PTUItem} item
 * @property {PTUTokenDocument} token
 * @property {Set<string>} options
 */

/**
 * @callback CheckCallback
 * @param {Object} rolls
 * @param {TargetObjects[]} targets
 * @param {Object} msg
 * @param {Event} event
 */

/**
 * @typedef {Object} TargetContext
 * @property {PTUActor} actor The actor that is the target of the check
 * @property {PTUTokenDocument} token The token that is the target of the check
 * @property {number} distance The distance between the origin and the target
 * @property {Set<string>} options Roll options for this check against this target
 */

/**
 * @typedef {Object} DcCollection
 * @property {number} base The base difficulty class of the check
 * @property {number[]} baseCritRange The critical range of the check against the base difficulty class
 * @property {Map<string, TargetDC>} targets The difficulty class of the check against each target
 */

/**
 * @typedef {Object} TargetDC
 * @property {string} slug The slug of the difficulty class of the check against this target
 * @property {Object} uuid the UUID of the actor that is the target of the check
 * @property {number} value The difficulty class of the check against this target
 * @property {number[]} critRange The critical range of the check against this target
 */

export { PTUDiceCheck, PTUCheck, eventToRollParams }