import { PTUItemSheet } from "../index.js";
import { localize } from "../../i18n.js";
import { formatSlug } from "../../../util/misc.js";
import { SKILL_GROUPS, SKILL_GROUP_OVERRIDES } from "../../skills/config.js";
import { PokemonGenerator } from "../../actor/pokemon/generator.js";
import { sharedDex } from "../../apps/dex/shared-dex.js";
import { hiddenElements } from "../../apps/species-visibility/visibility.js";
import { behaviorText, dietEntries, eggGroupLabels, habitatLabels, paragraphsHtml, typeLabel } from "./labels.js";
import { describePredicate, stagePredicate } from "../../actor/pokemon/evolution.js";
import { COMMON_APTITUDES, commonTip } from "../../actor/aptitudes.js";
import { skillTip } from "../../skills/preview.js";
import { DEFAULT_INTELLIGENCE } from "../../actor/pokemon/species-aptitudes.js";

/** The two stored jumps read as one Aptitude, the Saut (the higher of the two, as the actor sheets do). */
const JUMP_FIELDS = ["highJump", "longJump"];
/**
 * Stored fields that are no longer Aptitude ranks: Human Speak is an "other" Aptitude (a `capability` item),
 * and the Aisances (Naturewalk) no longer exist.
 */
const RETIRED_CAPABILITIES = ["humanSpeak", "naturewalk"];
/** The highest of the two stored jumps: what the Saut of the species is. */
const jumpOf = (capabilities = {}) => Math.max(...JUMP_FIELDS.map((key) => Number(capabilities?.[key]) || 0));

/**
 * Evolution predicate <-> the text of its field: simple statements comma-separated
 * ("self:gender:female, item:pierre-lune"), anything with an object as JSON.
 */
function predicateToText(predicate) {
    const list = stagePredicate({ predicate });
    if (!list.length) return "";
    return list.every((s) => typeof s === "string") ? list.join(", ") : JSON.stringify(list);
}
function predicateFromText(text) {
    const raw = String(text ?? "").trim();
    if (!raw) return [];
    if (raw.startsWith("[") || raw.startsWith("{")) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [parsed];
    }
    return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

const SIZE_FR = { Tiny: "Minuscule", Small: "Petit", Medium: "Moyen", Large: "Grand", Huge: "Énorme", Gigantic: "Gigantesque" };

/** Rank slug of a species skill (its number of dice), as the actor sheets name them. */
function rankSlug(value) {
    const rank = Number(value);
    if (!Number.isFinite(rank)) return "invalid";
    if (rank >= 8) return "virtuoso";
    if (rank >= 7) return "master";
    return ["pathetic", "pathetic", "untrained", "novice", "adept", "expert", "master"][Math.max(1, Math.round(rank))];
}

/** Name of a referenced item, from the compendium index when it is loaded. */
function nameOf(uuid, slug) {
    try {
        const entry = uuid ? fromUuidSync(uuid, { strict: false }) : null;
        if (entry?.name) return entry.name;
    } catch (_error) { /* not indexed */ }
    return slug ? formatSlug(slug) : "?";
}

/** A copy of a list of {uuid, slug} with the names to show. */
const named = (list) => (list ?? []).map((entry) => ({ ...entry, name: nameOf(entry.uuid, entry.slug) }));

/** The blocks closed by hand, kept by this browser for every species sheet. */
const FOLD_STORAGE = "pe.speciesFolds";
const closedLists = (() => {
    try {
        return new Set(JSON.parse(globalThis.localStorage?.getItem(FOLD_STORAGE) ?? "[]"));
    } catch (_error) {
        return new Set();
    }
})();
function saveClosedLists() {
    try {
        globalThis.localStorage?.setItem(FOLD_STORAGE, JSON.stringify([...closedLists]));
    } catch (_error) { /* storage unavailable: the choice lasts until the page is reloaded */ }
}

class PTUSpeciesSheet extends PTUItemSheet {
    /** @override */
    static get defaultOptions() {
        const options = super.defaultOptions;
        options.classes.push("species");
        // Epopee: room for the GM's behaviour column beside the tabs.
        options.width = game.user?.isGM ? 980 : 680;
        options.height = 760;
        options.resizable = true;
        options.tabs = [{ navSelector: ".tabs", contentSelector: ".pe-species-tabs-content", initial: "overview" }];
        options.dragDrop = [
            {dragSelector: ".item-list .item.ability-item.draggable", dropSelector: ".item-list .item.ability-item"},
            {dragSelector: ".item-list .item.move-item.draggable", dropSelector: ".item-list .item.move-item"},
            {dragSelector: undefined, dropSelector: '.evolution-item'},
            {dragSelector: undefined, dropSelector: '.pe-zone-drop'},
            {dragSelector: undefined, dropSelector: undefined}
        ]
        return options;
    }

    get isEditable() {
        // Epopee: a player cannot edit a species whose sheet still hides something from them.
        if(!game.user.isGM && Object.keys(hiddenElements(this.item)).length) return false;
        if(!game.settings.get("pe", "metagame.allowPlayersToEditSpecies")) {
            return game.user.isGM ? super.isEditable : false;
        }
        return super.isEditable;
    }

    /** @override */
    async getData() {
        const data = await super.getData();
        const system = this.item.system;

        data.types = [...Object.keys(CONFIG.PTU.data.typeEffectiveness).filter(type => type != "Untyped")];
        data.types.unshift("");
        if(!game.settings.get("pe", "homebrew.nuclearType")) data.types = data.types.filter(type => type != "Nuclear");
        if(!game.settings.get("pe", "homebrew.shadowType")) data.types = data.types.filter(type => type != "Shadow");

        data.view = (() => {
            // "full" : "entry";
            if(game.user.isGM) return "full";

            const permission = game.settings.get("pe", "metagame.dexPermissions");
            switch(permission) {
                case 1: throw new Error("Players may not open species sheets");
                case 2: return "entry";
                case 3: return this.item.actor?.isOwner ? "full" : "entry";
                case 4: {
                    // Epopee: the Pokédex is shared by the whole table.
                    return sharedDex().owned.has(this.item.dexSlug) ? "full" : "entry";
                }
                case 5: {
                    ui.notifications.warn(localize("PTU.Epopee.Notify.GmPromptMissing"));
                    return "entry";
                }
                case 6: return "full";
            }
            return "entry";
        })();
        data.full = data.view === "full";
        data.isGM = game.user.isGM;
        data.edit = data.editable && !data.editLocked;

        data.appId = this.appId;
        data.sizeClasses = Object.fromEntries(["", "Tiny", "Small", "Medium", "Large", "Huge", "Gigantic"].map(size => [size, size]));
        data.missingSelfStage = data.editable && !this.item.system.evolutions?.some(stage => stage.uuid === this.item.uuid);

        // Overview: who it is, what is said of it, what it is like outside a fight.
        const spriteKey = `${system.sprite?.default}|${system.number}|${system.form}|${this.item.name}`;
        if (this._spriteKey !== spriteKey) {
            this._sprite = await PokemonGenerator.getImage(this.item).catch(() => null);
            this._spriteKey = spriteKey;
        }
        data.spriteSrc = this._sprite || this.item.img;
        data.typeList = (system.types ?? []).filter(t => t && t !== "Untyped").map(type => ({ type, label: typeLabel(type) }));
        data.research = system.research ?? {};
        data.description = paragraphsHtml(system.dexentry);
        data.sections = this._researchSections(system.research);
        data.facts = this._facts(system);

        // Innate: stats, skills and Aptitudes, read the way the Trainer and Pokemon sheets show them.
        data.statList = ["hp", "atk", "def", "spatk", "spdef", "spd"].map(key => ({
            key,
            label: localize(`PTU.Stats.${key}`),
            value: system.stats?.[key] ?? 0
        }));
        data.statTotal = data.statList.reduce((sum, stat) => sum + (Number(stat.value) || 0), 0);
        data.skillGroups = this._skillGroups(system.skills);
        data.movement = this._aptitudes(system.capabilities);
        data.otherCapabilities = named(system.capabilities?.other);

        // Progression: Talents, moves, evolutions. Machine and tutor moves read as one list.
        data.lists = {
            basic: named(system.abilities?.basic),
            advanced: named(system.abilities?.advanced),
            high: named(system.abilities?.high),
            level: named(system.moves?.level),
            egg: named(system.moves?.egg),
            evolutions: named(system.evolutions).map((stage) => ({
                ...stage,
                predicateText: predicateToText(stage.predicate),
                predicateHint: describePredicate(stagePredicate(stage), (key, data) => game.i18n.format(key, data)).join(" · ")
            })),
            mastery: this._masteryMoves(system.moves)
        };

        // Before a scan, players see only what the "unscanned species sheets" menu allows.
        this._applyVisibility(data);

        // The GM's column, on every tab.
        if (game.user.isGM) {
            const TextEditor = foundry.applications.ux.TextEditor.implementation;
            data.gameplay = {
                html: system.gameplay?.behavior ? await TextEditor.enrichHTML(system.gameplay.behavior, { async: true, secrets: true }) : "",
                guaranteed: named(system.gameplay?.guaranteedMoves),
                raw: system.gameplay?.behavior ?? ""
            };
        }

        return data;
    }

    /** @override The name stays hidden in the title bar too until it may be shown. */
    get title() {
        if (game.user?.isGM) return super.title;
        return hiddenElements(this.item).name ? localize("PTU.Epopee.SpeciesVisibility.Unknown") : super.title;
    }

    /**
     * Blanks what the player may not see yet (see species-visibility/visibility.js).
     * Mechanical sections stay governed by the Dex permissions as well (data.full).
     */
    _applyVisibility(data) {
        const hidden = hiddenElements(this.item);
        data.hide = hidden;
        data.displayName = hidden.name ? localize("PTU.Epopee.SpeciesVisibility.Unknown") : this.item.name;
        data.snippet = hidden.snippet ? "" : (this.item.system.snippet ?? "");
        data.lockedText = localize("PTU.Epopee.SpeciesVisibility.Locked");
        if (!Object.keys(hidden).length) return;

        // Nothing hidden can be read back through an input.
        data.edit = false;
        if (hidden.sprite) data.spriteSrc = "icons/svg/mystery-man.svg";
        if (hidden.types) data.typeList = [];
        if (hidden.description) {
            data.description = "";
            data.research = { ...data.research, category: "" };
        }
        data.sections = data.sections.filter((section) => !hidden[section.key]);
        const FACT_ELEMENT = { habitats: "habitat", diet: "diet", eggGroups: "breeding", gender: "breeding", hatchRate: "breeding", height: "physical", weight: "physical" };
        data.facts = data.facts.filter((fact) => !hidden[FACT_ELEMENT[fact.key]]);
        if (hidden.habitat) data.facts.forEach((fact) => { fact.note = ""; });
        if (hidden.stats) { data.statList = []; data.statTotal = "?"; }
        if (hidden.skills) data.skillGroups = [];
        if (hidden.capabilities) { data.movement = []; data.otherCapabilities = []; }
        if (hidden.abilities) data.lists = { ...data.lists, basic: [], advanced: [], high: [] };
        if (hidden.moves) data.lists = { ...data.lists, level: [], egg: [], mastery: [] };
        if (hidden.evolutions) data.lists = { ...data.lists, evolutions: [] };
        else data.lists.evolutions = data.lists.evolutions.map((stage) => this._maskedStage(stage));
    }

    /** An evolution stage's name, hidden while that stage has not been scanned. */
    _maskedStage(stage) {
        if (stage?.uuid === this.item.uuid) return stage;
        let species = null;
        try { species = stage?.uuid ? fromUuidSync(stage.uuid, { strict: false }) : null; } catch { species = null; }
        const hidden = hiddenElements(species ?? { name: stage?.slug ?? "" });
        if (!hidden.evolutionNames) return stage;
        return { ...stage, name: localize("PTU.Epopee.SpeciesVisibility.Unknown"), slug: "", predicateText: "", predicateHint: "", masked: true };
    }

    /** Research notes from The World of Pokémon, as titled sections; empty ones left out. */
    _researchSections(research = {}) {
        if (!research) return [];
        const sections = [
            { key: "notes", icon: "fa-flask", html: paragraphsHtml(research.notes) },
            { key: "behavior", icon: "fa-paw", html: research.behavior ? `<p>${behaviorText(research.behavior)}</p>` : "" },
            { key: "diet", icon: "fa-utensils", html: paragraphsHtml(research.diet) },
            { key: "care", icon: "fa-hand-holding-heart", html: paragraphsHtml(research.care) },
            { key: "caution", icon: "fa-triangle-exclamation", html: paragraphsHtml(research.caution) },
            { key: "didYouKnow", icon: "fa-lightbulb", html: paragraphsHtml(research.didYouKnow) },
            {
                key: "scientific", icon: "fa-book-open",
                html: research.scientificName
                    ? `<p><i>${foundry.utils.escapeHTML(research.scientificName)}</i></p>${paragraphsHtml(research.etymology)}`
                    : ""
            }
        ];
        return sections.filter(s => s.html).map(s => ({ ...s, label: localize(`PTU.Epopee.SpeciesSheet.Section.${s.key}`) }));
    }

    /** What the species is like outside a fight, for the overview. */
    _facts(system) {
        const ratio = Number(system.breeding?.genderRatio);
        const gender = ratio === -1 || !Number.isFinite(ratio)
            ? localize("PTU.Epopee.SpeciesSheet.Genderless")
            : `${ratio} % ♂ · ${Math.round((100 - ratio) * 10) / 10} % ♀`;
        const sizeClass = system.size?.sizeClass;
        return [
            { key: "habitats", label: localize("SPECIES.Habitats"), value: habitatLabels(system.habitats).join(", "), note: system.research?.habitat ?? "" },
            { key: "diet", label: localize("SPECIES.Diet"), value: dietEntries(system.diet).map((entry) => entry.label).join(", "), parts: dietEntries(system.diet) },
            { key: "eggGroups", label: localize("SPECIES.EggGroups"), value: eggGroupLabels(system.breeding?.eggGroups).join(", ") },
            { key: "gender", label: localize("SPECIES.GenderRatio"), value: gender },
            { key: "hatchRate", label: localize("PTU.Epopee.ItemSheet.Species.HatchRate"), value: Number(system.breeding?.hatchRate) > 0 ? localize("PTU.Epopee.SpeciesSheet.Days", { days: system.breeding.hatchRate }) : "—" },
            { key: "height", label: localize("SPECIES.Height"), value: `${system.size?.height ?? "?"} m${sizeClass ? ` · ${game.i18n.lang?.startsWith("fr") ? SIZE_FR[sizeClass] ?? sizeClass : sizeClass}` : ""}` },
            { key: "weight", label: localize("SPECIES.Weight"), value: `${system.size?.weight ?? "?"} kg · ${localize("SPECIES.WeightClass")} ${system.size?.weightClass ?? "?"}` }
        ].filter(f => f.value);
    }

    /**
     * The Aptitudes of the species, as the sheet lists them. The two stored jumps are one Saut (edited as one:
     * see `_updateObject`). Each has the tooltip of the actor sheets, whatever its value; one that is 0 is greyed.
     */
    _aptitudes(capabilities = {}) {
        const entries = [];
        let jumpDone = false;
        for (const [key, value] of Object.entries(capabilities ?? {})) {
            if (["other", ...RETIRED_CAPABILITIES].includes(key)) continue;
            const isJump = JUMP_FIELDS.includes(key);
            if (isJump) {
                if (jumpDone) continue;
                jumpDone = true;
            }
            const aptitude = isJump ? "jump" : key;
            const definition = COMMON_APTITUDES.find((entry) => entry.key === aptitude);
            const labelKey = `SPECIES.${key.charAt(0).toUpperCase()}${key.slice(1)}`;
            const label = isJump ? localize("jump") : (game.i18n.has(labelKey) ? game.i18n.localize(labelKey) : formatSlug(key));
            const number = isJump ? jumpOf(capabilities) : Number(value) || 0;
            // An Intelligence left at 0 is "Normal": it is read, and shown, as the default rank.
            const shown = aptitude === "intelligence" && !number ? DEFAULT_INTELLIGENCE : number;
            entries.push({
                key: aptitude,
                field: aptitude,
                value: number,
                shown,
                label,
                zero: shown === 0,
                tip: definition ? { ...commonTip(definition, shown), title: label } : null
            });
        }
        return entries;
    }

    /** The skills by group, with the rank names and colours of the actor sheets. */
    _skillGroups(skills = {}) {
        const groups = SKILL_GROUPS.map(group => ({ ...group, skills: [] }));
        for (const [key, skill] of Object.entries(skills ?? {})) {
            const rank = rankSlug(skill?.value);
            const groupId = SKILL_GROUP_OVERRIDES[key] ?? skill?.type ?? "body";
            const group = groups.find(g => g.id === groupId) ?? groups[0];
            group.skills.push({
                key,
                type: group.id,
                label: localize(`PTU.Skills.${key}`),
                rank,
                rankLabel: localize(`PTU.Skill${rank.charAt(0).toUpperCase()}${rank.slice(1)}`),
                value: skill?.value ?? 1,
                modifier: skill?.modifier ?? 0,
                // The recap of the roll this rank and modifier give, on the idle zones of the row.
                tip: skillTip({
                    title: localize(`PTU.Skills.${key}`),
                    rankLabel: localize(`PTU.Skill${rank.charAt(0).toUpperCase()}${rank.slice(1)}`),
                    dice: skill?.value ?? 1,
                    modifier: skill?.modifier ?? 0
                })
            });
        }
        return groups.filter(group => group.skills.length);
    }

    /**
     * "Capacités de Maîtrise": the machine (CT/CS) and tutor lists read as one, each move
     * once. Both stored lists are kept as they are; `sources` says which hold the move.
     */
    _masteryMoves(moves = {}) {
        const merged = new Map();
        for (const subtype of ["tutor", "machine"]) {
            for (const move of moves?.[subtype] ?? []) {
                const key = move.slug || move.uuid;
                const known = merged.get(key) ?? [...merged.values()].find(m => move.uuid && m.uuid === move.uuid);
                if (known) {
                    if (!known.sources.includes(subtype)) known.sources.push(subtype);
                    continue;
                }
                merged.set(key, { uuid: move.uuid, slug: move.slug, name: nameOf(move.uuid, move.slug), sources: [subtype] });
            }
        }
        return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
    }

    /** @override */
    activateListeners(html) {
        super.activateListeners(html);

        if(this.isEditable) {
            this._fillSuggestions(html);
            html.find("input.species-add-input").on("change", (event) => this._onAddByName(event));
            html.find("button.species-add-self").on("click", (event) => {
                event.preventDefault();
                const evolutions = [...(this.item.system.evolutions ?? []), {level: 1, slug: this.item.slug, uuid: this.item.uuid, other: {restrictions: []}}];
                return this.item.update({"system.evolutions": evolutions});
            });
        }
        else html.find(".species-add").remove();

        html.find('.item[data-item-uuid] .item-name').on('click', async (event) => {
            event.preventDefault();

            const uuid = event.currentTarget.parentElement.dataset.itemUuid;
            if(!uuid) return;

            const item = await fromUuid(uuid);
            if(item) item.sheet.render(true);
        });

        html.find('.capability-item .item-control.item-delete').on('click', (event) => {
            event.preventDefault();

            const uuid = event.currentTarget.parentElement.parentElement.dataset.itemUuid;
            if(!uuid) return;

            const items = this.item.system.capabilities.other?.filter(item => item.uuid != uuid) ?? [];
            return this.item.update({"system.capabilities.other": items});
        });

        html.find('.ability-item .item-control.item-delete').on('click', (event) => {
            event.preventDefault();

            const {itemUuid, itemSubtype} = event.currentTarget.parentElement.parentElement.dataset;
            if(!itemUuid || !itemSubtype) return;

            const abilities = this.item.system.abilities;
            abilities[itemSubtype] = abilities[itemSubtype]?.filter(item => item.uuid != itemUuid) ?? [];
            return this.item.update({"system.abilities": abilities});
        });

        html.find('.move-item .item-control.item-delete').on('click', (event) => {
            event.preventDefault();

            const {itemUuid, itemSubtype, itemSlug} = event.currentTarget.parentElement.parentElement.dataset;
            if(!itemUuid || !itemSubtype) return;

            const moves = this.item.system.moves;
            // Epopee: a "Maîtrise" move may be stored in the machine list, the tutor list or both.
            const subtypes = itemSubtype === "mastery" ? ["machine", "tutor"] : [itemSubtype];
            for (const subtype of subtypes) {
                moves[subtype] = moves[subtype]?.filter(item => item.uuid != itemUuid && (!itemSlug || item.slug != itemSlug)) ?? [];
            }
            return this.item.update({"system.moves": moves});
        });

        html.find('.guaranteed-item .item-control.item-delete').on('click', (event) => {
            event.preventDefault();
            const { itemUuid } = event.currentTarget.closest("[data-item-uuid]").dataset;
            const guaranteed = (this.item.system.gameplay?.guaranteedMoves ?? []).filter(m => m.uuid !== itemUuid);
            return this.item.update({ "system.gameplay.guaranteedMoves": guaranteed });
        });

        html.find('.evolution-item .item-control.item-delete').on('click', (event) => {
            event.preventDefault();

            const {itemUuid} = event.currentTarget.parentElement.parentElement.dataset;
            if(!itemUuid) return;

            const evolutions = this.item.system.evolutions;
            evolutions.splice(evolutions.findIndex(e => e.uuid == itemUuid), 1);
            return this.item.update({"system.evolutions": evolutions});
        });

        html.find('.evolution-item .item-control.sub-item-delete').on('click', (event) => {
            event.preventDefault();

            const {itemUuid, itemIndex} = event.currentTarget.parentElement.parentElement.dataset;
            if(!itemUuid || !itemIndex) return;

            const evolutions = this.item.system.evolutions;
            if(!evolutions[itemIndex].other?.evolutionItem) return;

            evolutions[itemIndex].other.evolutionItem = undefined;
            return this.item.update({"system.evolutions": evolutions});
        });

        html.find('.item-list, .pe-zone-drop').on('dragover', (event) => {
            event.preventDefault();
            event.currentTarget.classList.add("dragover");
        });

        html.find('.item-list, .pe-zone-drop').on('dragleave', (event) => {
            event.preventDefault();
            event.currentTarget.classList.remove("dragover");
        });

        // The blocks (every section of the three tabs) and the lists (Talents, Capacités, évolutions) fold away:
        // open by default, the ones closed by hand stay closed across renders, sheets and sessions.
        html.find("details[data-list-key]").each((_, details) => {
            details.open = !closedLists.has(details.dataset.listKey);
            details.addEventListener("toggle", () => {
                if (details.open) closedLists.delete(details.dataset.listKey);
                else closedLists.add(details.dataset.listKey);
                saveClosedLists();
            });
        });

        // Remember which sub-menus are open across renders.
        this._openDetails ??= new Set();
        html.find("details[data-key]").each((_, details) => {
            if (this._openDetails.has(details.dataset.key)) details.open = true;
            details.addEventListener("toggle", () => {
                if (details.open) this._openDetails.add(details.dataset.key);
                else this._openDetails.delete(details.dataset.key);
            });
        });

        $(html).find('.linked-item').each(async (i, element) => {
			await CONFIG.PTU.util.Enricher.enrichContentLinks(element);
		});
    }

    get allowedDropTypes() {
        return ["capability", "ability", "move", "item", "species"]
    }

    /**
     * Add a capability, ability, move, evolution stage or evolution item to the species.
     * @param {Item} item
     * @param {object} [target] where it was dropped or typed
     */
    async _addDocument(item, {itemType, itemSubtype, index, level, zone} = {}) {
        if(!this.allowedDropTypes.includes(item.type)) return;
        // Epopee: the move a wild one always knows, dropped on the GM column.
        if (zone === "guaranteed") {
            if (item.type !== "move") return;
            const guaranteed = this.item.system.gameplay?.guaranteedMoves ?? [];
            if (guaranteed.some(m => m.uuid === item.uuid)) return;
            return this.item.update({ "system.gameplay.guaranteedMoves": [...guaranteed, { slug: item.slug, uuid: item.uuid }] });
        }
        switch(item.type) {
            case "capability": {
                const otherCapabilities = this.item.system.capabilities.other ?? [];
                if(otherCapabilities.find(c => c.slug == item.slug)) return;

                otherCapabilities.push({slug: item.slug, uuid: item.uuid});
                return this.item.update({"system.capabilities.other": otherCapabilities});
            }
            case "ability": {
                const abilities = this.item.system.abilities;

                if(abilities.basic?.find(a => a.slug == item.slug)) return;
                if(abilities.advanced?.find(a => a.slug == item.slug)) return;
                if(abilities.high?.find(a => a.slug == item.slug)) return;

                // If the drop was targeted on a specific subtype, add the ability to that subtype
                if(itemType == "ability" && itemSubtype) {
                    abilities[itemSubtype].push({slug: item.slug, uuid: item.uuid});
                }
                // Otherwise add it to basic
                else {
                    abilities.basic.push({slug: item.slug, uuid: item.uuid});
                }

                return this.item.update({"system.abilities": abilities});
            }
            case "move": {
                const moves = this.item.system.moves;
                // Epopee: the "Maîtrise" list is stored as tutor moves.
                if (itemSubtype === "mastery") itemSubtype = "tutor";

                // If the drop was targeted on a specific subtype, add the move to that subtype
                if(itemType == "move" && itemSubtype && itemSubtype != "level") {
                    if(moves[itemSubtype]?.find(m => m.slug == item.slug)) return;
                    if(itemSubtype === "tutor" && moves.machine?.find(m => m.slug == item.slug)) return;
                    moves[itemSubtype].push({uuid: item.uuid, slug: item.slug});

                    this.dragMove = item.slug;
                }
                // Otherwise add it to level
                else {
                    if(moves.level?.find(m => m.slug == item.slug)) return;
                    if(this.dragMove == item.slug) {
                        this.dragMove = null;
                        return;
                    }
                    moves.level.unshift({uuid: item.uuid, slug: item.slug, level: Number(level) || 1});
                }

                return this.item.update({"system.moves": moves});
            }
            case "species": {
                const evolutions = this.item.system.evolutions;
                if(evolutions.find(e => e.slug == item.slug)) return;

                const level = item.system?.evolutions?.find(e => e.slug == item.slug)?.level ?? 0;
                const evolutionItem = item.system?.evolutions?.find(e => e.slug == item.slug)?.other?.evolutionItem ?? undefined;
                const restrictions = item.system?.evolutions?.find(e => e.slug == item.slug)?.other?.restrictions ?? [];
                const predicate = foundry.utils.deepClone(item.system?.evolutions?.find(e => e.slug == item.slug)?.predicate ?? []);

                evolutions.push({level, slug: item.slug, uuid: item.uuid, predicate, other: {
                    evolutionItem,
                    restrictions
                }});
                return this.item.update({"system.evolutions": evolutions});
            }
            case "item": {
                if(index === undefined) return;

                const evolutions = this.item.system.evolutions;
                if(evolutions[index]?.other?.evolutionItem?.slug == item.slug) return;

                evolutions[index].other.evolutionItem = {slug: item.slug, uuid: item.uuid};
                return this.item.update({"system.evolutions": evolutions});
            }
        }
    }

    /** Fill the name fields' suggestions: world items first, then every Item compendium. */
    async _fillSuggestions(html) {
        const types = {ability: "ability", move: "move", capability: "capability", evolution: "species"};
        this.suggestions = {};
        const found = Object.fromEntries(Object.values(types).map(type => [type, new Map()]));
        const add = (type, name, uuid) => {
            const key = name.trim().toLocaleLowerCase();
            if(found[type] && !found[type].has(key)) found[type].set(key, {name, uuid});
        };
        for(const item of game.items) add(item.type, item.name, item.uuid);
        for(const pack of game.packs.filter(p => p.documentName === "Item")) {
            for(const entry of await pack.getIndex()) add(entry.type, entry.name, entry.uuid ?? `Compendium.${pack.collection}.Item.${entry._id}`);
        }
        for(const [list, type] of Object.entries(types)) {
            this.suggestions[list] = found[type];
            const options = [...found[type].values()].map(({name}) => `<option value="${foundry.utils.escapeHTML(name)}"></option>`).join("");
            const datalist = html.find(`datalist[id="${this.appId}-species-add-${list}"]`);
            datalist.html(options);
        }
        html.find("input.species-add-input").each((_, input) => input.setAttribute("list", `${this.appId}-species-add-${input.dataset.itemType}`));
    }

    async _onAddByName(event) {
        event.preventDefault();
        // The field is not part of the species: keep the form from submitting it.
        event.stopPropagation();
        const {itemType, itemSubtype} = event.currentTarget.dataset;
        const name = event.currentTarget.value.trim();
        if(!name) return;
        const entry = this.suggestions?.[itemType]?.get(name.toLocaleLowerCase());
        const item = entry ? await fromUuid(entry.uuid) : null;
        if(!item) return ui.notifications.warn(game.i18n.format("PTU.Epopee.ItemList.NameNotFound", {name}));
        this.dragMove = null;
        event.currentTarget.value = "";
        return this._addDocument(item, {itemType, itemSubtype});
    }

    /** @override */
    _onDragStart(event) {
        const li = event.currentTarget;
        const { itemUuid, itemSlug, itemType, itemSubtype, itemIndex, itemLevel } = li.dataset;

        event.dataTransfer.setData('text/plain', JSON.stringify({
            uuid: itemUuid,
            slug: itemSlug,
            type: itemType,
            subtype: itemSubtype,
            index: itemIndex,
            level: itemLevel
        }));
    }

    /** @override */
    async _onDrop(event) {
        // Epopee: a drop on a zone of its own (guaranteed move) stops here, before the
        // sheet-wide handler adds the same move to the level-up list.
        const zoneTarget = event.currentTarget?.classList?.contains("pe-zone-drop") ? event.currentTarget : null;
        if (zoneTarget) event.stopPropagation();

        const data = JSON.parse(event.dataTransfer.getData('text/plain'));
        $(event.currentTarget)?.find('.item-list')?.removeClass("dragover");
        zoneTarget?.classList.remove("dragover");

        // Compendium / World items
        if(data.type == "Item" && data.uuid) {
            const item = await fromUuid(data.uuid);

            if(!item) return;
            if(!this.allowedDropTypes.includes(item.type)) return;


            const {itemType, itemSubtype, index, zone} = event.currentTarget?.dataset ?? {};
            return this._addDocument(item, {itemType, itemSubtype, index, level: data.level, zone});
        }

        // If there is no current Target this already ran so ignore
        if(!event.currentTarget?.dataset?.itemType && !event.currentTarget?.dataset?.zone) return;

        if(data.type == "ability") {
            const {subtype, index} = data;
            const {itemType, itemIndex, zone, subZone} = event.currentTarget.dataset;
            let {itemSubtype} = event.currentTarget.dataset;

            if(itemType != "ability") {
                if(zone != "ability") return;

                if(!itemSubtype) itemSubtype = subZone;
            }

            // re-order
            if(itemSubtype == subtype) {
                const abilities = this.item.system.abilities;
                const ability = abilities[subtype][index];
                if(!ability) return;
                abilities[subtype].splice(index, 1);
                abilities[subtype].splice(itemIndex, 0, ability);
                return this.item.update({"system.abilities": abilities});
            }
            // move to different category
            else {
                const abilities = this.item.system.abilities;
                const ability = abilities[subtype][index];
                if(!ability || abilities[itemSubtype].find(a => a.slug == ability.slug)) return;
                abilities[subtype].splice(index, 1);
                if(itemIndex) abilities[itemSubtype].splice(itemIndex, 0, ability);
                else abilities[itemSubtype].push(ability);
                return this.item.update({"system.abilities": abilities});
            }

        }

        if(data.type == "move") {
            const {subtype, index} = data;
            const {itemType, itemIndex, zone, subZone} = event.currentTarget.dataset;
            let { itemSubtype } = event.currentTarget.dataset;
            // Epopee: the merged "Maîtrise" list is neither ordered nor indexed.
            if (subtype === "mastery" || itemSubtype === "mastery" || subZone === "mastery") return;

            const localItem = this.item.system.moves[subtype][index];
            const realItem = await fromUuid(data.uuid);
            if(localItem?.slug != realItem?.slug) {
                if(!realItem || realItem.type != "move") return;

                const moves = this.item.system.moves;
                if(itemSubtype == "level") {
                    moves[itemSubtype].unshift({slug: realItem.slug, uuid: realItem.uuid, level: Number(data.level) || 1});
                    moves[itemSubtype] = moves[itemSubtype].sort((a, b) => a.level - b.level);
                }
                else {
                    moves[itemSubtype].push({slug: realItem.slug, uuid: realItem.uuid});
                }
                return this.item.update({"system.moves": moves});
            }

            if(itemType != "move") {
                if(zone != "move") return;

                if(!itemSubtype) itemSubtype = subZone;
            }

            // re-order
            if(itemSubtype == subtype) {
                const moves = this.item.system.moves;
                const move = moves[subtype][index];
                if(!move) return;
                moves[subtype].splice(index, 1);
                moves[subtype].splice(itemIndex, 0, move);
                return this.item.update({"system.moves": moves});
            }
            // move to different category
            else {
                const moves = this.item.system.moves;
                const move = moves[subtype][index];
                if(!move || moves[itemSubtype].find(m => m.slug == move.slug)) return;
                if(subtype == "level") {
                    delete move.level;
                }
                if(itemSubtype == "level") {
                    move.level = 1;
                }
                moves[subtype].splice(index, 1);
                if(itemIndex) moves[itemSubtype].splice(itemIndex, 0, move);
                else moves[itemSubtype].push(move);
                return this.item.update({"system.moves": moves});
            }
        }
    }

    /** @override */
    _updateObject(event, formData) {
        const expanded = foundry.utils.expandObject(formData);
        expanded.system ??= {};

        if(expanded.system.type) {
            const types = [...new Set(Object.values(expanded.system.type))].filter(type => type != "Untyped" && type != "");
            if(types.length == 0) types.push("Untyped");
            expanded.system.types = types;
            delete expanded.system.type;
        }

        // Comma-separated fields; an emptied one is an empty list.
        const list = (value) => (Array.isArray(value) ? value : String(value ?? "").split(",")).map(v => String(v).trim()).filter(Boolean);
        for(const [parent, key] of [[expanded.system.breeding, "eggGroups"], [expanded.system, "habitats"], [expanded.system, "diet"]]) {
            if(parent && parent[key] !== undefined) parent[key] = list(parent[key]);
        }

        // Epopee: one Saut field stands for both stored jumps; it only writes them when the player changed it.
        if (expanded.system.capabilities && "jump" in expanded.system.capabilities) {
            const jump = Math.max(0, Number(expanded.system.capabilities.jump) || 0);
            delete expanded.system.capabilities.jump;
            if (jump !== jumpOf(this.item.system.capabilities)) {
                for (const field of JUMP_FIELDS) expanded.system.capabilities[field] = jump;
            }
        }

        if(expanded.system.moves?.level) {
            const moves = Object.values(expanded.system.moves.level)
                .map(move => {
                    if(!move.level) move.level = 1;
                    if(move.level && !isNaN(Number(move.level))) {
                        move.level = Number(move.level);
                    }
                    else {
                        if(""+move.level.toLowerCase() != "evo" ) move.level = "Evo";
                    }
                    return move;
                })
                .sort((a, b) => {
                    // if both levels are numbers compare
                    if(!isNaN(Number(a.level)) && !isNaN(Number(b.level))) {
                        return Number(a.level) - Number(b.level);
                    }
                    // if one of them is the string 'evo' put it first
                    if((""+a.level).toLowerCase() == "evo") return -1;
                    if((""+b.level).toLowerCase() == "evo") return 1;

                    // otherwise throw error
                    throw new Error("Invalid level");
                });
            expanded.system.moves.level = moves;
        }

        if(expanded.system.evolutions) {
            const evolutions = Object.values(expanded.system.evolutions)
                .map(evolution => {
                    if(evolution.level && !isNaN(Number(evolution.level))) {
                        evolution.level = Number(evolution.level);
                    }
                    else {
                        evolution.level = 1;
                    }
                    return evolution;
                });
            for(let i = 0; i < evolutions.length; i++) {
                evolutions[i].other ??= {};
                evolutions[i].other.restrictions = list(evolutions[i].other.restrictions);
                evolutions[i].other.evolutionItem = this.item.system.evolutions[i].other?.evolutionItem;
                // Epopee: the optional predicate (actor/pokemon/evolution.js), typed in its field.
                if ("predicateText" in evolutions[i]) {
                    try {
                        evolutions[i].predicate = predicateFromText(evolutions[i].predicateText);
                    }
                    catch (_error) {
                        ui.notifications.error(game.i18n.format("PTU.Epopee.Evolution.InvalidPredicate", { text: evolutions[i].predicateText }));
                        evolutions[i].predicate = foundry.utils.deepClone(this.item.system.evolutions[i]?.predicate ?? []);
                    }
                    delete evolutions[i].predicateText;
                }
                else evolutions[i].predicate = foundry.utils.deepClone(this.item.system.evolutions[i]?.predicate ?? []);
            }

            expanded.system.evolutions = evolutions.sort((a, b) => a.level - b.level);
        }

        return super._updateObject(event, foundry.utils.flattenObject(expanded));
    }

    /** @override */
    _canUserView(user) {
        return true;
    }
}

export { PTUSpeciesSheet }
