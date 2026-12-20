/**
 * Epopee: which evolution stages a Pokémon can reach (PTR 4.5.0 6764dbe4a, 7225dd37d, 9a8b65fac,
 * reworked so as not to replace Épopée's data).
 *
 * A stage of `species.system.evolutions` keeps what Épopée already set: `level` (the levels of the
 * `pe-evolutions` lot) and `other.restrictions` ("Male" / "Female", or free text the GM reads).
 * PTR moved all of this into a predicate; here the predicate is ADDED on top, optional:
 * `stage.predicate`, any predicate of the system (`self:level:30+`, `self:gender:female`,
 * `item:pierre-lune`, `party:species:<slug>`, `{"or": [...]}`...). An empty or missing one changes
 * nothing.
 *
 * Two readers:
 *  - the generator knows only the level and the gender of the Pokémon it makes: it reads the
 *    predicate statements about those and ignores the rest (an item or a party condition does not
 *    stop a wild Pokémon from being generated evolved, as before);
 *  - the level-up window tests the whole predicate against the Pokémon's roll options at its new
 *    level, plus the species of its party.
 *
 * Pure except `evolutionRollOptions` (reads the actor and the world).
 */
import { PTUPredicate } from "../../system/predication.js";

const localized = (key, fallback) => globalThis.game?.i18n?.localize?.(key) ?? fallback;

/**
 * "Mâle" / "Male" / "Femelle" / "Female" (or the genders of the current language) ->
 * "male" | "female" | "genderless".
 */
export function genderKey(gender, { male = localized("PTU.Male", "Male"), female = localized("PTU.Female", "Female") } = {}) {
    const text = String(gender ?? "").trim().toLowerCase();
    if (!text) return "genderless";
    if (text === String(female).toLowerCase() || text === "female" || text === "femelle") return "female";
    if (text === String(male).toLowerCase() || text === "male" || text === "mâle") return "male";
    return "genderless";
}

/** The stage's predicate, as an array (a single statement or nothing gives one or none). */
export function stagePredicate(stage) {
    const predicate = stage?.predicate;
    if (Array.isArray(predicate)) return predicate;
    if (predicate && (typeof predicate === "string" || typeof predicate === "object")) return [predicate];
    return [];
}

/** The level a stage needs: Épopée's `level`, or the highest `self:level:N+` of its predicate. */
export function stageLevel(stage) {
    const level = Number(stage?.level);
    let best = Number.isFinite(level) && level > 0 ? level : 0;
    for (const statement of stagePredicate(stage)) {
        const match = typeof statement === "string" ? /^self:level:(\d+)\+$/.exec(statement) : null;
        if (match) best = Math.max(best, Number(match[1]));
    }
    return best;
}

/** True when a legacy "Male" / "Female" restriction rules this Pokémon out. */
export function restrictedByGender(stage, gender) {
    const key = genderKey(gender);
    for (const restriction of stage?.other?.restrictions ?? []) {
        const wanted = String(restriction ?? "").trim().toLowerCase();
        if ((wanted === "male" || wanted === "female") && gender && key !== wanted) return true;
    }
    return false;
}

/**
 * Statements the generator can judge, kept; any other statement is dropped (so it counts as met).
 * Compounds keep only their judgeable parts; an empty compound is dropped.
 */
function generatorStatements(predicate) {
    const judgeable = (s) => typeof s === "string" && (s.startsWith("self:level:") || s.startsWith("self:gender:"));
    const out = [];
    for (const statement of predicate) {
        if (typeof statement === "string") {
            if (judgeable(statement)) out.push(statement);
            continue;
        }
        if (statement && typeof statement === "object") {
            const [op, value] = Object.entries(statement)[0] ?? [];
            if (["and", "or", "nor", "nand"].includes(op) && Array.isArray(value)) {
                const kept = generatorStatements(value);
                if (kept.length) out.push({ [op]: kept });
            }
            else if (op === "not") {
                const kept = generatorStatements([value]);
                if (kept.length) out.push({ not: kept[0] });
            }
        }
    }
    return out;
}

/**
 * Can a generated Pokémon of this level and gender be at this stage?
 * @param {object} stage
 * @param {{level: number, gender?: string}} pokemon
 */
export function canGenerateAt(stage, { level, gender }) {
    if (restrictedByGender(stage, gender)) return false;
    if (Number(stage?.level) > level) return false;
    const predicate = generatorStatements(stagePredicate(stage));
    if (!predicate.length) return true;
    const options = new Set([`self:level:${level}`, `self:gender:${genderKey(gender)}`]);
    return new PTUPredicate(predicate).test(options);
}

/**
 * Can this Pokémon evolve into this stage at its new level?
 * @param {object} stage
 * @param {{level: number, gender?: string, options: Set<string>|string[]}} context the roll options
 *        from evolutionRollOptions
 */
export function canEvolveInto(stage, { level, gender, options }) {
    if (restrictedByGender(stage, gender)) return false;
    if (Number(stage?.level) > level) return false;
    const predicate = stagePredicate(stage);
    if (!predicate.length) return true;
    return new PTUPredicate(predicate).test(options instanceof Set ? options : new Set(options ?? []));
}

/**
 * Readable requirements of a predicate, for the species sheet and the level-up window
 * ("niv. 30+", "Femelle", "objet : pierre-lune", "avec <espèce> dans l'équipe").
 * @param {unknown[]} predicate
 * @param {(key: string, data?: object) => string} format i18n
 */
export function describePredicate(predicate, format) {
    const parts = [];
    for (const statement of predicate) {
        if (typeof statement !== "string") {
            parts.push(format("PTU.Epopee.Evolution.Complex"));
            continue;
        }
        let match;
        if ((match = /^self:level:(\d+)\+$/.exec(statement))) parts.push(format("PTU.Epopee.Evolution.Level", { level: match[1] }));
        else if ((match = /^self:gender:(\w+)$/.exec(statement))) parts.push(format(`PTU.Epopee.Evolution.Gender.${match[1]}`));
        else if ((match = /^item:(.+)$/.exec(statement))) parts.push(format("PTU.Epopee.Evolution.Item", { item: match[1] }));
        else if ((match = /^party:species:(.+)$/.exec(statement))) parts.push(format("PTU.Epopee.Evolution.Party", { species: match[1] }));
        else parts.push(statement);
    }
    return parts;
}

/**
 * The options an evolution predicate is tested against: the Pokémon's own (at its NEW level),
 * its gender, and one `party:species:<slug>` per other Pokémon of its Trainer's party.
 * Built on demand, never during data preparation (walking the party costs).
 * @param {object} pokemon a PTUPokemonActor
 * @param {number} level the level it is reaching
 */
export function evolutionRollOptions(pokemon, level) {
    const options = new Set((pokemon.getRollOptions?.(["evolution"]) ?? []).filter((o) => !o.startsWith("self:level:")));
    options.add(`self:level:${level}`);
    options.add(`self:gender:${genderKey(pokemon.system?.gender)}`);
    const trainer = pokemon.partyTrainer;
    if (trainer) {
        for (const member of game.actors.filter((a) => a.type === "pokemon" && a !== pokemon)) {
            if (member.partyTrainer?.id !== trainer.id) continue;
            const slug = member.species?.slug ?? member.species?.system?.slug;
            if (slug) options.add(`party:species:${slug}`);
        }
    }
    return options;
}
