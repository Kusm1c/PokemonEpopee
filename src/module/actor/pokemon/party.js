/**
 * Epopee: which Trainer's party a Pokémon belongs to, for the party rules
 * ("scope": "party").
 *
 * Read, in order, from what the table actually changes:
 * 1. its folder - the party sheet keeps a "Party" and a "Box" folder in the Trainer's
 *    folder: in "Box", nobody; in "Party", the Trainer of the folder above;
 * 2. its flags (`flags.pe.party.trainer`), unless it is boxed;
 * 3. its owner - the character of the one player who owns it.
 *
 * Pure: everything Foundry-specific comes in as arguments, so a test can run it.
 *
 * @param {object} pokemon       the actor (`folder`, `flags`, `ownership`)
 * @param {object} context
 * @param {(id: string) => object|null} context.getActor
 * @param {(id: string) => object|null} context.getUser
 * @param {number} context.ownerLevel  CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
 * @returns {object|null} the Trainer (a "character" actor) or null
 */
function resolvePartyTrainer(pokemon, { getActor, getUser, ownerLevel = 3 }) {
    const isCharacter = (actor) => !!actor && actor.type === "character";
    const party = (pokemon && pokemon.flags && pokemon.flags.pe && pokemon.flags.pe.party) || {};
    const flagged = party.trainer ? getActor(party.trainer) || null : null;

    const folder = pokemon ? pokemon.folder : null;
    const folderName = String((folder && folder.name) || "").trim().toLowerCase();
    if (folderName === "box") return null;
    if (folderName === "party") {
        const parent = folder.folder || null;
        const parentId = parent ? parent.id : null;
        if (isCharacter(flagged) && ((flagged.folder && flagged.folder.id) || null) === parentId) return flagged;
        const inParent = ((parent && parent.contents) || []).filter(isCharacter);
        if (inParent.length === 1) return inParent[0];
    }

    if (flagged) return party.boxed || !isCharacter(flagged) ? null : flagged;

    const characters = new Set();
    for (const [userId, level] of Object.entries((pokemon && pokemon.ownership) || {})) {
        if (userId === "default" || level < ownerLevel) continue;
        const user = getUser(userId);
        if (!user || user.isGM) continue;
        if (isCharacter(user.character)) characters.add(user.character);
    }
    return characters.size === 1 ? [...characters][0] : null;
}

export { resolvePartyTrainer };
