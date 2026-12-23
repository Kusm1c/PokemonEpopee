import { PTUActor, PTUSkills } from "../index.js";
import { calculateStatTotal } from "../helpers.js";
import { calculateLevel } from "./level.js";
import { LevelUpForm } from "../../apps/level-up-form/sheet.js";
import { promptUserFor, queryUser, LEVEL_UP } from "../../system/prompts.js";
import { sluggify } from "../../../util/misc.js";
import { localize } from "../../i18n.js";
import { getSpeciesImages, tokenSize } from "./species-helpers.js";
import { tierOccupants } from "./ability-tiers.js";
import { PTUModifier } from "../modifiers.js";
import { stabValue } from "../../combat-math/formula.js";
import { resolvePartyTrainer } from "./party.js";
import { genderKey } from "./evolution.js";
import { applyFatiguePenalty } from "../fatigue.js";
import { ignoresParalysisInitiative } from "../../combat/turn-order.js";
import { DEFAULT_INTELLIGENCE } from "./species-aptitudes.js";
import { livingWeaponPending, scheduleLivingWeaponCheck } from "./living-weapon.js";

class PTUPokemonActor extends PTUActor {

    get identified() {
        //TODO: Implement this for 4.1
        return super.identified;
    }

    get species() {
        if (this.itemTypes.species.length > 1) console.warn(`Found more than one species for ${this.name}`);
        if (this.synthetics.speciesOverride.species) {
            return this.synthetics.speciesOverride.species;
        }
        return this.itemTypes.species[0];
    }

    get allowedItemTypes() {
        return ["species", "pokeedge", "move", "contestmove", "ability", "capability", "effect", "condition", "spiritaction", "item"]
    }

    get nature() {
        return this.system.nature.value;
    }

    get moves() {
        return this.itemTypes.move.filter(m => !m.system.isStruggle);
    }

    /**
     * Epopee: Capacities of the Living Weapon (Arme Vivante) still to choose. 0 without the Aptitude,
     * and for a wild Pokémon, which has no Wielder (living-weapon.js).
     */
    get livingWeaponPending() {
        return livingWeaponPending(this);
    }

    /** @override */
    get sizeClass() {
        return this.species?.system?.size?.sizeClass ?? "Medium";
    }

    get trainer() {
        return game.actors.get(this.flags.pe.party?.trainer) ?? null;
    }

    /**
     * Epopee: a wild Pokémon belongs to nobody: no player owns it and no Trainer has it in a party or a box.
     * The GM sees the behaviour of its species beside its sheet (pokemon/sheet.js).
     */
    get isWild() {
        if (this.hasPlayerOwner) return false;
        return !this.trainer && !this.partyTrainer;
    }

    /**
     * Epopee: the Trainer whose party rules ("scope": "party") reach this Pokémon, or null:
     * its folder ("Party" / "Box" of a Trainer), then its flags, then its owner's character
     * (see party.js). Moving the Pokémon to another folder or giving it to another player
     * is enough: the hooks of trainer-pokemon-sync.js prepare it again.
     * @returns {object|null}
     */
    get partyTrainer() {
        try {
            return resolvePartyTrainer(this, {
                getActor: (id) => game.actors?.get?.(id) ?? null,
                getUser: (id) => game.users?.get?.(id) ?? null,
                ownerLevel: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
            });
        }
        catch {
            // Collections not built yet (world loading): the ready hook prepares again.
            return null;
        }
    }

    /** @override */
    prepareRuleElements() {
        return [...super.prepareRuleElements(), ...this.preparePartyRuleElements()]
            .sort((a, b) => a.priority - b.priority);
    }

    /**
     * Epopee: the rules of the Trainer's items marked `"scope": "party"` (or
     * "self-and-party") apply to the Pokémon of their party - a Trait's "+10 for your
     * Pokémon". Each such item is copied onto the Pokémon as a temporary item holding only
     * those rules, the way the weather's global effects are. Which Trainer: see
     * `partyTrainer` (folder, then flags, then owner); a boxed Pokémon gets nothing.
     *
     * The Trainer's items are read as stored, so this works whichever actor is prepared
     * first; the hooks in trainer-pokemon-sync.js re-prepare the party when they change.
     */
    preparePartyRuleElements() {
        const trainer = this.partyTrainer;
        // Read back by trainer-pokemon-sync.js, to prepare only the Pokémon that changed hands.
        this._appliedPartyTrainer = trainer?.uuid ?? null;
        if (!trainer) return [];

        const rules = [];
        for (const item of trainer.items) {
            const partyRules = (item._source.system?.rules ?? []).filter((r) => ["party", "self-and-party"].includes(r?.scope));
            if (partyRules.length === 0 || item.enabled === false) continue;
            try {
                const data = item.toObject();
                data.system.rules = partyRules.map((r) => ({ ...r, scope: "self" }));
                const copy = new CONFIG.PTU.Item.proxy(data, { temporary: true, parent: this });
                copy.updateSource({ "flags.core.sourceId": item.uuid, "flags.pe.partyRulesFrom": trainer.uuid });
                rules.push(...copy.prepareRuleElements());
            }
            catch (error) {
                console.error(`PokemonEpopee | Failed to prepare the party rules of ${item.name} for ${this.name}.`, error);
            }
        }
        return rules.filter((rule) => !rule.ignored);
    }

    /**
     * Force refresh of level caps when trainer data changes
     */
    refreshPreparedData() {
        // Use reset() instead of prepareData() so that _initialize() runs first,
        // properly clearing this.synthetics and reinitialising system from _source.
        // Calling prepareData() directly skips that reset, doubling of certain
        // changes.
        this.reset();
        
        // Update any rendered sheets
        if (this.sheet?.rendered) {
            this.sheet.render(false);
        }
    }

    /** @override */
    async createEmbeddedDocuments(embeddedName, data, options) {
        if (embeddedName === "Item") {
            for (const itemData of data) {
                if (itemData.type === "species" && this.itemTypes.species.length > 0) {
                    // Forms share the slug of their base species, so a Mega has to differ by name.
                    const current = this.itemTypes.species[0];
                    if (current.slug == itemData.system.slug && current.name == itemData.name) return false;
                    await current.delete();
                }
            }
        }
        return super.createEmbeddedDocuments(embeddedName, data, options);
    }

    /** @override */
    prepareBaseData() {
        super.prepareBaseData();

        const system = this.system;

        // Add Skill Background traits
        // Background Increases
        for (const skill of Object.values(this.system.background.increased)) {
            if (!system.skills[skill]) continue;
            system.skills[skill]["value"]["mod"] += 1;
        }
        // Background Decreases
        for (const skill of Object.values(this.system.background.decreased)) {
            if (!system.skills[skill]) continue;
            system.skills[skill]["value"]["mod"] -= 1;
        }

        if (game.settings.get("pe", "variant.spiritPlaytest")) {
            switch (system.spirit.value) {
                case 5:
                case 4:
                case 3: {
                    // Epopee: the Précision (PRE) and Évasion (ÉVA) of the d100 roll, +5 (a d20 +1),
                    // not PTR's accuracy bonus and three evasions.
                    if (system.secondaryStats?.precision?.mod) system.secondaryStats.precision.mod.mod += 5;
                    if (system.secondaryStats?.esquive?.mod) system.secondaryStats.esquive.mod.mod += 5;
                    system.modifiers.critRange.mod += 5; // d100 points: one d20 face
                    system.modifiers.saveChecks.mod += 2;
                    system.modifiers.skillBonus.mod += 2;
                    break;
                }
                case 2: {
                    system.modifiers.saveChecks.mod += 2;
                    system.modifiers.skillBonus.mod += 2;
                    break;
                }
                case 1: {
                    system.modifiers.skillBonus.mod += 2;
                    break;
                }
                case -1: {
                    system.modifiers.skillBonus.mod -= 2;
                    break;
                }
                case -2: {
                    system.modifiers.saveChecks.mod -= 2;
                    system.modifiers.skillBonus.mod -= 2;
                    break;
                }
                case -3: {
                    if (system.secondaryStats?.precision?.mod) system.secondaryStats.precision.mod.mod -= 5;
                    if (system.secondaryStats?.esquive?.mod) system.secondaryStats.esquive.mod.mod -= 5;
                    system.modifiers.critRange.mod -= 5;
                    system.modifiers.saveChecks.mod -= 2;
                    system.modifiers.skillBonus.mod -= 2;
                    break;
                }
            }
        }

        system.level.current = calculateLevel(system.level.exp);
        // Epopee: the STAB stat (5 + level / 5), for rules: "@actor.system.stab".
        system.stab = stabValue(system.level.current);

        system.level.expTillNextLevel = CONFIG.PTU.data.levelProgression[Math.min(system.level.current + 1, 100)];
        system.level.percent = Math.round(
            (
                (system.level.exp - CONFIG.PTU.data.levelProgression[system.level.current])
                /
                (system.level.expTillNextLevel - CONFIG.PTU.data.levelProgression[system.level.current])
            ) * 100);


        // Set attributes which are underrived data
        this.attributes = {
            level: { current: system.level.current, tillNext: system.level.expTillNextLevel, percent: system.level.percent },
            health: { current: system.health.value, temp: system.tempHp },
            skills: {},
        }
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();

        const system = this.system;

        if (!this.species) {
            // Bailing here leaves the actor half-prepared, and the first interaction then
            // throws somewhere unrelated - an attack roll destructures `system.evasion`
            // and dies on "Cannot destructure property 'special' of undefined", which
            // says nothing about the real cause. Seed the shapes the rest of the system
            // assumes exist so a species-less Pokemon degrades to zeroes instead.
            system.evasion ??= { physical: 0, special: 0, speed: 0 };
            system.capabilities ??= {};
            return console.warn(`Unable to prepare derived data for ${this.name} as it has no species item.`);
        }

        const speciesSystem = this.species.system;
        if (!speciesSystem) {
            if (this.species.uuid) this.reloadOnReady = true;
            return console.warn(`Unable to prepare derived data for ${this.name} as its species has no system data, this is most likely caused due to having a temporary species set on reload. If so you may ignore this message.`);
        }


        // Epopee: the stacked Fatigue penalty (Attrition), before the totals are summed.
        applyFatiguePenalty(this);

        // Prepare data with Mods
        for (let [key, mod] of Object.entries(system.modifiers)) {
            // Skip these modifiers
            if (["hardened", "flinch_count", "immuneToEffectDamage", "typeOverwrite", "tp", "capabilities"].includes(key)) continue;

            // If the modifier is an object, it has subkeys that need to be calculated
            if (mod[Object.keys(mod)[0]]?.value !== undefined) {
                for (let [subkey, value] of Object.entries(mod)) {
                    system.modifiers[key][subkey]["total"] = (value["value"] ?? 0) + (value["mod"] ?? 0);
                }
                continue;
            }

            // Otherwise, just calculate the total
            system.modifiers[key]["total"] = (mod["value"] ?? 0) + (mod["mod"] ?? 0);
        }

        // Prepare flat modifiers
        {
            const construct = ({ value, label }) => () => {
                const modifier = new PTUModifier({
                    slug: sluggify(label),
                    label,
                    modifier: value,
                })
                return modifier;
            }

            if (system.modifiers.saveChecks.total != 0) {
                const saveMods = (this.synthetics.statisticsModifiers["save-check"] ??= []);
                saveMods.push(construct({ value: system.modifiers.saveChecks.total, label: localize("PTU.Epopee.Modifiers.SaveCheck") }));
            }
        }

        // Calculate Level related data
        system.levelUpPoints = system.level.current + system.modifiers.statPoints.total + 10;
        system.stats = this._calcBaseStats();

        const result = calculateStatTotal({
            // The real level: it only sizes the nature's +/- (Level / 20).
            level: system.level.current,
            actorStats: system.stats,
            nature: system.nature.value,
            isTrainer: false,
            twistedPower: this.rollOptions.all["self:ability:twisted-power"],
            hybridArmor: this.rollOptions.all["self:ability:hybrid-armor"],
            wonderRoom: !!this.rollOptions.all["environment:zone:wonder-room"],
        })

        system.stats = result.stats;
        system.levelUpPoints = system.levelUpPoints - result.pointsSpend;

        const types = [];
        if (system.modifiers?.typeOverwrite) {
            const splitTypes = system.modifiers?.typeOverwrite?.split('/');
            for (const type of splitTypes) {
                if (CONFIG.PTU.data.typeEffectiveness[Handlebars.helpers.capitalizeFirst(type.toLowerCase())]) types.push(type);
            }
        }

        system.typing = speciesSystem?.types ?? ['Untyped'];
        if (types.length > 0) system.typing = types;
        if (this.synthetics.typeOverride.typing) system.typing = this.synthetics.typeOverride.typing;

        // for (const type of system.typing) {
        //     this.flags.pe.rollOptions.all["self:types:" + type.toLowerCase()] = true;
        // }
        if (system.shiny) this.flags.pe.rollOptions.all["self:pokemon:shiny"] = true;
        // PTR 4.5.0 (fd21c42d4, 155345024): gender and level, for predicates (evolutions among them).
        this.flags.pe.rollOptions.all[`self:gender:${genderKey(system.gender)}`] = true;
        this.flags.pe.rollOptions.all[`self:level:${system.level.current}`] = true;

        system.health.total = 10 + system.level.current + (system.stats.hp.total * 3);
        // Epopee drops Injuries, so max HP is simply the computed total - PTR shaved 10%
        // off it per Injury accumulated.
        system.health.max = system.health.total;
        if (system.health.value === null) system.health.value = system.health.max;

        system.health.percent = Math.round((system.health.value / system.health.max) * 100);
        system.health.totalPercent = Math.round((system.health.value / system.health.total) * 100);

        system.health.tick = Math.floor(system.health.total / 10);

        system.initiative = { value: system.stats.spd.total + system.modifiers.initiative.total };
        if (this.flags?.pe?.is_paralyzed && !ignoresParalysisInitiative(this)) system.initiative.value = Math.floor(system.initiative.value * 0.5);
        if (system.modifiers.flinch_count?.value > 0) {
            system.initiative.value -= (system.modifiers.flinch_count.value * 5);
        }
        Hooks.call("updateInitiative", this);

        system.tp.max = (system.level.current > 0 ? Math.floor(system.level.current / 5) : 0) + 1 + (system.modifiers.tp ?? 0);
        system.tp.pep.value = this.items.filter(x => x.type == "pokeedge" && x.system.origin?.toLowerCase() != "pusher").length;
        // Epopee: at most 1 Poke-Atout every 15 levels (none before level 15).
        system.tp.pep.max = Math.max(0, Math.floor((system.level.current ?? 0) / 15));

        system.evasion = this._calcEvasion();

        system.capabilities = this._calcCapabilities();

        system.egggroup = (speciesSystem?.breeding?.eggGroups || []).join?.(' & ') ?? [];

        // Calculate Skill Ranks
        //
        // Iterates the actor's own skill list rather than the species', which is what it
        // used to do. Two cases that produced `PTU.Skills.undefined` rows on the sheet:
        // a Pokemon with no species assigned got no slug/rank/total at all, and a skill
        // the species data predates - Epopee's Dexterity - was skipped even on a fully
        // set-up Pokemon. Species values still win where the species defines them.
        for (const [key, entry] of Object.entries(system.skills)) {
            const fromSpecies = speciesSystem?.skills?.[key];

            entry.slug = key;
            if (fromSpecies) {
                entry["value"]["value"] = fromSpecies["value"];
                entry["modifier"]["value"] = fromSpecies["modifier"];
            }
            entry["value"]["total"] = (entry["value"]["value"] ?? 0) + (entry["value"]["mod"] ?? 0);
            entry["modifier"]["total"] = (entry["modifier"]["value"] ?? 0) + (entry["modifier"]["mod"] ?? 0) + (system.modifiers.skillBonus?.total ?? 0);
            entry["rank"] = PTUSkills.getRankSlug(entry["value"]["total"]);
            this.attributes.skills[key] = this.prepareSkill(key);// PTUSkills.calculate({actor: this, context: {skill: key, options: []}})
        }

        // Contests
        // This is to force the order of the stats to be the same as the order in the sheet
        system.contests.stats = {
            cool: system.contests.stats.cool,
            tough: system.contests.stats.tough,
            beauty: system.contests.stats.beauty,
            smart: system.contests.stats.smart,
            cute: system.contests.stats.cute
        }
        system.contests.voltage.value = this.trainer?.system?.contests?.voltage?.value ?? 0;
        for (const stat of Object.keys(system.contests.stats)) {
            const combatStat = (() => {
                switch (stat) {
                    case "cool": return "atk";
                    case "tough": return "def";
                    case "beauty": return "spatk";
                    case "smart": return "spdef";
                    case "cute": return "spd";
                }
            })();
            system.contests.stats[stat].stats.value = Math.min(Math.floor(system.stats[combatStat].total / 10), 3);
            system.contests.stats[stat].stats.mod ??= 0;
            system.contests.stats[stat].stats.total = Math.min(system.contests.stats[stat].stats.value + system.contests.stats[stat].stats.mod, 3);

            system.contests.stats[stat].poffins.mod ??= 0;
            system.contests.stats[stat].poffins.total = system.contests.stats[stat].poffins.value + system.contests.stats[stat].poffins.mod;

            system.contests.stats[stat].dice = system.contests.stats[stat].stats.total + system.contests.stats[stat].poffins.total + (system.contests.voltage.value ?? 0);
        }

        system.contests.appeal = this.trainer?.system?.contests?.appeal ?? {};
        system.contests.appeal.value ??= 0;
        system.contests.appeal.mod ??= 0;
        system.contests.appeal.total = system.contests.appeal.value + system.contests.appeal.mod;

        this.attributes.health.max = system.health.max;

        const calcLevelCap = (friendship) => {
            const trainerLevel = this.trainer?.system.level.current ?? 0;
            return Math.ceil(
                5 + 
                (79/50) * trainerLevel + 
                (4/3) * friendship * Math.pow(1 + (trainerLevel/34), 2)
            );
        };
        
        // Calculate EXP Training Level Cap: Trainer Level × Milestone Multiplier
        // Milestone Multiplier = 2 + 2 × Milestones earned
        const calcExpTrainingCap = () => {
            try {
                const trainer = this.trainer;
                if (!trainer) {
                    return 6;
                }
                
                // Use the trainer's dedicated EXP Training data method
                const expData = trainer.getExpTrainingData();
                
                // Return the pre-calculated EXP Training Level Cap
                const result = expData.expTrainingLevelCap;
                
                // Handle edge cases
                if (isNaN(result) || result === null || result === undefined) {
                    return 6;
                }
                
                return result;
            } catch (error) {
                return 6;
            }
        };

        this.attributes.level.cap = {
            current: calcLevelCap(system.friendship ?? 0),
            training: calcLevelCap(0), // The EXP Training Level Cap is based on the Level Cap without Friendship, it's the max level a Pokémon can reach through EXP Training
            amount: calcExpTrainingCap(), // The amount a Pokémon can gain from Daily EXP Training
        }

        /* The Corner of Exceptions */

        // Shedinja will always be a special case.
        if (this.species.slug === "shedinja") {
            system.health.max = 1;
            system.health.tick = 1;
        }
    }

    _calcBaseStats() {
        const stats = foundry.utils.duplicate(this.system.stats);

        const speciesStats = this.species?.system?.stats;
        for (const stat of Object.keys(stats)) {
            stats[stat].base = speciesStats?.[stat] ?? 1;
        }

        if (this.rollOptions.all["pokeedge:hybrid-attacker"]) {
            const equalized = Math.ceil((stats.atk.base + stats.spatk.base) / 2);
            stats.atk.base = equalized;
            stats.spatk.base = equalized;
        }
        if (this.rollOptions.all["pokeedge:hybrid-defender"]) {
            const equalized = Math.ceil((stats.def.base + stats.spdef.base) / 2);
            stats.def.base = equalized;
            stats.spdef.base = equalized;
        }

        for (const stat of Object.keys(stats)) {
            stats[stat].value = stats[stat].base + (this.system.modifiers?.baseStats?.[stat]?.total ?? 0);
        }

        return stats;
    }

    _calcEvasion() {
        if (this.rollOptions.conditions?.["vulnerable"]) {
            return {
                "physical": 0,
                "special": 0,
                "speed": 0
            };
        }

        const evasionLimit = game.settings.get("pe", "automation.maxEvasion") ?? 20;

        const evasion = {
            "physical": Math.clamp(Math.min(Math.floor(this.system.stats.def.total / 5), 6) + this.system.modifiers.evasion.physical.total, 0, evasionLimit),
            "special": Math.clamp(Math.min(Math.floor(this.system.stats.spdef.total / 5), 6) + this.system.modifiers.evasion.special.total, 0, evasionLimit),
            "speed": Math.clamp(Math.min(Math.floor(this.system.stats.spd.total / 5), 6) + this.system.modifiers.evasion.speed.total, 0, evasionLimit)
        };

        if (this.rollOptions.conditions?.["stuck"] && !this.rollOptions.all["self:types:ghost"]) evasion.speed = 0;

        return evasion;
    }

    // TODO: Implement rules for capability changing items
    _calcCapabilities() {
        const speciesCapabilities = foundry.utils.duplicate(this.species?.system?.capabilities ?? {});
        if (!speciesCapabilities) return {};

        const finalCapabilities = {}
        // Anything that is not a part of CONFIG.PTU.Capabilities.numericNonMovement or CONFIG.PTU.Capabilities.stringArray is considered movement, without explicitly listing them hardcoded.
        const capsFromSpeciesOrModifiers = [...Object.keys(this.system.modifiers.capabilities), ...Object.keys(speciesCapabilities)].filter(cap => cap !== "all")
        // Epopee: `&&` (it was `||`, which let every capability through): a numeric non-movement capability
        // (Puissance, Intelligence, Saut...) or an array one is not a movement and does not take the speed stages.
        const movementCapabilities = capsFromSpeciesOrModifiers.filter(cap => !CONFIG.PTU.Capabilities.stringArray.includes(cap) && !CONFIG.PTU.Capabilities.numericNonMovement.includes(cap))

        const speedCombatStages = this.system.stats.spd.stage.value + this.system.stats.spd.stage.mod;
        const spdCsChanges = speedCombatStages > 0 ? Math.floor(speedCombatStages / 2) : speedCombatStages < 0 ? Math.ceil(speedCombatStages / 2) : 0;
        const omniMovementMod = Number(this.system.modifiers.capabilities.all) || 0;
        const slowedMultiplier = this.rollOptions.conditions?.["slowed"] ? 0.5 : 1

        for (const moveCap of movementCapabilities) {
            // If the species got the capability naturally or through explicit modifiers
            if (this.system.modifiers.capabilities[moveCap] || speciesCapabilities[moveCap]) {
                const mod = this.system.modifiers?.capabilities[moveCap] ? this.system.modifiers?.capabilities[moveCap] : 0
                const speciesCap = speciesCapabilities[moveCap] ? speciesCapabilities[moveCap] : 0
                if(speciesCap <= 0 && mod <= 0) continue;
                finalCapabilities[moveCap] = Math.max(1, Math.floor(slowedMultiplier * (speciesCap + spdCsChanges + omniMovementMod + mod)))
            } else {
                delete finalCapabilities[moveCap];
            }
        }

        for (const nonMoveCap of CONFIG.PTU.Capabilities.numericNonMovement) {
            // If the species got the capability naturally or through explicit modifiers
            if (this.system.modifiers.capabilities[nonMoveCap] || speciesCapabilities[nonMoveCap]) {
                const mod = this.system.modifiers?.capabilities[nonMoveCap] ? this.system.modifiers?.capabilities[nonMoveCap] : 0
                // Epopee: `|| 0` - an aptitude the species does not list (Intelligence, until the
                // compendium carries it) gave `mod + undefined` = NaN with a manual modifier.
                finalCapabilities[nonMoveCap] = Math.max(1, mod + (Number(speciesCapabilities[nonMoveCap]) || 0))
            }
        }

        // Epopee: Saut. One aptitude for the height and the length: the higher of the two values of the
        // species (each with its own modifiers), plus the modifier of the Saut itself.
        {
            const jumpMod = Number(this.system.modifiers?.capabilities?.jump) || 0;
            const jumpBase = Math.max(Number(finalCapabilities.highJump) || 0, Number(finalCapabilities.longJump) || 0);
            if (jumpBase > 0 || jumpMod !== 0) finalCapabilities.jump = Math.max(1, jumpBase + jumpMod);
            else delete finalCapabilities.jump;
        }

        // Epopee: Intelligence (1-10), from the species sheet (`system.capabilities.intelligence`); a species
        // that leaves it at 0 is "Normal". Plus the modifier.
        {
            const own = Number(speciesCapabilities.intelligence) || 0;
            const base = own > 0 ? own : DEFAULT_INTELLIGENCE;
            finalCapabilities.intelligence = Math.max(1, base + (Number(this.system.modifiers?.capabilities?.intelligence) || 0));
        }

        for (const arrayCap of CONFIG.PTU.Capabilities.stringArray) {
            finalCapabilities[arrayCap] = speciesCapabilities[arrayCap]
        }

        // Add any capability to the final capabilities not yet handled
        for (const cap of Object.keys(speciesCapabilities)) {
            if (!speciesCapabilities[cap] || cap in finalCapabilities || cap === "humanSpeak") continue;
            console.warn(`Actor ${this.uuid} had unexpected Capability ${cap} of ${speciesCapabilities[cap]}`)
            finalCapabilities[cap] = speciesCapabilities[cap]
        }

        // Epopee: Human Speak is no longer a rank: it is an "other" Aptitude (a `capability` item, like Aspirant
        // or Traqueur), listed in the species' `capabilities.other`. A stale `humanSpeak` number left in the
        // species data is ignored (see the loop above).

        if(finalCapabilities["levitate"] === undefined) finalCapabilities["levitate"] = 0;
        if(finalCapabilities["sky"] === undefined) finalCapabilities["sky"] = 0;

        return finalCapabilities;
    }

    /** @override */
    _setDefaultChanges() {
        super._setDefaultChanges();
        const changes = { system: {} };
        for (const value of Object.values(this.system.background.increased)) {
            if (value && value != "blank") {
                if (!changes["system"]["skills"]) changes["system"]["skills"] = {}
                if (!changes["system"]["skills"][value]) changes["system"]["skills"][value] = {}
                if (!changes["system"]["skills"][value]['value']) changes["system"]["skills"][value]['value'] = {}
                if (!changes["system"]["skills"][value]['value']['mod']) changes["system"]["skills"][value]['value']['mod'] = {}
                changes["system"]["skills"][value]['value']['mod'][foundry.utils.randomID()] = { mode: 'add', value: 1, source: "Skill Background" };
            }
        }
        for (const value of Object.values(this.system.background.decreased)) {
            if (value && value != "blank") {
                if (!changes["system"]["skills"]) changes["system"]["skills"] = {}
                if (!changes["system"]["skills"][value]) changes["system"]["skills"][value] = {}
                if (!changes["system"]["skills"][value]['value']) changes["system"]["skills"][value]['value'] = {}
                if (!changes["system"]["skills"][value]['value']['mod']) changes["system"]["skills"][value]['value']['mod'] = {}
                changes["system"]["skills"][value]['value']['mod'][foundry.utils.randomID()] = { mode: 'add', value: -1, source: "Skill Background" };
            }
        }
        if (game.settings.get("pe", "variant.spiritPlaytest")) {
            if (!changes["system"]["modifiers"]) changes["system"]["modifiers"] = {}
            if (!changes["system"]["secondaryStats"]) changes["system"]["secondaryStats"] = {}
            if (!changes["system"]["secondaryStats"]["esquive"]) changes["system"]["secondaryStats"]["esquive"] = {}
            if (!changes["system"]["secondaryStats"]["esquive"]["mod"]) changes["system"]["secondaryStats"]["esquive"]["mod"] = {}
            if (!changes["system"]["secondaryStats"]["esquive"]["mod"]["mod"]) changes["system"]["secondaryStats"]["esquive"]["mod"]["mod"] = {}
            if (!changes["system"]["secondaryStats"]["precision"]) changes["system"]["secondaryStats"]["precision"] = {}
            if (!changes["system"]["secondaryStats"]["precision"]["mod"]) changes["system"]["secondaryStats"]["precision"]["mod"] = {}
            if (!changes["system"]["secondaryStats"]["precision"]["mod"]["mod"]) changes["system"]["secondaryStats"]["precision"]["mod"]["mod"] = {}
            if (!changes["system"]["modifiers"]["critRange"]) changes["system"]["modifiers"]["critRange"] = {}
            if (!changes["system"]["modifiers"]["critRange"]["mod"]) changes["system"]["modifiers"]["critRange"]["mod"] = {}
            if (!changes["system"]["modifiers"]["saveChecks"]) changes["system"]["modifiers"]["saveChecks"] = {}
            if (!changes["system"]["modifiers"]["saveChecks"]["mod"]) changes["system"]["modifiers"]["saveChecks"]["mod"] = {}
            if (!changes["system"]["modifiers"]["skillBonus"]) changes["system"]["modifiers"]["skillBonus"] = {}
            if (!changes["system"]["modifiers"]["skillBonus"]["mod"]) changes["system"]["modifiers"]["skillBonus"]["mod"] = {}
            switch (this.system.spirit.value) {
                case 5:
                case 4:
                case 3: {
                    changes["system"]["secondaryStats"]["precision"]["mod"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 5, source: "Spirit" };
                    changes["system"]["secondaryStats"]["esquive"]["mod"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 5, source: "Spirit" };
                    changes["system"]["modifiers"]["critRange"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 5, source: "Spirit" };
                    changes["system"]["modifiers"]["saveChecks"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 2, source: "Spirit" };
                    changes["system"]["modifiers"]["skillBonus"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 2, source: "Spirit" };
                    break;
                }
                case 2: {
                    changes["system"]["modifiers"]["saveChecks"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 2, source: "Spirit" };
                    changes["system"]["modifiers"]["skillBonus"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 2, source: "Spirit" };
                    break;
                }
                case 1: {
                    changes["system"]["modifiers"]["skillBonus"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: 2, source: "Spirit" };
                    break;
                }
                case -1: {
                    changes["system"]["modifiers"]["skillBonus"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -2, source: "Spirit" };
                    break;
                }
                case -2: {
                    changes["system"]["modifiers"]["saveChecks"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -2, source: "Spirit" };
                    changes["system"]["modifiers"]["skillBonus"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -2, source: "Spirit" };
                    break;
                }
                case -3: {
                    changes["system"]["secondaryStats"]["precision"]["mod"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -5, source: "Spirit" };
                    changes["system"]["secondaryStats"]["esquive"]["mod"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -5, source: "Spirit" };
                    changes["system"]["modifiers"]["critRange"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -5, source: "Spirit" };
                    changes["system"]["modifiers"]["saveChecks"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -2, source: "Spirit" };
                    changes["system"]["modifiers"]["skillBonus"]["mod"][foundry.utils.randomID()] = { mode: 'add', value: -2, source: "Spirit" };
                    break;
                }
            }
        }
        this.system.changes = foundry.utils.mergeObject(
            this.system.changes,
            changes
        );
    }

    /** @override */
    async _preUpdate(changed, options, userId) {
        if (!game.settings.get("pe", "automation.levelUpScreen") || (changed.system?.level?.exp ?? null) === null || changed.system.level.exp === this.system.level.exp)
            return super._preUpdate(changed, options, userId);

        const newLevel = calculateLevel(changed.system.level.exp, this.system.level.current);
        if (newLevel <= this.system.level.current) return super._preUpdate(changed, options, userId);

        // A GM giving experience leaves the window to the owning player, whose client makes
        // the whole update instead of this one (system/prompts.js).
        const player = game.user.isGM ? promptUserFor(this) : null;
        if (player && !player.isGM) {
            const { _id, ...changes } = changed;
            // false: the player left, the window opens here after all.
            const delegated = await queryUser(player, LEVEL_UP, { actorUuid: this.uuid, changes }, () => false);
            if (delegated !== false) return false;
        }

        const result = await this.#promptLevelUp({ newExp: changed.system.level.exp, newLevel });

        if (result) {
            if (result.changed) foundry.utils.mergeObject(changed, result.changed);
        }

        await super._preUpdate(changed, options, userId);

        if (!result) return;

        // Read against the species still held: the items are swapped just after.
        const { actorUpdate, tokenUpdate } = await this.#speciesChange(result.evolution);
        if (Object.keys(actorUpdate).length > 0) {
            foundry.utils.mergeObject(changed, foundry.utils.expandObject(actorUpdate));
        }
        await this.#updateTokens(tokenUpdate);
        await this.#applyLevelUpItems(result);
    }

    /**
     * Epopee: the level-up window opened from the sheet's "Évolutions" list, with no level
     * gained: evolve, undo an evolution, or spend the level-up points again. Nothing changes
     * if the window is closed without submitting.
     * @param {{uuid: string, slug: string}} targetStage the stage picked in the list
     * @returns {Promise<boolean>} whether the window was submitted
     */
    async openSpeciesChange(targetStage) {
        const result = await this.#promptLevelUp({
            newExp: this.system.level.exp,
            newLevel: this.system.level.current,
            targetStage
        });
        if (!result) return false;

        const { actorUpdate, tokenUpdate } = await this.#speciesChange(result.evolution);
        await this.update(foundry.utils.mergeObject(result.changed, foundry.utils.expandObject(actorUpdate)));
        await this.#updateTokens(tokenUpdate);
        await this.#applyLevelUpItems(result);
        return true;
    }

    #promptLevelUp(options) {
        return new Promise((resolve) => {
            new LevelUpForm(this, { ...options, resolve }).render(true);
        });
    }

    /**
     * What a change of species does to the actor and its tokens besides its items. Sprite,
     * token image and name only follow if they were still the previous species' own.
     */
    async #speciesChange(evolution) {
        const actorUpdate = {};
        const tokenUpdate = {};
        const previous = this.species;
        if (!evolution || evolution.slug === previous.slug) return { actorUpdate, tokenUpdate };

        const look = { gender: this.system.gender, shiny: this.system.shiny };
        const before = await getSpeciesImages(previous, look);
        const after = await getSpeciesImages(evolution, look);

        if (after.img && this.img === before.img) actorUpdate.img = after.img;
        if (after.tokenImg && this.prototypeToken.texture.src === before.tokenImg) {
            actorUpdate["prototypeToken.texture.src"] = after.tokenImg;
            tokenUpdate["texture.src"] = after.tokenImg;
        }

        if (sluggify(this.name) == previous.dexSlug || sluggify(this.name) == sluggify(previous.name)) {
            actorUpdate.name = Handlebars.helpers.capitalizeFirst(evolution.name);
            tokenUpdate.name = actorUpdate.name;
        }

        if (previous.system.size.sizeClass != evolution.system.size.sizeClass) {
            const { width, height } = tokenSize(evolution.system.size.sizeClass);
            actorUpdate["prototypeToken.width"] = tokenUpdate.width = width;
            actorUpdate["prototypeToken.height"] = tokenUpdate.height = height;
        }

        return { actorUpdate, tokenUpdate };
    }

    async #updateTokens(tokenUpdate) {
        if (Object.keys(tokenUpdate).length === 0) return;
        for (const token of this.getActiveTokens()) {
            await token.document.update(tokenUpdate);
        }
    }

    /** The species, moves, abilities and capabilities the level-up window settled on. */
    async #applyLevelUpItems(result) {
        const toAdd = [];
        const toRemove = [];

        if (result.evolution && result.evolution.slug !== this.species.slug) {
            toAdd.push(result.evolution.toObject());
        }

        toAdd.push(...(result.moves?.add ?? []));
        toRemove.push(...(result.moves?.remove ?? []).map(m => m.id ?? m._id));

        const removedAbilities = new Set((result.abilities?.remove ?? []).map(a => a.id ?? a._id));
        for (const ability of result.abilities?.add ?? []) {
            const currentAbility = this.itemTypes.ability.find(a => a.slug === ability.slug);
            // The window offers a tier only while it is empty. If the Pokémon holds an ability
            // there by now (another level-up, an edit made meanwhile), a second one is not stacked.
            if (tierOccupants(this.itemTypes.ability, ability.tier, removedAbilities, item => item === currentAbility).length > 0) {
                const name = fromUuidSync(ability.uuid, { strict: false })?.name ?? ability.slug;
                console.warn(`PokemonEpopee | ${this.uuid}: ${name} not added, the ${ability.tier} tier already has an ability.`);
                ui.notifications.warn(game.i18n.format("PTU.LevelUpForm.TierOccupied", { ability: name, tier: ability.tier }));
                continue;
            }
            if (currentAbility && !currentAbility.flags?.pe?.abilityChosen) {
                await currentAbility.update({
                    "flags.pe.abilityChosen": ability.tier
                });
            }
            else if (!currentAbility) {
                const newAbility = (await fromUuid(ability.uuid)).toObject();
                newAbility.flags.pe = foundry.utils.mergeObject(newAbility.flags?.pe ?? {}, {
                    abilityChosen: ability.tier
                });
                toAdd.push(newAbility);
            }
        }
        toRemove.push(...(result.abilities?.remove ?? []).map(a => a.id ?? a._id));

        toAdd.push(...(result.capabilities?.add ?? []));
        toRemove.push(...(result.capabilities?.remove ?? []));

        if (result.moves?.update?.length > 0) await this.updateEmbeddedDocuments("Item", result.moves.update);
        // Removing an item can take the items it granted with it.
        const ids = [...new Set(toRemove)].filter(id => this.items.has(id));
        if (ids.length > 0) await this.deleteEmbeddedDocuments("Item", ids);
        if (toAdd.length > 0) await this.createEmbeddedDocuments("Item", toAdd);

        // Epopee: a new species or a Capacity left behind changes the places of the Living Weapon.
        scheduleLivingWeaponCheck(this);
    }
}

export { PTUPokemonActor }