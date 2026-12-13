/**
 * Epopee: the Capacities that come from a Class Trait are listed apart on the sheets, under
 * "Capacités de <Classe>".
 *
 * The Class is read, in this order:
 *  1. from what granted the move (`flags.pe.grantedBy`), following the chain up to a Trait
 *     that has a Class - which also covers real Capacities a Trait teaches (Bluff,
 *     Choc Mental...) without marking the compendium entry everyone shares;
 *  2. from `flags.pe.traitClass`, carried by the Capacities that only exist for a Trait, so
 *     one dropped by hand on a sheet is still listed where it belongs.
 */
import { stripTraitNumber } from "../item/feat/numbering.js";

/**
 * "Capacités d'Intello", "d'Éleveur", but "de Ranger". The few Class-like words with an
 * aspirated h keep "de" (de Héros).
 */
function needsElision(name) {
    const bare = String(name ?? "").trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    if (/^(?:heros\b|hors-|harceleur|harpiste|hussard|hallebardier|hurleur)/.test(bare)) return false;
    return /^[aeiouhœæ]/.test(bare);
}

/**
 * @param {object} move                  a move (document or plain data)
 * @param {(id: string) => object} getItem  an item of the same actor, by id
 * @returns {string|null} the Class name, or null for an ordinary Capacity
 */
function traitClassOf(move, getItem) {
    const seen = new Set();
    let current = move;
    while (current) {
        const id = current.flags?.pe?.grantedBy?.id;
        if (!id || seen.has(id)) break;
        seen.add(id);

        const granter = getItem(id);
        if (granter?.type === "feat") {
            if (granter.system?.class) return String(granter.system.class);
            if (granter.isClass) return stripTraitNumber(granter.name);
        }
        current = granter;
    }
    return move?.flags?.pe?.traitClass || null;
}

/**
 * Split moves into the ordinary ones and one group per Class, keeping their order.
 *
 * @returns {{ordinary: object[], groups: {name: string, titleKey: string, moves: object[]}[]}}
 */
function splitClassMoves(moves, getItem) {
    const ordinary = [];
    const byClass = new Map();
    for (const move of moves) {
        const name = traitClassOf(move, getItem);
        if (!name) {
            ordinary.push(move);
            continue;
        }
        if (!byClass.has(name)) byClass.set(name, []);
        byClass.get(name).push(move);
    }
    const groups = [...byClass]
        .map(([name, list]) => ({
            name,
            titleKey: `PTU.Epopee.Sheet.ClassMovesTitle${needsElision(name) ? "Elided" : ""}`,
            moves: list
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "fr"));
    return { ordinary, groups };
}

export { needsElision, traitClassOf, splitClassMoves };
