/**
 * Epopee: defaults of the species aptitudes that live on the species sheet
 * (`system.capabilities.intelligence`).
 *
 * The values themselves are never kept here: a species carries its own Intelligence, so one Pokémon can be
 * customised entirely from its species sheet. Human Speak is an "other" Aptitude (a `capability` item).
 */

/** Intelligence of a species that leaves it at 0: "Normal", which builds and uses tools. */
const DEFAULT_INTELLIGENCE = 6;

export { DEFAULT_INTELLIGENCE };
