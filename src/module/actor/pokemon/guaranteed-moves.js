/**
 * Epopee: "a wild <species> always knows <move>, if it can learn it".
 *
 * The species lists those moves in `system.gameplay.guaranteedMoves` ({slug, uuid}). A move
 * counts as learnable when the species learns it by level at or below the Pokémon's level
 * (or on evolving, "Evo"), or lists it as a Maîtrise (CT/CS, tutor) or egg move. One that
 * cannot be learned is left out rather than forced.
 *
 * It takes a slot of the four the generator picked: the oldest move that is not itself
 * guaranteed gives way. Pure functions, tested by scripts/test-guaranteed-moves.mjs.
 */

const MAX_MOVES = 4;

const same = (a, b) => (a.uuid && b.uuid && a.uuid === b.uuid) || (a.slug && b.slug && a.slug === b.slug);

/**
 * The guaranteed moves a Pokémon of this species and level can know, as level-list entries.
 * @param {object} species a species document or its source data
 * @param {number} level
 * @returns {{uuid: string, slug: string, level: number|"Evo"}[]}
 */
export function learnableGuaranteedMoves(species, level) {
    const system = species?.system ?? {};
    const moves = system.moves ?? {};
    const out = [];
    for (const wanted of system.gameplay?.guaranteedMoves ?? []) {
        if (!wanted?.uuid && !wanted?.slug) continue;
        const byLevel = (moves.level ?? []).filter((m) => same(m, wanted));
        const reachable = byLevel.find((m) => m.level === "Evo" || Number(m.level) <= level);
        if (reachable) {
            out.push({ uuid: reachable.uuid ?? wanted.uuid, slug: reachable.slug ?? wanted.slug, level: reachable.level });
            continue;
        }
        if (byLevel.length) continue; // learned by level, but later
        const other = ["tutor", "machine", "egg"].some((list) => (moves[list] ?? []).some((m) => same(m, wanted)));
        if (other) out.push({ uuid: wanted.uuid, slug: wanted.slug, level: 0 });
    }
    return out;
}

const order = (move) => (move.level === "Evo" ? -1 : Number(move.level) || 0);

/**
 * The generator's moves, with the guaranteed ones in.
 * @param {{uuid: string, slug: string, level: number|"Evo"}[]} moves picked by level
 * @param {{uuid: string, slug: string, level: number|"Evo"}[]} guaranteed from learnableGuaranteedMoves
 * @param {number} [max]
 */
export function withGuaranteedMoves(moves, guaranteed, max = MAX_MOVES) {
    const out = [...moves];
    for (const move of guaranteed) {
        if (out.some((m) => same(m, move))) continue;
        if (out.length < max) {
            out.push(move);
            continue;
        }
        // The oldest move that is not guaranteed itself gives way.
        const candidates = out
            .map((m, index) => ({ m, index }))
            .filter(({ m }) => !guaranteed.some((g) => same(g, m)))
            .sort((a, b) => order(a.m) - order(b.m));
        if (!candidates.length) continue;
        out.splice(candidates[0].index, 1, move);
    }
    return out.sort((a, b) => order(a) - order(b));
}
