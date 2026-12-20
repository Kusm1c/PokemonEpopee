import { getItemFromCompendium } from "../../../util/misc.js";
import { calculateStatTotal } from "../../actor/helpers.js";
import { PTUPokemonActor } from "../../actor/index.js"
import { PokemonGenerator } from "../../actor/pokemon/generator.js";
import { MAX_MOVES_PER_KIND } from "../../actor/pokemon/config.js";
import { matchesEntry, speciesStages, stageLabel } from "../../actor/pokemon/species-helpers.js";
import { ABILITY_TIERS, abilitiesByTier } from "../../actor/pokemon/ability-tiers.js";
import { speciesDiff } from "./species-diff.js";
import { canEvolveInto, evolutionRollOptions } from "../../actor/pokemon/evolution.js";

class LevelUpData {
    /**
     * @param {PTUPokemonActor} pokemon
     * @param {object} options
     * @param {number} options.newExp
     * @param {number} options.newLevel
     * @param {{uuid: string, slug: string}} [options.targetStage] Set when the window is opened
     *        from the sheet's "Évolutions" list: no level is gained, and the species can be
     *        changed to any stage of the line (to evolve, or to undo an evolution).
     */
    constructor(pokemon, { newExp, newLevel, targetStage }) {
        if (!(pokemon instanceof PTUPokemonActor)) throw new Error("LevelUpData must be constructed with a PTUPokemonActor");

        this.pokemon = pokemon;
        this.newExp = newExp;
        this.newLevel = newLevel;
        this.targetStage = targetStage ?? null;

        this.evolution = undefined;
        // The level-up points already spent are kept unless the player asks to reset them.
        this.resetLevelPoints = false;

        this.stats = {}
        for (const [stat, value] of Object.entries(this.pokemon.system.stats)) {
            this.stats[stat] = {
                value: value.value,
                oldLevelUp: value.levelUp,
                keptLevelUp: value.levelUp,
                oldTotal: value.total,
                newTotal: value.total,
                newLevelUp: 0,
                stage: value.stage,
                mod: value.mod,
                baseMod: this.pokemon.system.modifiers?.baseStats?.[stat]?.total ?? 0,
                altered: ((value.stage?.value ?? 0) + (value.stage?.mod ?? 0)) !== 0 || ((value.mod.value ?? 0) + (value.mod.mod ?? 0)) !== 0
            }
        }

        if (!this.pokemon.species) throw new Error("Pokemon must have a species to level up");

        this.#setMoves(this.pokemon.species);

        this.#setAbilities(this.pokemon.species);
    }

    /** Forget the level-up points already spent (or take them back), to spend them again. */
    toggleLevelPointsReset() {
        this.resetLevelPoints = !this.resetLevelPoints;
        for (const stat of Object.values(this.stats)) stat.newLevelUp = 0;
    }

    /**
     * The chosen ability of each tier, and what can still be chosen. Changing species swaps
     * each chosen ability for the one at the same place in the new species' list, whatever
     * the level, so that going back to the previous species restores the previous ability.
     *
     * An ability that has no tier yet (dropped on the sheet, a Pokémon from another world)
     * holds the tier of the list of the Pokémon's species that names it, so that its slot is
     * not offered again: the level-up then records the tier on it.
     */
    #setAbilities(species) {
        const owned = this.pokemon.itemTypes.ability;
        const changing = species !== this.pokemon.species && species.slug !== this.pokemon.species.slug;
        const thresholds = ABILITY_TIERS;
        const { held } = abilitiesByTier(owned, this.pokemon.species.system.abilities, matchesEntry);

        this.abilities = { basic: [], advanced: [], high: [], current: {}, helpText: {}, remove: [] };

        for (const [tier, threshold] of Object.entries(thresholds)) {
            const list = species.system.abilities[tier] ?? [];
            let current = held[tier];

            if (changing && current && !list.some(entry => matchesEntry(current, entry))) {
                const place = (this.pokemon.species.system.abilities[tier] ?? []).findIndex(entry => matchesEntry(current, entry));
                // An ability that is not from the species' list (given by hand) stays.
                const replacement = place >= 0 ? list[Math.min(place, list.length - 1)] : null;
                if (replacement) {
                    this.abilities.remove.push(current);
                    current = replacement;
                }
            }
            this.abilities.current[tier] = current;

            // An empty slot opens once the level allows it. Basic is never "locked".
            const unlocked = this.newLevel >= threshold;
            this.abilities.helpText[tier] = current ? "locked" : unlocked ? "select" : "locked";
            if (!current && unlocked) {
                this.abilities[tier] = list.filter(entry => !owned.some(a => matchesEntry(a, entry)));
            }
        }
    }

    /**
     * The Pokémon's two move lists, and the moves of the species offered by this level-up:
     * those of the levels gained, the "Evo" ones and, on a change of species, those the new
     * species learnt by now that the previous one never does.
     *
     * A level-up move is Natural by default; it can also be dropped on the Technical list.
     * Technical moves already known stay where they are.
     */
    #setMoves(species) {
        const changing = species !== this.pokemon.species && species.slug !== this.pokemon.species.slug;
        const previous = new Set((this.pokemon.species.system.moves.level ?? []).map(move => move.slug));
        const offered = (species.system.moves.level ?? []).filter(move => {
            if (!move.uuid) return false;
            if (move.level === "Evo") return true;
            if (move.level > this.level.current && move.level <= this.newLevel) return true;
            return changing && move.level <= this.newLevel && !previous.has(move.slug);
        });

        const toEntry = move => ({ uuid: move.uuid, slug: move.slug, owned: true, id: move.id });
        const knownMoves = this.pokemon.moves.filter(m => m.system.acquisition !== "technical").map(toEntry);
        const technicalMoves = this.pokemon.moves.filter(m => m.system.acquisition === "technical")
            .map(move => ({ ...toEntry(move), fixed: true }));
        const learnt = [...knownMoves, ...technicalMoves];

        this.moves = {
            known: knownMoves,
            technical: technicalMoves,
            available: offered
                .filter((move, i) => offered.findIndex(m => m.slug === move.slug) === i)
                .filter(move => !learnt.some(km => km.slug === move.slug))
                .map(move => ({ uuid: move.uuid, slug: move.slug })),
            max: MAX_MOVES_PER_KIND
        }
    }

    /** The entry of the chosen species that teaches this move by level, up to the new level. */
    #levelEntry({ uuid, slug }) {
        const species = (this.evolving && this.evolution) || this.pokemon.species;
        return (species.system.moves.level ?? []).find(move =>
            (move.level === "Evo" || move.level <= this.newLevel)
            && ((uuid && move.uuid === uuid) || (slug && move.slug === slug)));
    }

    /**
     * A move dropped on one of the lists ("known", "technical" or "available"). It comes
     * from another of them, or from outside the window if the species learns it by level.
     * @returns {Promise<boolean>} whether anything moved
     */
    async moveDropped(uuid, zone) {
        const lists = ["known", "technical", "available"];
        if (!lists.includes(zone)) return false;

        const from = lists.find(name => this.moves[name].some(m => m.uuid === uuid));
        let entry = from ? this.moves[from].find(m => m.uuid === uuid) : null;
        if (from === zone || entry?.fixed) return false;

        if (!entry) {
            if (zone === "available") return false;
            const item = await fromUuid(uuid);
            if (item?.type !== "move") return false;
            entry = { uuid, slug: item.slug };
            // Already on one of the lists under another UUID.
            if (lists.some(name => this.moves[name].some(m => m.slug === entry.slug && name !== "available"))) return false;
            if (!this.#levelEntry(entry)) return this.#refuseMove(item.name);
            this.moves.available = this.moves.available.filter(m => m.slug !== entry.slug);
        }
        else if (zone === "technical" && !this.#levelEntry(entry)) {
            return this.#refuseMove(fromUuidSync(uuid, { strict: false })?.name ?? entry.slug);
        }

        if (from) this.moves[from] = this.moves[from].filter(m => m.uuid !== uuid);
        this.moves[zone].push(entry);
        return true;
    }

    #refuseMove(name) {
        ui.notifications.warn(game.i18n.format("PTU.LevelUpForm.NotLearnableByLevel", { move: name, level: this.newLevel }));
        return false;
    }

    get technicalOver() {
        return this.moves.technical.length > this.moves.max;
    }

    get knownOver() {
        return this.moves.known.length > this.moves.max;
    }

    /**
     * Whether the chosen stage is another species. Read from the choice itself, as the
     * template does: the fetched species document's slug is not guaranteed to match the
     * actor's own species item, and taking that mismatch for an evolution threw away the
     * points already spent.
     */
    get evolving() {
        return !!this.evolutions && this.evolutions.current.slug !== this.pokemon.species.slug;
    }

    get level() {
        return {
            current: this.pokemon.system.level.current,
            new: this.newLevel
        }
    }

    get ballStyle() {
        return this.pokemon._sheet.ballStyle;
    }

    async refresh() {
        if (!this.evolutions && this.targetStage) {
            const species = this.pokemon.species;
            const stages = speciesStages(species);
            const current = stages.find(e => e.slug === species.slug) ?? { uuid: species.uuid, slug: species.slug };
            if (!stages.includes(current)) stages.unshift(current);

            const available = stages.map(stage => ({ uuid: stage.uuid, slug: stage.slug, level: stage.level, label: stageLabel(stage) }));
            this.evolutions = {
                available,
                current: available.find(e => e.slug === this.targetStage.slug) ?? available.find(e => e.slug === current.slug)
            };
        }
        else if (!this.evolutions) {
            this.evolutions = {
                available: [],
                current: {
                    uuid: this.pokemon.species.uuid,
                    slug: this.pokemon.species.slug,
                    level: this.level.current
                },
            }

            // Evolution predicates (actor/pokemon/evolution.js) are tested at the NEW level, with the
            // species of the Trainer's party.
            const evolutionContext = {
                level: this.level.new,
                gender: this.pokemon.system.gender,
                options: evolutionRollOptions(this.pokemon, this.level.new)
            };
            for (let i = 0; i < this.pokemon.species.system.evolutions.length; i++) {
                const evolution = this.pokemon.species.system.evolutions[i];

                if (evolution.slug === this.pokemon.species.slug) {
                    this.evolutions.available.push({
                        uuid: evolution.uuid,
                        slug: evolution.slug,
                        level: evolution.level,
                        label: stageLabel(evolution)
                    });
                    continue;
                }

                if (!canEvolveInto(evolution, evolutionContext)) continue;

                if (this.pokemon.species.system.evolutions.findIndex(e => e.slug === (this.evolution?.slug ?? this.pokemon.species.slug)) < i) {
                    this.evolutions.available.push({
                        uuid: evolution.uuid,
                        slug: evolution.slug,
                        level: evolution.level,
                        label: stageLabel(evolution)
                    });
                }
            }

            if (this.evolutions.available.length > 0) {
                const lastStage = this.evolutions.available[this.evolutions.available.length - 1]
                const otherStages = this.evolutions.available.filter(e => e.level === lastStage.level);
                if (otherStages.length > 1) {
                    this.evolutions.current = otherStages[Math.floor(Math.random() * otherStages.length)];
                }
                else {
                    this.evolutions.current = lastStage;
                }
            }
        }

        // Reload only when the chosen stage changes. Keyed on the choice, not on the fetched
        // document's slug: when the two differed, every render reloaded, which reset the
        // move lists (undoing each drag) and the points typed in.
        const stageKey = this.evolutions.current.uuid ?? this.evolutions.current.slug;
        if (this.loadedStage !== stageKey) {
            this.loadedStage = stageKey;

            if (!this.evolving) {
                // Staying in the same species: keep the actor's own base stats.
                this.evolution = null;
                this.diff = null;
                this.#setMoves(this.pokemon.species);
                this.#setAbilities(this.pokemon.species);
                for (const key of Object.keys(this.stats)) {
                    this.stats[key].value = this.pokemon.system.stats[key].value;
                }
            }
            else {
                this.evolution = await getItemFromCompendium({uuid: this.evolutions.current.uuid, type: "species", name: this.evolutions.current.slug});
                if (this.evolution) {
                    this.evolutions.current.image = await PokemonGenerator.getImage(this.evolution, { gender: this.pokemon.system.gender, shiny: this.pokemon.system.shiny });

                    this.#setMoves(this.evolution);

                    this.#setAbilities(this.evolution);

                    this.diff = {
                        from: this.pokemon.species.name,
                        to: this.evolution.name,
                        ...speciesDiff(this.pokemon.species, this.evolution)
                    };

                    const base = this.#baseStats(this.evolution);
                    for (const key of Object.keys(this.stats)) {
                        this.stats[key].value = base[key] + this.stats[key].baseMod;
                    }
                }
                else {
                    console.warn("Could not find evolution", this.evolutions.current.uuid, this.evolutions.current.slug);
                    this.diff = null;
                }
            }
        }

        for (const stat of Object.values(this.stats)) {
            stat.keptLevelUp = this.resetLevelPoints ? 0 : stat.oldLevelUp;
        }
        const actualStats = Object.entries(this.stats).reduce((stats, [stat, value]) => {
            stats[stat] = {
                value: value.value,
                levelUp: value.keptLevelUp + value.newLevelUp,
                stage: value.stage,
                mod: value.mod
            }
            return stats;
        }, {});

        const results = calculateStatTotal({
            level: this.level.new,
            actorStats: actualStats,
            nature: this.pokemon.nature,
            isTrainer: false,
            twistedPower: this.pokemon.rollOptions.all["self:ability:twisted-power"],
            hybridArmor: this.pokemon.rollOptions.all["self:ability:hybrid-armor"]
        });

        //calculate final stats
        for (const stat of Object.keys(this.stats)) {
            this.stats[stat].newTotal = results.stats[stat].total;
            const delta = this.stats[stat].newTotal - this.stats[stat].oldTotal;
            this.stats[stat].delta = delta ? `${delta > 0 ? "+" : ""}${delta}` : "";
        }

        //calculate remaining level up points
        this.levelUpPoints = (10 + this.level.new + this.pokemon.system.modifiers.statPoints.total ?? 0) - results.pointsSpend;
    }

    /** A species' base stats as this Pokémon reads them (hybrid Pokeedges even them out). */
    #baseStats(species) {
        const base = { ...species.system.stats };
        const options = this.pokemon.rollOptions.all;
        const even = (a, b) => { base[a] = base[b] = Math.ceil((base[a] + base[b]) / 2); };
        if (options["pokeedge:hybrid-attacker"]) even("atk", "spatk");
        if (options["pokeedge:hybrid-defender"]) even("def", "spdef");
        return base;
    }

    /**
     * The species' own Capabilities ("other") are items: on a change of species, those
     * only the old one has leave and those only the new one has arrive.
     */
    async #capabilityChanges() {
        const before = this.pokemon.species.system.capabilities?.other ?? [];
        const after = this.evolution.system.capabilities?.other ?? [];
        const owned = this.pokemon.itemTypes.capability;

        const remove = owned
            .filter(item => !item.flags.pe?.grantedBy
                && before.some(entry => matchesEntry(item, entry))
                && !after.some(entry => matchesEntry(item, entry)))
            .map(item => item.id);

        const add = [];
        for (const entry of after) {
            if (!entry.uuid || owned.some(item => matchesEntry(item, entry))) continue;
            const capability = await fromUuid(entry.uuid);
            if (!capability) continue;
            const data = capability.toObject();
            data.flags.core = { ...data.flags.core, sourceId: entry.uuid };
            add.push(data);
        }

        return { add, remove };
    }

    async finalize() {
        const evolving = this.evolving && !!this.evolution;
        const movesToAdd = [], movesToRemove = [], movesToUpdate = [];
        for (const move of this.moves.available) {
            if (move.owned) movesToRemove.push(this.pokemon.items.get(move.id).toObject());
        }
        for (const [list, acquisition] of [[this.moves.known, "natural"], [this.moves.technical, "technical"]]) {
            for (const move of list) {
                if (move.owned) {
                    const item = this.pokemon.items.get(move.id);
                    const current = item.system.acquisition === "technical" ? "technical" : "natural";
                    if (current !== acquisition) movesToUpdate.push({ _id: move.id, "system.acquisition": acquisition });
                    continue;
                }
                const source = (await fromUuid(move.uuid)).toObject();
                // Learnt by levelling up: a Natural move, unless dropped on the Technical list.
                source.system = { ...source.system, acquisition };
                // Origine de Capacité: only moves the species learns by this level get here.
                source.flags = { ...source.flags, pe: { ...source.flags?.pe, learnedFrom: "level" } };
                movesToAdd.push(source);
            }
        }

        const abilities = [];
        for (const [tier, ability] of Object.entries(this.abilities.current)) {
            if (!ability) continue;
            abilities.push({
                uuid: ability.uuid,
                slug: ability.slug,
                tier: tier
            });
        }

        return {
            changed: {
                system: {
                    stats: {
                        ...Object.entries(this.stats).reduce((stats, [stat, value]) => {
                            stats[stat] = {
                                levelUp: (this.resetLevelPoints ? 0 : value.oldLevelUp) + value.newLevelUp,
                            }
                            return stats;
                        }, {})
                    }
                }
            },
            moves: {
                add: movesToAdd,
                remove: movesToRemove,
                update: movesToUpdate
            },
            abilities: {
                add: abilities,
                remove: this.abilities.remove.map(a => a.toObject?.()).filter(a => a)
            },
            capabilities: evolving ? await this.#capabilityChanges() : { add: [], remove: [] },
            // Only a real evolution: the actor swaps its species item on any evolution it
            // is handed.
            evolution: evolving ? this.evolution : null
        };
    }
}

export { LevelUpData }