import { ItemSummaryRenderer } from "../sheet/item-summary.js";
import { activateStatusListeners } from "../../statuses/sheet-buttons.js";
import { quickActionsHeaderButton } from "../quick-actions.js";
import { InventoryConfigSheet } from "../sheet/inventory-config.js";
import { PTUPartySheet } from "../../apps/party/sheet.js";
import { Statistic } from "../../system/statistic/index.js";
import { PTUDexSheet } from "../../apps/dex/sheet.js";
import { PTUActorSheet } from "../sheet.js";
import { activateFolds } from "../sheet/folds.js";
import { bindLinkedFields, prepareCommonMoves, prepareEpopeeSheetData, skillOptions } from "../epopee-sheet.js";
import { runOriginWizard } from "./origin-wizard.js";
import { PERIODS, resetUses } from "../../usage/engine.js";
import { localize } from "../../i18n.js";
import { isMaxControlOverridden, maxControlLevel } from "./progression.js";
import { clampStages } from "../../combat-math/formula.js";
import { SheetLayoutConfig, applySheetLayout } from "../sheet/sheet-layout.js";
import { DROP_CATEGORY, canViewInventory, getCategoryLinks, ownerActor, prepareLinkedSections, promptConfigureSection } from "../sheet/inventory-sections.js";
import { giveItem, transferItem } from "../sheet/inventory-transfer.js";
import { splitClassMoves } from "../class-moves.js";
import { stripTraitNumber } from "../../item/feat/numbering.js";
import { createItemsOn, updateItemsOn } from "../../system/gm-relay.js";
import { activateMoveTooltips } from "../../item/move/tooltips.js";
import { prepareAptitudes, resetManualModifier } from "../aptitudes.js";

export class PTUCharacterSheet extends PTUActorSheet {

	/** @override */
	static get defaultOptions() {
		const options = foundry.utils.mergeObject(super.defaultOptions, {
			classes: ['pe', 'sheet', 'actor', 'gen8'],
			template: 'systems/pe/static/templates/actor/trainer-sheet.hbs',
			width: 1200,
			height: 635,
			tabs: [{
				navSelector: '.tabs',
				contentSelector: '.sheet-body',
				initial: 'stats'
			}],
			// submitOnChange already sends every edit as it is made; submitting the whole form again on close
			// rewrote derived fields and re-prepared the actor while the window was closing (the freeze).
			submitOnClose: false,
			submitOnChange: true,
			// Each tab scrolls on its own since the merge, so remembering the scroll of
			// `.sheet-body` restored a position nothing uses: with submitOnChange, every
			// combat-stage click or item drop re-rendered and jumped back to the top.
			scrollY: [".sheet-body", ".tab.details"]
		});

		// If compact style is enabled
		if (true) {
			options.classes.push('compact');
			options.template = 'systems/pe/static/templates/actor/trainer-sheet-compact.hbs';
			options.width = 980;
			options.height = 650;
		}

		return options;
	}

	get ballStyle() {
		return this.actor.flags.pe.theme || "default";
	}

	/* -------------------------------------------- */

	/** @override */
	async getData() {
		const data = await super.getData();
		data.dtypes = ['String', 'Number', 'Boolean'];

		// Prepare items.
		if (this.actor.type == 'character') {
			// TODO: make this pure
			await this._prepareCharacterItems(data);
		}
		// TODO: merge this into _prepareCharacterItems
		data['totalWealth'] = this.actor.itemTypes.item.reduce((total, item) => total + (!isNaN(Number(item.system.cost)) ? Number(item.system.cost) * (Number(item.system.quantity) ?? 0) : 0), Number(this.actor.system.money));

		data["ballStyle"] = this.ballStyle;

		// Epopee: the names this actor gave its inventory sections, and the sections that
		// show another character's inventory instead of items of their own.
		const linked = prepareLinkedSections(this.actor);
		data.categoryLabels = linked.labels;
		data.linkedActorIds = linked.actorIds;
		if (data.items_categorized) {
			for (const [category, items] of Object.entries(linked.items)) data.items_categorized[category] = items;
		}

		// Setup Item Columns
		if (this.actor.getFlag("pe", "itemColumns") === undefined) {
			const columns = { one: [DROP_CATEGORY, "Key", "Medical", "Misc"], two: ["Pokemon Items", "PokeBalls", "TMs", "Money"], available: ["Equipment", "Food"] };
			this.actor.setFlag("pe", "itemColumns", columns)
			data.columns = columns;
		}
		else data.columns = this.actor.getFlag("pe", "itemColumns");

		// Epopee: dropped items land in "Temporaire", so an existing layout needs a place
		// for it. Top of the left column, once - if it was moved or disabled since, that
		// choice stands.
		const { one = [], two = [], available = [] } = data.columns ?? {};
		if (![...one, ...two, ...available].includes(DROP_CATEGORY)) {
			data.columns = { ...data.columns, one: [DROP_CATEGORY, ...one] };
			if (this.actor.isOwner) this.actor.setFlag("pe", "itemColumns", data.columns);
		}

		const IWR = this.actor.iwr;
		data.effectiveness = {
			weaknesses: [],
			resistances: [],
			immunities: []
		}
		for(const [type, value] of Object.entries(IWR.all)) {
			if(value === 0) {
				data.effectiveness.immunities.push({type: type.capitalize(), value: IWR.getRealValue(type)});
				continue;
			}
			if(value > 1) {
				data.effectiveness.weaknesses.push({type: type.capitalize(), value: IWR.getRealValue(type)});
				continue;
			}
			if(value < 1) {
				data.effectiveness.resistances.push({type: type.capitalize(), value: IWR.getRealValue(type)});
				continue;
			}
		}

		data.epopee = this._prepareEpopeeData();

		return data;
	}

	/**
	 * Trainer-side Epopee sheet data. The stats half (Fragments, STAB, MdS gauges, the
	 * three skill groups) is shared with the Pokemon sheet; everything below it is
	 * specific to Trainers.
	 */
	_prepareEpopeeData() {
		const level = this.actor.system.level?.current ?? 1;
		const ep = this.actor.system.epopee ?? {};

		// "Niveau maximum de controle des Pokemon, defini par le level." The override is
		// a deliberate escape hatch: empty means "follow the level". Shared with the
		// Training roll's warning (character/progression.js).
		const maxControl = maxControlLevel(this.actor);

		// "Systeme de limite de place ... Une instance d'un objet peut etre configuree
		// Free Slot pour ne pas prendre de place." Whether a stack counts per copy or as
		// one slot is the world's "inventoryCountMode" setting.
		const items = this.actor.itemTypes.item ?? [];
		const perItem = game.settings.get("pe", "inventoryCountMode") === "types";
		const slotsUsed = items.reduce(
			(n, i) => n + (i.system.free ? 0 : (perItem ? 1 : (Number(i.system.quantity) || 1))),
			0
		);
		const slotsMax = Number(ep.itemSlots ?? 20);

		return {
			...prepareEpopeeSheetData(this.actor, { includeFlavours: false }),
			maxControlLevel: maxControl,
			// Common Aptitudes with their tooltip, and the Mechanics rows.
			aptitudes: prepareAptitudes(this.actor, { showAll: this._showAllAptitudes }),
			maxControlOverridden: isMaxControlOverridden(this.actor),
			hideExperience: ep.hideExperience === true,
			listOrder: this._prepareListOrder(),
			slotsUsed,
			slotsMax,
			slotsOver: slotsUsed > slotsMax,
			origin: ep.origin ?? { slug: "", name: "", choice: "", description: "", granted: false },
			narrative: ep.narrative ?? {},
			// "pastille pour notifier qu'il y a des trucs a faire : X Stat a repartir,
			// Y feature a placer, Z edge a choisir."
			//
			// Stats come from PTR's own levelUpPoints, which already tracks unspent
			// points. Feature and Edge caps follow the doc's defaults: +1 Feature per
			// level, 3 Edges at level 1 then +1 every 2 levels. "Free" ones don't count against the cap,
			// matching how PTR already flags them.
			pending: (() => {
				const feats = (this.actor.itemTypes.feat ?? []).filter(f => !f.system.free).length;
				const edges = (this.actor.itemTypes.edge ?? []).filter(e => !e.system.free).length;
				const featsMax = level;
				const edgesMax = 3 + Math.floor(level / 2);
				const stats = Number(this.actor.system.levelUpPoints) || 0;

				return {
					stats,
					featsUsed: feats,
					featsMax,
					featsLeft: Math.max(0, featsMax - feats),
					edgesUsed: edges,
					edgesMax,
					edgesLeft: Math.max(0, edgesMax - edges),
					any: stats > 0 || feats < featsMax || edges < edgesMax
				};
			})()
		};
	}

	/** @override */
	_getHeaderButtons() {
		let buttons = super._getHeaderButtons();

		if (this.actor.isOwner) {
			// Epopee: Fin de Scène, Repos, Jets de statut and Soigner live in the "Actions
			// rapides" drop-down (actor/quick-actions.js). No Entraînement: only Pokémon train.
			buttons = buttons.filter(b => b.class !== "heal-character");
			buttons.unshift(quickActionsHeaderButton(this.actor, {}));
			buttons.unshift({
				label: localize("PTU.Epopee.Sheet.Button.Party"),
				class: "party-screen",
				icon: "fas fa-users",
				onclick: () => new PTUPartySheet({ actor: this.actor }).render(true)
			});
			buttons.unshift({
				label: localize("PTU.Epopee.Sheet.Button.Dex"),
				class: "dex-screen",
				icon: "fas fa-tablet-alt",
				onclick: () => new PTUDexSheet(this.actor, this.ballStyle).render(true)
			});
			// Epopee: which tabs and panels this sheet shows - e.g. name, picture and
			// inventory only, for a merchant. See sheet/sheet-layout.js.
			buttons.unshift({
				label: localize("PTU.Epopee.Sheet.Button.Layout"),
				class: "sheet-layout",
				icon: "fas fa-eye",
				onclick: () => SheetLayoutConfig.open(this.actor)
			});
		}

		return buttons;
	}

	/**
	 * Organize and classify Items for Character sheets.
	 *
	 * @param {Object} actorData The actor to prepare.
	 *
	 * @return {undefined}
	 */
	async _prepareCharacterItems(sheetData) {
		sheetData['skills'] = this.actor.system.skills
		sheetData['skillOptions'] = skillOptions(this.actor);

		const actor = sheetData.actor;

		// Initialize containers.
		const feats = [];
		const edges = [];
		const items = [];
		const items_categorized = {
			[DROP_CATEGORY]: [],
			"Key": [],
			"Medical": [],
			"Food": [],
			"Equipment": [],
			"Pokemon Items": [],
			"PokeBalls": [],
			"TMs": [],
			"Misc": []
		};
		const abilities = [];
		const capabilities = [];
		const effects = [];
		const conditions = this.actor.conditions;
		const contestmoves = [];

		// Iterate through items, allocating to containers
		// let totalWeight = 0;
		for (const item of this.actor.items.contents.sort((a, b) => (a.sort || 0) - (b.sort || 0))) {
			if (item.type == 'item') {
				let cat = item.system.category;
				if (cat === undefined || cat == "") {
					cat = "Misc";
				}
				if (!(items_categorized[cat])) {
					//Category needs handling
					items_categorized[cat] = [];
				}
				items_categorized[cat].push(item);
			}
			switch (item.type) {
				case 'feat': feats.push(item); break;
				case 'edge': edges.push(item); break;
				case 'item': items.push(item); break;
				case 'ability': abilities.push(item); break;
				case 'capability': capabilities.push(item); break;
				case 'effect': effects.push(item); break;
				case 'contestmove': contestmoves.push(item); break;
			}
		}

		for (const category of Object.keys(items_categorized)) {
			if (actor.system.item_categories[category] === undefined) actor.system.item_categories[category] = true;
		}

		// Assign and return
		sheetData.feats = feats;
		sheetData.edges = edges;
		sheetData.inventory = items;
		sheetData.items_categorized = items_categorized;
		sheetData.abilities = abilities;
		sheetData.capabilities = capabilities;
		sheetData.effects = effects;
		sheetData.conditions = conditions;
		sheetData.contestmoves = contestmoves;

		sheetData.actions = await (async () => {
			const moves = [];
			const struggles = [];
			const effects = {}

			for (const statistic of this.actor.attacks) {
				// Common moves (Lutte, Garde, Réaction) have their own panel.
				if (statistic.item.system.common && !statistic.item.id) continue;
				if (statistic.item.system.isStruggle) struggles.push(statistic.item);
				else moves.push(statistic.item);

				const effect = statistic.item.system.effect + (statistic.item.effectReference ? "<br/></br>" + statistic.item.effectReference : "");
				//effects[statistic.item.id] = await TextEditor.enrichHTML(effect, {async: true});
			}

			const sorted = moves.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
			// Capacities from Class Traits get their own "Capacités de <Classe>" lists.
			// `moves` keeps them all, for the Contest Mode table.
			const { ordinary, groups } = splitClassMoves(sorted, (id) => this.actor.items.get(id));

			return {
				moves: sorted, ordinaryMoves: ordinary, classGroups: groups, struggles, effects,
				commons: prepareCommonMoves(this.actor)
			}
		})();

		return sheetData;
	}

	/* -------------------------------------------- */

	/** @override */
	/**
	 * CSS `order` of the three lists on the Actions tab. The button rotates them: each
	 * click sends the top list to the bottom, so three clicks come back to the start.
	 */
	_prepareListOrder() {
		const lists = ["moves", "skills", "items"];
		const rotation = Number(this.actor.getFlag("pe", "listOrder")) || 0;
		return Object.fromEntries(lists.map((key, i) => [key, ((i - rotation) % 3 + 3) % 3 + 1]));
	}

	/** @override Open tooltips are dropped first: they would otherwise be removed one by one during the closing animation. */
	async close(options = {}) {
		document.querySelectorAll(".tooltipster-base").forEach((element) => element.remove());
		return super.close(options);
	}

	activateListeners(html) {
		super.activateListeners(html);
		activateStatusListeners(html, this.actor);

		this._itemSummaryRenderer = new ItemSummaryRenderer(this);
		this._itemSummaryRenderer.activateListeners(html);

		bindLinkedFields(this);
		activateFolds(html, this);

		// Epopee: the Aptitudes box of the Mechanics tab lists the owned Aptitudes; this shows them all.
		html.find('.aptitudes-show-all').on('change', (ev) => {
			ev.stopPropagation();
			this._showAllAptitudes = ev.currentTarget.checked;
			this.render();
		});
		html.find('.aptitude-reset').on('click', (ev) => {
			ev.preventDefault();
			return resetManualModifier(this.actor, ev.currentTarget.dataset.key);
		});

		// Before anything else reads the layout: hides the tabs and panels switched off
		// in the "Display" menu, and leaves a hidden tab if the sheet was on one.
		applySheetLayout(this, html);

		html.find('.list-order-toggle').click(async () => {
			const rotation = Number(this.actor.getFlag("pe", "listOrder")) || 0;
			await this.actor.setFlag("pe", "listOrder", (rotation + 1) % 3);
		});

		// --- Epopee ---------------------------------------------------------------

		// MdS gauges: cell N sets the stage to N, re-clicking the current value clears it.
		html.find('.mds-cell').click((ev) => {
			const { stat, index } = ev.currentTarget.dataset;
			// PRE and ESQ cells carry data-group="secondaryStats"; the six stats have none.
			const group = ev.currentTarget.dataset.group || "stats";
			const target = Number(index);
			const entry = this.actor.system[group]?.[stat];
			const current = clampStages((entry?.stage?.value ?? 0) + (entry?.stage?.mod ?? 0));
			this.actor.update({ [`system.${group}.${stat}.stage.value`]: current === target ? 0 : target });
		});

		html.find('.origin-wizard').click(() => runOriginWizard(this.actor));

		html.find('.contest-mode-toggle').click(async () => {
			const current = this.actor.getFlag("pe", "contestMode") === true;
			await this.actor.setFlag("pe", "contestMode", !current);
		});

		// "Liste des Honneurs, chacun contenant un paragraphe libre a ecrire."
		html.find('.honour-create').click(() => {
			const honours = [...(this.actor.system.epopee?.narrative?.honours ?? []), ""];
			this.actor.update({ "system.epopee.narrative.honours": honours });
		});
		html.find('.honour-delete').click((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			const honours = (this.actor.system.epopee?.narrative?.honours ?? []).filter((_, i) => i !== index);
			this.actor.update({ "system.epopee.narrative.honours": honours });
		});
		html.find('.honour-text').change((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			const honours = [...(this.actor.system.epopee?.narrative?.honours ?? [])];
			honours[index] = ev.currentTarget.value;
			this.actor.update({ "system.epopee.narrative.honours": honours });
		});

		// "Pouvoir rajouter librement des blocs de texte. Pouvoir deplacer librement ces blocs."
		const blocks = () => [...(this.actor.system.epopee?.narrative?.customBlocks ?? [])];
		html.find('.block-create').click(() => {
			this.actor.update({ "system.epopee.narrative.customBlocks": [...blocks(), { title: localize("PTU.Epopee.Sheet.NewBlock"), body: "" }] });
		});
		html.find('.block-delete').click((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			this.actor.update({ "system.epopee.narrative.customBlocks": blocks().filter((_, i) => i !== index) });
		});
		html.find('.block-move').click((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			const dir = Number(ev.currentTarget.dataset.dir);
			const list = blocks();
			const target = index + dir;
			if (target < 0 || target >= list.length) return;
			[list[index], list[target]] = [list[target], list[index]];
			this.actor.update({ "system.epopee.narrative.customBlocks": list });
		});
		html.find('.block-title, .block-body').change((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			const field = ev.currentTarget.classList.contains("block-title") ? "title" : "body";
			const list = blocks();
			if (!list[index]) return;
			list[index] = { ...list[index], [field]: ev.currentTarget.value };
			this.actor.update({ "system.epopee.narrative.customBlocks": list });
		});

		$(html).find('nav .tooltip').tooltipster({
			theme: `tooltipster-shadow ball-themes ${this.ballStyle}`,
			position: 'right'
		});

		$(html).find('.tag.tooltip').tooltipster({
			theme: `tooltipster-shadow ball-themes ${this.ballStyle}`,
			position: 'top'
		});
		activateMoveTooltips(html, `tooltipster-shadow ball-themes ${this.ballStyle}`);

		for (const element of $(html).find(".mod-input")) {
			const $html = $(element)
			const $children = $html.find('.mod-tooltip');
			if ($children.length > 0) {
				$html.tooltipster({
					theme: `tooltipster-shadow ball-themes ${this.ballStyle}`,
					position: $children.data('position') || 'bottom',
					content: `<div class="mod-tooltip">${$children.html()}</div>`,
					contentAsHTML: true,
					interactive: true,
					functionReady: async (_instance, helper) => {
						const html = $(helper.tooltip).find('.linked-item');
						if (html.length > 0) {
							for (const element of html)
								await CONFIG.PTU.util.Enricher.enrichContentLinks(element);
						}
					}
				});
			}
		}

		// Everything below here is only needed if the sheet is editable
		if (!this.options.editable) return;

		// Open Inventory Config
		html.find('.item-control.item-settings').click((ev) => {
			const config = new InventoryConfigSheet(this);
			config.render(true);
		});

		// Epopee: configure an inventory section from its title bar - its name, and the
		// inventory it references.
		html.find('.item-control.category-rename').click(async (ev) => {
			ev.preventDefault();
			const category = ev.currentTarget.dataset.category;
			if (!category) return;
			await promptConfigureSection(this.actor, category);
		});

		html.find('.rollable.skill').click(this._onSkillRoll.bind(this));
		html.find('.rollable.move').click(async (event) => {
			const attackId = $(event.currentTarget).closest("li.item").data("item-id");
			const attack = this.actor.attacks.get(attackId);
			if (!attack) return;

			await attack.roll?.({
				event, callback: async (rolls, targets, msg, event) => {
					if (!game.settings.get("pe", "autoRollDamage")) return;

					const params = {
						event,
						options: msg.context.options ?? [],
						actor: msg.actor,
						targets: msg.targets,
						rollResult: msg.context.rollResult ?? null,
					}
					const result = await attack.damage?.(params);
					if (result === null) {
						return await msg.update({ "flags.pe.resolved": false })
					}
				}
			});
		});
		html.find('.rollable.save').click(this._onSaveRoll.bind(this));

		html.find('.item .item-icon.rollable:not(.move)').click((event) => {
			event.preventDefault();
			// An item of a referenced inventory is rolled by the character who carries it.
			const li = $(event.currentTarget).closest("li.item");
			const item = ownerActor(this.actor, li[0]).items.get(li.data("item-id"));
			if (!item) return;

			return item.roll?.(event);
		})

		// Add Inventory Item
		html.find('.item-create').click(this._onItemCreate.bind(this));

		html.find('.collapse-sub-items').click(async (ev) => {
			if (this.transitioning) return;
			const target = $(ev.currentTarget).parent(".item-controls").parent(".item-info").siblings(".nested-items")[0];
			const icon = $(ev.target)[0]
			const showItems = !target.classList.contains("show");

			if (showItems) {
				target.classList.remove("hide");
				target.classList.add("show");
				icon.classList.remove("fa-plus-square");
				icon.classList.add("fa-minus-square");
			}
			else {
				this.transitioning = true;
				icon.classList.remove("fa-minus-square");
				icon.classList.add("fa-plus-square");
				target.classList.remove("show");
				target.classList.add("transitioning");
				await new Promise(resolve => setTimeout(resolve, 400));
				target.classList.remove("transitioning");
				target.classList.add("hide");
				this.transitioning = false;
			}
		});

		html.find('.item-enable').click((ev) => {
			const li = $(ev.currentTarget).parents('.item');
			const owner = ownerActor(this.actor, li[0]);
			if (!this._canEditOn(owner)) return;
			/** @type {PTUItem} */
			const item = owner.items.get(li.data('itemId'));
			return item?.toggleEnableState?.();
		});

		html.find('.item-to-chat').click((ev) => {
			const li = $(ev.currentTarget).parents('.item');
			// Common moves are not embedded: they only exist among the attacks.
			const owner = ownerActor(this.actor, li[0]);
			const item = owner.items.get(li.data('itemId')) ?? owner.attacks?.get(li.data('itemId'))?.item;
			return item?.sendToChat?.();
		});

		html.find(".item-quantity input[type='number']").change(async (ev) => {
			const value = Number(ev.currentTarget.value);
			const id = ev.currentTarget.dataset.itemId;
			if (!(value >= 0) || !id) return;

			// The quantity of a referenced inventory's item changes on its own character,
			// through the GM when the user does not own them.
			const owner = ownerActor(this.actor, ev.currentTarget);
			if (owner !== this.actor) return updateItemsOn(owner, [{ _id: id, "system.quantity": value }]);

			const item = this.actor.items.get(id);
			item?.update({ "system.quantity": value });
		});

		// Update Inventory Item
		html.find('.item-edit').click((ev) => {
			const li = $(ev.currentTarget).parents('.item');
			const owner = ownerActor(this.actor, li[0]);
			// A character who only shares their inventory cannot have an item's sheet opened by others.
			if (owner !== this.actor && !owner.testUserPermission(game.user, "OBSERVER") && !this._canEditOn(owner)) return;
			const item = owner.items.get(li.data('itemId'));
			item?.sheet.render(true);
		});

		html.find('.item-delete').click(this._onItemDelete.bind(this));

		html.find('.ap-range').change((e) => {
			e.preventDefault();
			const value = parseInt(e.currentTarget.value);
			if (isNaN(value)) return;
			this.actor.update({
				"system.ap.value": value
			});
		});

		html.find('.voltage-range').change((e) => {
			e.preventDefault();
			const value = parseInt(e.currentTarget.value);
			if (isNaN(value)) return;
			this.actor.update({
				"system.contests.voltage.value": value
			});
		});
	}

	_updateItemField(e) {
		e.preventDefault();

		const t = e.currentTarget;
		let value;
		if ($(t).prop("type") === "checkbox") {
			value = $(t).prop("checked");
		} else {
			value = $(t).val();
		}

		const id = $(t).data("item-id");
		const binding = $(t).data("binding");


		const item = ownerActor(this.actor, t).items.get(id);
		const updateParams = {};
		updateParams[binding] = value;
		if (item) { item.update(updateParams, {}); }
	}

	/* -------------------------------------------- */

	/** @override */
	async _onDropItem(event, data) {
		if (!this.actor.isOwner) return false;

		const item = await Item.implementation.fromDropData(data);
		const itemData = item.toObject();

		const category = $(event.target).closest(".color-wrapper").data("category");

		// Epopee: sections that reference another character's inventory.
		if (item.type === "item") {
			const handled = await this._onDropLinkedItem(item, itemData, category);
			if (handled !== undefined) return handled;
		}

		const dropTarget = event.target?.closest("[data-item-id]");
		if (item.category === "feat" && dropTarget) {
			const target = this.actor.items.get(dropTarget.dataset.itemId);
			const source = this.actor.items.get(itemData._id);
			// The Class is named without the number of its Class item ("00 - Intello").
			const className = stripTraitNumber(target?.name);
			if (!source?.isGranted && target?.isClass && itemData.system.class != className) {
				await source?.update({ "system.class": className })
			}
			else if (!source?.isGranted && !target?.isClass && itemData.system.class) {
				await source?.update({ "system.class": null })
			}
		}
		if (item.type === "item" && dropTarget) {
			let target = this.actor.items.get(dropTarget.dataset.itemId);
			if (target?.isContainer === false && target.grantedBy?.id) {
				const parent = this.actor.items.get(target.grantedBy.id);
				if (parent?.isContainer) {
					target = parent;
				}
			}

			const source = this.actor.items.get(itemData._id);
			if (!source?.isGranted && target?.isContainer && source?.flags?.pe?.grantedBy?.id != target.id) {
				await source?.update({ "flags.pe.grantedBy": { id: target.id, onDelete: "detach" } })
			}
			else if (source?.flags?.pe?.grantedBy?.id && !target?.isContainer) {
				await source?.update({ "flags.pe.-=grantedBy": null })
			}
		}

		// Handle item sorting within the same Actor
		if (this.actor.uuid === item.parent?.uuid) {
			if (category && item.type === "item" && item.system.category != category) {
				await item.update({ "system.category": category });
			}

			return this._onSortItem(event, itemData);
		}

		// If duplicate item gets added instead increase the quantity
		const existingItem = this.actor.items.getName(item.name);
		if (existingItem && existingItem.id != item.id && existingItem.system.quantity) {
			const quantity = foundry.utils.duplicate(existingItem.system.quantity);
			await existingItem.update({ "system.quantity": Number(quantity) + (item.system.quantity > 0 ? Number(item.system.quantity) : 1) });
			return false;
		}

		// Epopee: a new item dropped anywhere but on a category goes to "Temporaire",
		// rather than the category it carried (often one this inventory hides).
		const targetCategory = category || (itemData.type == "item" ? DROP_CATEGORY : null);
		if (targetCategory && itemData.type == "item" && itemData.system.category != targetCategory) {
			itemData.system.category = targetCategory;
		}

		// Create the owned item
		return this._onDropItemCreate(itemData);
	}

	/**
	 * Epopee: a drop that involves a referenced inventory - onto one of its sections, or
	 * out of one. Moving between characters is a transfer, not a copy: the source loses it.
	 *
	 * @returns {Promise<boolean|undefined>} what the drop handler returns, or undefined
	 *          when the drop has nothing to do with a referenced inventory
	 */
	async _onDropLinkedItem(item, itemData, category) {
		const links = getCategoryLinks(this.actor);
		const linkedIds = new Set(Object.values(links).map(link => link?.actorId).filter(Boolean));
		const source = item.parent instanceof Actor ? item.parent : null;
		const link = category ? links[category] : null;

		// Onto a section that shows another character's items: they go to that character.
		if (link) {
			const target = game.actors.get(link.actorId);
			if (!canViewInventory(target)) {
				ui.notifications.warn(localize("PTU.Epopee.Inventory.Sections.NotVisible"));
				return false;
			}
			if (source?.id === target.id) return false;
			if (source && (source.id === this.actor.id || linkedIds.has(source.id))) {
				await transferItem(item, target);
				return false;
			}
			await giveItem(target, itemData);
			return false;
		}

		// Out of a referenced inventory, onto a section of this one.
		if (source && source.id !== this.actor.id && linkedIds.has(source.id)) {
			await transferItem(item, this.actor, { category: category || DROP_CATEGORY });
			return false;
		}

		return undefined;
	}

	/** Whether the user can change an item of `actor` from this sheet: their own, or one they own. */
	_canEditOn(actor) {
		if (actor === this.actor || actor.isOwner) return true;
		ui.notifications.warn(localize("PTU.Epopee.Inventory.Sections.NoPermission", { actor: actor.name }));
		return false;
	}

	/**
	 * An item of a referenced inventory is dragged as the item of the character who
	 * carries it, not of this sheet's actor.
	 * @override
	 */
	_onDragStart(event) {
		const li = event.currentTarget;
		const owner = ownerActor(this.actor, li);
		if (owner === this.actor || !li.dataset.itemId) return super._onDragStart(event);

		if ("link" in event.target.dataset) return;
		const item = owner.items.get(li.dataset.itemId);
		if (!item) return;
		event.dataTransfer.setData("text/plain", JSON.stringify(item.toDragData()));
	}

	/**
	 * Handle creating a new Owned Item for the actor using initial data defined in the HTML dataset
	 * @param {Event} event   The originating click event
	 * @private
	 */
	_onItemCreate(event) {
		event.preventDefault();
		const header = event.currentTarget;
		// Get the type of item to create.
		const type = header.dataset.type;
		// Grab any data associated with this control.
		const data = foundry.utils.duplicate(header.dataset);
		// Epopee: the "+" of a section that references an inventory adds to that character.
		const linkedActorId = data.linkedActor;
		delete data.linkedActor;
		// Initialize a default name.
		const name = `New ${game.i18n.localize(`TYPES.Item.${type}`)}`;
		// Prepare the item object.
		const itemData = {
			name: name,
			type: type,
			system: data
		};
		// Remove the type from the dataset since it's in the itemData.type prop.
		delete itemData.system['type'];

		if (itemData.type === "ActiveEffect") {
			throw new Error("ActiveEffects are not supported in PTU");
		}

		// Finally, create the item!
		console.debug("Created new item", itemData);
		const target = (linkedActorId && game.actors.get(linkedActorId)) || this.actor;
		return createItemsOn(target, [itemData]);
	}

	/**
	 * Handle deleting an Owned Item for the actor.
	 * @param {Event} event   The originating click event
	 * @private
	 */
	_onItemDelete(event) {
		const li = $(event.currentTarget).parents('.item');
		const itemId = li.data('itemId');
		// An item of a referenced inventory is deleted from the character who carries it,
		// and only by someone who owns them.
		const owner = ownerActor(this.actor, li[0]);
		if (!this._canEditOn(owner)) return;
		const item = owner.items.get(itemId);
		if (!item) throw new Error(`Item ${itemId} not found`);

		const deleteItem = async () => {
			await item.delete();
			li.slideUp(200, () => this.render(false));
		}
		if (event?.shiftKey) {
			return deleteItem();
		}

		const granter = owner.items.get(item.flags.pe?.grantedBy?.id ?? "");
		if (granter) {
			const parentGrant = Object.values(granter?.flags.pe?.itemGrants ?? {}).find((g) => g.id === item.id);

			if (parentGrant?.onDelete === "restrict") {
				return Dialog.prompt({
					title: game.i18n.localize("DIALOG.DeleteItem.Title"),
					content: game.i18n.format("DIALOG.DeleteItem.Restricted", { name: item.name, parentName: granter.name }),
				})
			}
		}

		if (item.flags.pe?.itemGrants) {
			for (const grant of Object.values(item.flags.pe.itemGrants)) {
				const grantee = owner.items.get(grant.id);
				if (grantee && grantee.flags.pe.grantedBy.onDelete === "restrict") {
					return Dialog.prompt({
						title: game.i18n.localize("DIALOG.DeleteItem.Title"),
						content: game.i18n.format("DIALOG.DeleteItem.Restricted", { name: item.name, parentName: grantee.name }),
					})
				}
			}
		}

		new Dialog({
			title: game.i18n.localize("DIALOG.DeleteItem.Title"),
			content: game.i18n.format("DIALOG.DeleteItem.Content", { name: item.name }),
			buttons: {
				yes: {
					icon: '<i class="fas fa-check"></i>',
					label: game.i18n.localize("DIALOG.DeleteItem.Yes"),
					callback: deleteItem
				},
				cancel: {
					icon: '<i class="fas fa-times"></i>',
					label: game.i18n.localize("DIALOG.DeleteItem.Cancel"),
				}
			},
			default: 'yes'
		}).render(true);
	}

	/**
	 * Handle clickable rolls.
	 * @param {Event} event   The originating click event
	 * @private
	 */
	async _onSkillRoll(event) {
		event.preventDefault();
		const skill = event.currentTarget.dataset.skill;
		await this.actor.attributes.skills[skill].roll();
	}

	async _onSaveRoll(event) {
		event.preventDefault();
		if (event.screenX == 0 && event.screenY == 0) return;

		const statistic = new Statistic(this.actor, {
			slug: "save-check",
			label: game.i18n.format("PTU.SaveCheck", { name: this.actor.name, save: "" }),
			check: { type: "save-check", domains: ["save-check"], modifiers: [] },
			//dc: { modifiers: [], domains: ["save-dc"] },
			domains: []
		});
		return await statistic.roll({ skipDialog: false })
	}

	#onMoveRoll(event) {
		event.preventDefault();

		const li = $(event.currentTarget).parents('.item');
		const itemId = li.data('itemId');
		const item = this.actor.items.get(itemId);
		if (!item) throw new Error(`Item ${itemId} not found`);
		if (item.type !== "move") throw new Error(`Item ${itemId} is not a move`);

		return this._onMoveRoll(item, { event });
	}

	async _onMoveRoll(move, { event } = {}) {
		if (!move) return;
		if (move.type !== "move") throw new Error(`Item ${itemId} is not a move`);

		if (event?.ctrlKey) {
			return move?.sendToChat?.();
		}

		const bonus = [];
		if (event?.shiftKey) {
			const extra = await new Promise((resolve, reject) => {
				Dialog.confirm({
					title: localize("PTU.Epopee.Sheet.AccuracyModifier"),
					content: `<input type="text" name="accuracy-modifier" value="0"></input>`,
					yes: async (html) => {
						const bonusTxt = html.find('input[name="accuracy-modifier"]').val()

						const bonus = !isNaN(Number(bonusTxt)) ? Number(bonusTxt) : parseInt((await (new Roll(bonusTxt)).roll()).total);
						if (!isNaN(bonus)) {
							return resolve(bonus);
						}
						return reject();
					}
				});
			});
			if (extra) {
				bonus.push({
					value: extra,
					label: localize("PTU.Epopee.Sheet.AccuracyModifierLabel", { value: extra })
				})
			}
		}

		if (event?.altKey) {
			//TODO: Implement using AP for pokemon; currently there is no link between trainer & pokemon
		}

		return move.execute({ bonus });
	}

}