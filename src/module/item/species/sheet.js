import { PTUItemSheet } from "../index.js";
import { localize } from "../../i18n.js";

class PTUSpeciesSheet extends PTUItemSheet {
    /** @override */
    static get defaultOptions() {
        const options = super.defaultOptions;
        options.classes.push("species");
        options.height = 600;
        options.dragDrop = [
            {dragSelector: ".item-list .item.ability-item.draggable", dropSelector: ".item-list .item.ability-item"},
            {dragSelector: ".item-list .item.move-item.draggable", dropSelector: ".item-list .item.move-item"},
            {dragSelector: undefined, dropSelector: '.evolution-item'},
            {dragSelector: undefined, dropSelector: undefined}
        ]
        return options;
    }

    get isEditable() {
        if(!game.settings.get("pe", "metagame.allowPlayersToEditSpecies")) {
            return game.user.isGM ? super.isEditable : false;
        }
        return super.isEditable;
    }

    /** @override */
    async getData() {
        const data = await super.getData();
        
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
                    if(!game.user.character) ui.notifications.warn("PTU.UserNeedsToOwnCharacter", {localize: true})
                    if(!game.user.character?.system.dex?.owned?.length) return "entry";
                    if(game.user.character.system.dex.owned.find(slug => slug == this.item.dexSlug)) return "full";
                    return "entry";
                }
                case 5: {
                    ui.notifications.warn(localize("PTU.Epopee.Notify.GmPromptMissing"));
                    return "entry";
                }
                case 6: return "full";
            }
            return "entry";
        })();

        data.appId = this.appId;
        data.sizeClasses = Object.fromEntries(["", "Tiny", "Small", "Medium", "Large", "Huge", "Gigantic"].map(size => [size, size]));
        data.missingSelfStage = data.editable && !this.item.system.evolutions?.some(stage => stage.uuid === this.item.uuid);

        return data;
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

            const {itemUuid, itemSubtype} = event.currentTarget.parentElement.parentElement.dataset;
            if(!itemUuid || !itemSubtype) return;

            const moves = this.item.system.moves;
            moves[itemSubtype] = moves[itemSubtype]?.filter(item => item.uuid != itemUuid) ?? [];
            return this.item.update({"system.moves": moves});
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

        html.find('.item-list').on('dragover', (event) => {
            event.preventDefault();
            event.currentTarget.classList.add("dragover");
        });

        html.find('.item-list').on('dragleave', (event) => {
            event.preventDefault();
            event.currentTarget.classList.remove("dragover");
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
    async _addDocument(item, {itemType, itemSubtype, index, level} = {}) {
        if(!this.allowedDropTypes.includes(item.type)) return;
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

                // If the drop was targeted on a specific subtype, add the move to that subtype
                if(itemType == "move" && itemSubtype && itemSubtype != "level") {
                    if(moves[itemSubtype]?.find(m => m.slug == item.slug)) return;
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

                evolutions.push({level, slug: item.slug, uuid: item.uuid, other: {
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
        const data = JSON.parse(event.dataTransfer.getData('text/plain'));
        $(event.currentTarget)?.find('.item-list')?.removeClass("dragover");

        // Compendium / World items
        if(data.type == "Item" && data.uuid) {
            const item = await fromUuid(data.uuid);

            if(!item) return;
            if(!this.allowedDropTypes.includes(item.type)) return;


            const {itemType, itemSubtype, index} = event.currentTarget?.dataset ?? {};
            return this._addDocument(item, {itemType, itemSubtype, index, level: data.level});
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
        for(const [parent, key] of [[expanded.system.capabilities, "naturewalk"], [expanded.system.breeding, "eggGroups"], [expanded.system, "habitats"], [expanded.system, "diet"]]) {
            if(parent && parent[key] !== undefined) parent[key] = list(parent[key]);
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