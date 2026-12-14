/**
 * Epopee: what the sheet shows of a move - its tags, and, on the Damage Base and PRÉ tags,
 * the roll as it would be made now, with where each part of it comes from.
 *
 * The figures come from the checks themselves (PTUAttackCheck, PTUDamageCheck), prepared
 * without a target and never rolled: the preview cannot drift from the real rolls.
 */
import { PTUAttackCheck } from "../../system/check/attack.js";
import { PTUDamageCheck } from "../../system/check/damage.js";
import { PTUModifier } from "../../actor/modifiers.js";
import { combatStages, statForFormula } from "../../combat-math/actor.js";
import { mdsTerm } from "../../combat-math/formula.js";
import { ACCURACY_DIE, critFaces } from "../../combat-math/config.js";
import { secondaryStages } from "../../stats/secondary.js";
import { usageState } from "../../usage/frequency.js";
import { localize } from "../../i18n.js";
import { moveAc } from "./accuracy.js";
import { PRECISION_ABBR, tagLabel, typeLabel, categoryLabel, frequencyLabel } from "./labels.js";
import { tagHelp, frequencyHelp, typeHelp, categoryHelp, dbHelp, accuracyHelp } from "./tag-help.js";
import { combineTones, diceRange, isSpecificSource, joinFormula, loggedChanges, needsTarget, signed } from "./breakdown.js";

const t = (key, data) => localize(`PTU.Epopee.Preview.${key}`, data);

const row = (label, value, tone = null, sub = []) => ({ label, value, tone, sub });
const toneOf = (modifier, value = modifier.modifier) =>
    Number(value) > 0 ? (isSpecificSource(modifier) ? "kind" : "all") : null;
const rangeText = ({ min, max }) => (min === max ? `${min}` : `${min} – ${max}`);
/** A line of the short view: "[×5 :] formula [= result]", the result being its min – max. */
const summary = (formula, result = null, label = null) => ({ formula, result, label });

/** What rules added under a path, as sub-lines of the row holding that value. */
function changeRows(actor, test, { included = true, colored = true } = {}) {
    return loggedChanges(actor.system.changes, test).map(({ source, value }) => row(
        included ? t("Including", { source }) : source,
        signed(value),
        colored && value > 0 ? "all" : null
    ));
}

/**
 * Where the MdS of a stat come from: the rules that added some, then the sheet (typed by
 * hand, or set in play).
 */
function stageRows(actor, path, total) {
    const stage = foundry.utils.getProperty(actor, path) ?? {};
    const logged = loggedChanges(actor.system.changes, (p) => p === `${path}.mod` || p === `${path}.value`);
    const rows = logged.map(({ source, value }) => row(source, signed(value), value > 0 ? "all" : null));
    const rest = (Number(stage.value) || 0) + (Number(stage.mod) || 0) - logged.reduce((a, b) => a + b.value, 0);
    if (rest) rows.push(row(t("SheetStages"), signed(rest), rest > 0 ? "all" : null));
    // More than six MdS do not count.
    const raw = (Number(stage.value) || 0) + (Number(stage.mod) || 0);
    if (raw !== total) rows.push(row(t("StageCap"), signed(total - raw)));
    return rows;
}

/**
 * Modifiers that are not counted in the preview but may be at the roll: the ones ticked by
 * hand, and those that depend on the target.
 */
function pending(modifiers, toggled) {
    const rows = [];
    for (const modifier of modifiers) {
        if (!modifier.ignored) continue;
        // Options of the roll dialog are listed once, with their own wording.
        const predicate = JSON.stringify([...(modifier.predicate ?? [])]);
        if ([...toggled].some((option) => predicate.includes(`"${option}"`))) continue;
        const why = modifier.manual ? t("ToTick") : needsTarget(modifier) ? t("PerTarget") : null;
        if (!why) continue;
        const value = modifier.variable ? "+?" : typeof modifier.modifier === "number" ? signed(modifier.modifier) : modifier.modifier;
        rows.push(row(`${modifier.label} (${why})`, value));
    }
    return rows;
}

function newCheck(cls, { actor, move, selectors, options }) {
    const check = new cls({
        source: { actor, item: move, token: null, options: new Set(options) },
        targets: [],
        selectors,
        event: null,
        outcomes: {}
    });
    check.targetOptions = new Set(check.options);
    check.prepareModifiers();
    check.prepareStatistic();
    return check;
}

/* -------------------------------------------- */
/*  Accuracy                                    */
/* -------------------------------------------- */

function accuracyPreview(action, actor, move, ac) {
    const check = newCheck(PTUAttackCheck, { actor, move, selectors: action.domains, options: action.rollOptions });
    const toggles = check.collectToggles().filter((toggle) => !toggle.checked);
    const toggled = new Set(toggles.map((toggle) => toggle.option));
    const extra = {
        options: toggles.map((toggle) => row(toggle.label, "")),
        conditional: pending(check.statistic.modifiers, toggled)
    };

    if (check.statistic.totalModifier === Infinity) {
        return { tone: null, tip: { title: t("AccuracyTitle", { move: move.name }), lines: [summary(t("CannotMiss"))], sections: [], estimates: [], ...extra, conditional: [] } };
    }

    const rows = [];
    const tones = [];
    for (const modifier of check.statistic.modifiers) {
        if (!modifier.enabled || !modifier.modifier) continue;
        const tone = toneOf(modifier);
        if (tone) tones.push(tone);
        let sub = [];
        if (modifier.slug === "precision") {
            const entry = actor.system.secondaryStats?.precision;
            const sheet = (Number(entry?.value) || 0) + (Number(entry?.mod?.value) || 0);
            sub = changeRows(actor, (p) => p.startsWith("system.secondaryStats.precision.") && !p.includes(".stage."));
            if (sub.length && sheet) sub.unshift(row(t("Including", { source: t("Sheet") }), signed(sheet)));
        }
        if (modifier.slug === "accuracy-bonus") sub = changeRows(actor, (p) => p.startsWith("system.modifiers.acBonus."));
        rows.push(row(modifier.slug === "precision" ? t("PrecisionStat") : modifier.label, signed(modifier.modifier), tone, sub));
    }

    const level = actor.system.level?.current ?? 1;
    const stages = secondaryStages(actor, "precision");
    const dice = mdsTerm(level, stages);
    if (dice.sign !== 0) {
        if (dice.sign > 0) tones.push("all");
        rows.push(row(t("Stages", { stat: localize("PTU.Epopee.Precision"), stages: signed(stages) }), dice.formula,
            dice.sign > 0 ? "all" : null, stageRows(actor, "system.secondaryStats.precision.stage", stages)));
    }

    const flat = check.statistic.totalModifier;
    const formula = joinFormula(`1d${ACCURACY_DIE}`, [dice.formula], flat);
    // The MdS dice weigh as their average: -10 with +1d4 is still a penalty.
    const average = flat + (dice.sign ? dice.sign * (diceRange(dice.dice).min + diceRange(dice.dice).max) / 2 : 0);

    const threshold = critFaces(check.critMod)[0];
    const critRows = check.critRangeModifiers
        .filter((modifier) => !modifier.ignored && modifier.modifier)
        .map((modifier) => row(modifier.label, signed(modifier.modifier), toneOf(modifier)));

    return {
        tone: average > 0 ? combineTones(tones) : null,
        tip: {
            title: t("AccuracyTitle", { move: move.name }),
            lines: [summary(formula, rangeText(diceRange(formula)))],
            note: t("Against", { abbr: PRECISION_ABBR, ac }),
            sections: [
                { title: t("RollBonus"), rows: rows.length ? rows : [row(t("None"), "")] },
                { title: t("Crit", { threshold }), rows: critRows }
            ],
            estimates: [row(t("Total"), rangeText(diceRange(formula)))],
            foot: t("AccuracyFoot"),
            ...extra
        }
    };
}

/* -------------------------------------------- */
/*  Damage                                      */
/* -------------------------------------------- */

/** The Damage Base modifiers that count: the best of each stack key, as prepareStatistic does. */
function countedDamageBase(modifiers) {
    const best = new Map();
    for (const modifier of modifiers) {
        if (modifier.ignored) continue;
        const key = modifier.stackKey ?? modifier.slug;
        if (!best.has(key) || modifier.modifier > best.get(key).modifier) best.set(key, modifier);
    }
    return [...best.values()];
}

const dbDice = (db) => CONFIG.PTU.data.dbData[db] ?? null;

/** "2d6+8" -> ["2d6", 8] */
function splitDb(dice) {
    const [, head, tail] = /(\d+d\d+)(.*)/.exec(dice);
    return [head, diceFlat(tail)];
}
const diceFlat = (tail) => (tail.replace(/\s+/g, "").match(/[+-]\d+/g) ?? []).reduce((a, b) => a + Number(b), 0);

function damagePreview(action, actor, move) {
    const domains = action.domains.map((selector) => selector.replace("attack", "damage"));
    const check = newCheck(PTUDamageCheck, { actor, move, selectors: domains, options: action.rollOptions });
    const struggle = !!move.system.isStruggle;
    const maxHits = struggle ? 1 : move.maxHits ?? 1;

    const attackCheck = newCheck(PTUAttackCheck, { actor, move, selectors: action.domains, options: action.rollOptions });
    const toggles = attackCheck.collectToggles().filter((toggle) => !toggle.checked);
    const toggled = new Set(toggles.map((toggle) => toggle.option));

    const printed = move.damageBase.preStab;
    const db = check.damageBase;
    const sections = [];
    const tones = [];

    // Damage Base
    if (!struggle) {
        const rows = countedDamageBase(check.damageBaseModifiers).map((modifier) => {
            if (modifier.slug === "damage-base") return row(t("PrintedDb"), `${modifier.modifier}`);
            const tone = toneOf(modifier);
            if (tone) tones.push(tone);
            return row(modifier.label, signed(modifier.modifier), tone);
        });
        sections.push({
            title: t("DamageBase", { db }),
            value: dbDice(db) ?? localize("PTU.Epopee.Frequency.InvalidDb"),
            tone: db > printed ? combineTones(tones) : null,
            rows
        });
    }

    // The flat part, as PTUDamageCheck#execute adds it up: the Damage Base's own bonus
    // first, then everything else.
    const dice = struggle ? "1d20" : dbDice(db);
    if (!dice) {
        return { db, tone: null, tip: { title: t("DamageTitle", { move: move.name }), lines: [summary(localize("PTU.Epopee.Frequency.InvalidDb"))], sections, estimates: [], options: [], conditional: [] } };
    }

    const [head, dbFlat] = splitDb(dice);

    const flatRows = [];
    if (!struggle) flatRows.push(row(t("DbBonus", { db }), signed(dbFlat)));
    for (const modifier of check.statistic.modifiers) {
        if (!modifier.enabled) continue;
        let tone = null;
        let sub = [];
        const attackStat = /^(physical|special)-damage$/.exec(modifier.slug);
        const bonusStat = /^(physical|special)-damage-bonus$/.exec(modifier.slug);
        if (attackStat) {
            const stat = attackStat[1] === "physical" ? "atk" : "spatk";
            sub = changeRows(actor, (p) => p.startsWith(`system.stats.${stat}.`) && !p.includes(".stage."), { colored: false });
        } else if (bonusStat) {
            sub = changeRows(actor, (p) => p.startsWith(`system.modifiers.damageBonus.${bonusStat[1]}.`));
        } else if (!modifier.modifier) {
            continue;
        }
        if (!attackStat && !["epopee-stab", "attack-overwrite"].includes(modifier.slug)) tone = toneOf(modifier);
        flatRows.push(row(modifier.label, signed(modifier.modifier), tone, sub));
    }
    sections.push({ title: t("Flat"), rows: flatRows });

    // Dice added to the Damage Base's: MdS, abilities...
    const parts = check.diceModifierParts();
    const diceRows = Object.entries(parts).map(([slug, value]) => {
        const modifier = check.diceModifiers.find((m) => !m.ignored && m.slug === slug);
        const stat = /^epopee-mds-(atk|spatk)$/.exec(slug)?.[1];
        const positive = !String(value).trim().startsWith("-");
        const tone = positive ? (stat || !(modifier instanceof PTUModifier) || !isSpecificSource(modifier) ? "all" : "kind") : null;
        const sub = stat ? stageRows(actor, `system.stats.${stat}.stage`, combatStages(actor, stat)) : [];
        const shown = String(value).trim();
        return row(modifier?.label ?? slug, /^[+-]/.test(shown) ? shown : `+${shown}`, tone, sub);
    });
    if (diceRows.length) sections.push({ title: t("Dice"), rows: diceRows });

    // What is rolled, its bounds, and the same on a Critical Hit: the Damage Base's dice
    // and bonus doubled, everything else once.
    check.statistic.delete("damage-base-modifier");
    check.statistic.push(new PTUModifier({
        slug: "damage-base-modifier",
        label: localize("PTU.Epopee.Modifiers.DamageBaseModifier"),
        modifier: dbFlat
    }));
    const flat = check.statistic.totalModifier;
    const formula = joinFormula(head, Object.values(parts), flat);
    const crit = joinFormula(`${head}+${head}`, Object.values(parts), flat + dbFlat);
    const bounds = (dice) => {
        const { min, max } = diceRange(dice);
        return { min: Math.max(0, min), max: Math.max(0, max) };
    };

    const estimates = [
        row(t("Damage"), rangeText(bounds(formula))),
        row(t("CritDamage"), rangeText(bounds(crit)))
    ];
    // A multi-strike move rolls this once per hit: from one hit to all of them.
    if (maxHits > 1) {
        const { min, max } = bounds(formula);
        estimates.push(row(t("AllHits", { max: maxHits }), rangeText({ min, max: max * maxHits })));
    }

    return {
        db,
        tone: db > printed ? combineTones(tones) : null,
        tip: {
            title: t("DamageTitle", { move: move.name }),
            lines: [summary(formula, rangeText(bounds(formula)))],
            note: maxHits > 1 ? t("MultiStrike", { max: maxHits }) : null,
            sections,
            estimates,
            foot: t("DamageFoot"),
            options: toggles.map((toggle) => row(toggle.label, "")),
            conditional: pending([...check.damageBaseModifiers, ...check.statistic.modifiers, ...check.diceModifiers.filter((m) => m instanceof PTUModifier)], toggled)
        }
    };
}

/* -------------------------------------------- */
/*  View                                        */
/* -------------------------------------------- */

function frequencyTag(move) {
    const frequency = move.system.frequency;
    if (!frequency) return null;
    const state = usageState(frequency, move.system.uses?.spent ?? 0);
    const full = frequencyLabel(frequency);
    let label = full;
    // A counted frequency shows the uses left: "Scène 1/2", "1/tour (1/1)".
    if (!state.unlimited && state.period !== "eot") {
        const left = `${state.remaining}/${state.max}`;
        const name = frequencyLabel(frequency.split(" - ")[0], { count: false });
        label = /^\d/.test(name) ? `${name} (${left})` : `${name} ${left}`;
    }
    // Uses are only counted on a move somebody owns.
    const help = frequencyHelp(frequency, move.actor ? move.system.uses?.spent ?? 0 : null);
    return { label, help: help ?? full, unlimited: state.unlimited, exhausted: state.exhausted };
}

function preview(kind, build) {
    try {
        return build();
    } catch (error) {
        console.warn(`PE | ${kind} preview failed`, error);
        return null;
    }
}

/**
 * Everything the tags of a move show (partials/move-tags.hbs).
 * @param {PTUMove} move
 */
function moveView(move) {
    if (!move?.system) return null;
    const actor = move.actor;
    const action = actor?.system?.attacks?.get(move.id ?? move.realId) ?? actor?.system?.attacks?.get(move.realId) ?? null;
    const { type, category, range, keywords, ac } = move.system;

    let damage = null;
    if (move.damageBase) {
        const printed = move.damageBase.preStab;
        damage = action && printed >= 1 ? preview("Damage", () => damagePreview(action, actor, move)) : null;
        damage = { db: damage?.db ?? printed, tone: damage?.tone ?? null, tip: damage?.tip ?? null };
        // Without a roll preview (no owner), the tag still says what it is.
        if (!damage.tip) damage.help = dbHelp(damage.db);
    }

    let accuracy = null;
    if (ac && ac !== "--") {
        const value = moveAc(ac);
        accuracy = action && value !== null ? preview("Accuracy", () => accuracyPreview(action, actor, move, value)) : null;
        accuracy = { abbr: PRECISION_ABBR, ac, tone: accuracy?.tone ?? null, tip: accuracy?.tip ?? null };
        if (!accuracy.tip) accuracy.help = accuracyHelp(ac);
    }

    return {
        frequency: frequencyTag(move),
        type: type ? { img: type, label: typeLabel(type), help: typeHelp(type) } : null,
        category: category ? { img: category, label: categoryLabel(category), help: categoryHelp(category) } : null,
        damage,
        accuracy,
        ranges: String(range ?? "").split(",").map((r) => r.trim()).filter(Boolean)
            .map((r) => ({ label: tagLabel(r), help: tagHelp(r) })),
        // By label: an old copy written "Sharp" and "Slice" shows one "Slice".
        keywords: [...new Map(Array.from(keywords ?? []).map((k) => [tagLabel(k), { label: tagLabel(k), help: tagHelp(k) }])).values()]
    };
}

export { moveView, accuracyPreview, damagePreview };
