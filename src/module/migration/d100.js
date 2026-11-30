/**
 * Epopee: moving the last d20 values of the data to the d100 (schema 0.116).
 *
 * Accuracy is rolled on a d100 since the start of Pokémon Épopée, but some data still
 * read like the d20 of PTR:
 *
 * - ApplyEffect thresholds ("Burns on 18+" -> `range: 18`) were compared with the d100,
 *   so they almost always passed;
 * - crit range bonuses were d20 faces (+2 for "Critical Hit on 18+"), which the code
 *   multiplied by 5;
 * - effect range bonuses, moves' AC 1-9 and an actor's own crit / effect range bonus.
 *
 * A threshold or an AC `t` becomes `5 t - 5` (18 -> 85, AC 2 -> 5). A bonus `b` becomes
 * `5 b` (crit range +2 -> +10, crit on 85+).
 *
 * Pure module - no Foundry - so that the pack tools (scripts/pack-tools) and
 * Migration116 apply exactly the same conversion.
 */

const D100_SCHEMA_VERSION = 0.116;

/** d20 threshold / AC -> d100. */
function thresholdToD100(value) {
    return 5 * value - 5;
}

/** Already on the d100 though under 5 (crit range +5 = one d20 face): left alone. */
const D100_CRIT_FIVE = new Set([
    "eJVB4rtFCpUrukL2" // Ordre : Puissance
]);
/** A crit range of 5 that is still a d20 value: "Critical Hit on 15+". */
const D20_CRIT_FIVE = new Set([
    "mZiBrLEtR00cLTdz", // G-Max Chi-Strike
    "g-max-chi-strike"
]);
/** Ordre : Résilience raised PTR's three evasions, which Épopée does not roll. */
const ORDRE_RESILIENCE = "SgiJbGy3r8sNvZOt";

function asNumber(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value === "string" && /^\s*-?\d+(?:\.\d+)?\s*$/.test(value)) return Number(value);
    return null;
}

/** Same type as before: "18" stays a string, 18 a number. */
function sameType(original, value) {
    return typeof original === "string" ? String(value) : value;
}

function selectorsOf(rule) {
    const selectors = rule.selectors ?? rule.selector ?? [];
    return Array.isArray(selectors) ? selectors : [selectors];
}

function identityOf(source) {
    const sourceId = source?.flags?.core?.sourceId ?? source?._stats?.compendiumSource ?? "";
    const id = String(sourceId).split(".").at(-1) || source?._id || "";
    return { id, ownId: source?._id ?? "", slug: source?.system?.slug ?? "" };
}

function isOne(identity, set) {
    return set.has(identity.id) || set.has(identity.ownId) || set.has(identity.slug);
}

/**
 * Convert one crit range bonus. d20 values are the faces 1-4 and the "always crits" 20;
 * 5 and 10 are already d100 (Ordre : Puissance, Tranche, Effet : Motivé), except
 * G-Max Chi-Strike's "15+".
 */
function critToD100(value, identity) {
    const abs = Math.abs(value);
    if (abs === 0) return value;
    if (abs <= 4 || abs === 20) return value * 5;
    if (abs === 5 && isOne(identity, D20_CRIT_FIVE) && !isOne(identity, D100_CRIT_FIVE)) return value * 5;
    return value;
}

/** Effect range bonuses: +1 to +4 are d20 values; 5 (Ordre : Puissance) is already d100. */
function effectRangeToD100(value) {
    return Math.abs(value) >= 1 && Math.abs(value) <= 4 ? value * 5 : value;
}

/**
 * Convert an item source in place.
 *
 * @param {object} source item source (or a compendium JSON document)
 * @returns {{path: string, from: unknown, to: unknown, why: string}[]} what changed
 */
function convertItemToD100(source) {
    const changes = [];
    const system = source?.system;
    if (!system) return changes;
    const identity = identityOf(source);

    if (source.type === "move") {
        const ac = asNumber(system.ac);
        if (ac !== null && Number.isInteger(ac) && ac >= 1 && ac <= 9) {
            const to = sameType(system.ac, thresholdToD100(ac));
            changes.push({ path: "system.ac", from: system.ac, to, why: "ac" });
            system.ac = to;
        }
    }

    const rules = Array.isArray(system.rules) ? system.rules : [];
    rules.forEach((rule, index) => {
        if (!rule || typeof rule !== "object") return;
        const at = `system.rules.${index}`;

        if (rule.key === "ApplyEffect") {
            const range = asNumber(rule.range);
            if (range !== null && Number.isInteger(range) && range >= 2 && range <= 20) {
                const to = sameType(rule.range, thresholdToD100(range));
                changes.push({ path: `${at}.range`, from: rule.range, to, why: "threshold" });
                rule.range = to;
            }
            return;
        }

        const value = asNumber(rule.value);
        if (value === null) return;

        const isCrit = (rule.key === "FlatModifier" && selectorsOf(rule).some((s) => /crit-range$/.test(String(s))))
            || (rule.key === "ActiveEffectLike" && /^system\.modifiers\.critRange\./.test(String(rule.path ?? "")));
        const isEffectRange = (rule.key === "FlatModifier" && selectorsOf(rule).some((s) => /effect-range$/.test(String(s))))
            || (rule.key === "ActiveEffectLike" && /^system\.modifiers\.effectRange\./.test(String(rule.path ?? "")));

        const converted = isCrit ? critToD100(value, identity) : isEffectRange ? effectRangeToD100(value) : value;
        if (converted !== value) {
            const to = sameType(rule.value, converted);
            changes.push({ path: `${at}.value`, from: rule.value, to, why: isCrit ? "crit-range" : "effect-range" });
            rule.value = to;
        }
    });

    // Ordre : Résilience: +5 to the Évasion (ÉVA) Épopée rolls, not to PTR's evasions.
    if (isOne(identity, new Set([ORDRE_RESILIENCE]))) {
        const evasionRule = (r) => r?.key === "ActiveEffectLike" && /^system\.modifiers\.evasion\.(physical|special|speed)\.mod$/.test(String(r.path ?? ""));
        const old = rules.filter(evasionRule);
        if (old.length > 0) {
            const first = rules.indexOf(old[0]);
            const replacement = { ...old[0], path: "system.secondaryStats.esquive.mod.mod", value: 5 };
            system.rules = rules.filter((r) => !evasionRule(r));
            system.rules.splice(first, 0, replacement);
            changes.push({ path: "system.rules", from: old.map((r) => r.path), to: replacement.path, why: "esquive" });
        }
    }

    return changes;
}

/**
 * An actor's own crit / effect range bonus, typed on the sheet.
 * @param {object} source actor source
 */
function convertActorToD100(source) {
    const changes = [];
    const modifiers = source?.system?.modifiers;
    if (!modifiers) return changes;
    for (const [key, convert] of [["critRange", (v) => critToD100(v, {})], ["effectRange", effectRangeToD100]]) {
        const value = asNumber(modifiers[key]?.value);
        if (value === null) continue;
        const to = convert(value);
        if (to !== value) {
            changes.push({ path: `system.modifiers.${key}.value`, from: modifiers[key].value, to, why: key });
            modifiers[key].value = sameType(modifiers[key].value, to);
        }
    }
    return changes;
}

/**
 * Epopee (schema 0.117): PTR's three evasions -> the one Évasion (ÉVA) of Épopée.
 *
 * The d100 accuracy check only reads `system.secondaryStats.esquive` (base + mod + stages)
 * and the "evasion" FlatModifiers; PTR's Physical / Special / Speed Evasion modifiers
 * were left on the sheet and changed nothing. An effect that raised several of them now
 * raises the Évasion (ÉVA) once, by the highest of the values it applied - not by their
 * sum - and on the d100: +1 becomes +5 (a d20 face). 5 and more are already d100 values
 * (Focus (Evasion)).
 */
const ESQUIVE_SCHEMA_VERSION = 0.117;
const ESQUIVE_PATH = "system.secondaryStats.esquive.mod.mod";
const PTR_EVASION_PATH = /^system\.modifiers\.evasion\.(physical|special|speed)\.mod$/;

/** A d20 evasion bonus -> d100 points: +-1..4 x5, larger values left alone. */
function evasionToD100(value) {
    return Math.abs(value) >= 1 && Math.abs(value) <= 4 ? value * 5 : value;
}

function isPtrEvasionRule(rule) {
    return !!rule && typeof rule === "object" && rule.key === "ActiveEffectLike" && PTR_EVASION_PATH.test(String(rule.path ?? ""));
}

/** Rules that apply together: same predicate, phase and priority. */
function evasionGroupKey(rule) {
    const predicate = rule.predicate === undefined || rule.predicate === null ? [] : rule.predicate;
    return JSON.stringify([predicate, rule.phase ?? "applyAEs", rule.priority ?? null]);
}

/**
 * Convert an item source in place.
 *
 * @param {object} source item source (or a compendium JSON document)
 * @returns {{path: string, from: unknown, to: unknown, why: string}[]} what changed
 */
function convertItemEvasionToEsquive(source) {
    const changes = [];
    const system = source?.system;
    const rules = Array.isArray(system?.rules) ? system.rules : null;
    if (!rules || !rules.some(isPtrEvasionRule)) return changes;

    /** @type {Map<string, {first: object, values: number[]}>} */
    const groups = new Map();
    const kept = [];
    for (const rule of rules) {
        if (!isPtrEvasionRule(rule)) continue;
        const raw = asNumber(rule.value);
        const mode = rule.mode ?? "add";
        // Only "add" / "subtract" of a number can be read as a bonus; anything else
        // (a formula, an override) is left for a person to look at.
        if (raw === null || !["add", "subtract"].includes(mode)) {
            kept.push(rule);
            continue;
        }
        const signed = mode === "subtract" ? -raw : raw;
        const key = evasionGroupKey(rule);
        const group = groups.get(key) ?? { first: rule, values: [] };
        group.values.push(signed);
        groups.set(key, group);
    }

    const replacements = new Map();
    for (const { first, values } of groups.values()) {
        const best = Math.max(...values);
        const value = evasionToD100(best);
        const replacement = { ...first, path: ESQUIVE_PATH, mode: "add", value };
        replacements.set(first, replacement);
        changes.push({ path: "system.rules", from: values, to: value, why: "esquive" });
    }

    system.rules = rules.flatMap((rule) => {
        if (!isPtrEvasionRule(rule) || kept.includes(rule)) return [rule];
        return replacements.has(rule) ? [replacements.get(rule)] : [];
    });
    return changes;
}

/**
 * The evasion modifiers typed on an actor's sheet: the highest of the three, on the d100,
 * moves to the Évasion (ÉVA) modifier; the three are cleared.
 * @param {object} source actor source
 */
function convertActorEvasionToEsquive(source) {
    const changes = [];
    const evasion = source?.system?.modifiers?.evasion;
    if (!evasion || typeof evasion !== "object") return changes;
    const values = ["physical", "special", "speed"]
        .map((key) => asNumber(evasion[key]?.value))
        .filter((value) => value !== null && value !== 0);
    if (values.length === 0) return changes;

    const value = evasionToD100(Math.max(...values));
    const esquive = (source.system.secondaryStats ??= {}).esquive ??= { value: 0, mod: { value: 0, mod: 0 }, stage: { value: 0, mod: 0 } };
    esquive.mod ??= { value: 0, mod: 0 };
    const before = asNumber(esquive.mod.value) ?? 0;
    esquive.mod.value = before + value;
    for (const key of ["physical", "special", "speed"]) {
        if (evasion[key] && typeof evasion[key] === "object") evasion[key].value = 0;
    }
    changes.push({ path: "system.secondaryStats.esquive.mod.value", from: before, to: esquive.mod.value, why: "esquive" });
    return changes;
}

export {
    D100_SCHEMA_VERSION,
    ESQUIVE_SCHEMA_VERSION,
    ESQUIVE_PATH,
    thresholdToD100,
    critToD100,
    effectRangeToD100,
    evasionToD100,
    convertItemToD100,
    convertActorToD100,
    convertItemEvasionToEsquive,
    convertActorEvasionToEsquive
};
