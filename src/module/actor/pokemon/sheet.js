import { ballTheme } from "./ball-theme.js";
import { MAX_MOVES_PER_KIND, MAX_STATUSES } from "./config.js";
import { splitClassMoves } from "../class-moves.js";
import { statusHeaderButtons, activateStatusListeners } from "../../statuses/sheet-buttons.js";
import { quickActionsHeaderButton } from "../quick-actions.js";
import { STATUS_DEFINITIONS } from "../../statuses/definitions.js";
import { PERIODS, itemUsage, resetUses } from "../../usage/engine.js";
import { localize } from "../../i18n.js";
import { bindLinkedFields, prepareCommonMoves, prepareEpopeeSheetData, skillOptions } from "../epopee-sheet.js";
import { natureOptions } from "../../natures/flavors.js";
import { PTUPartySheet } from "../../apps/party/sheet.js";
import { clampStages } from "../../combat-math/formula.js";
import { Statistic } from "../../system/statistic/index.js";
import { PTUActorSheet } from "../sheet.js";
import { ItemSummaryRenderer } from "../sheet/item-summary.js";
import { runTraining } from "../../system/check/training.js";
import { getSpeciesImages, speciesStages, stageLabel, tokenSize } from "./species-helpers.js";
import { activateMoveTooltips } from "../../item/move/tooltips.js";
import { activateFolds } from "../sheet/folds.js";
import { prepareAptitudes, resetManualModifier } from "../aptitudes.js";
import { assignLivingWeaponMove, openLivingWeapon } from "./living-weapon.js";

export class PTUPokemonSheet extends PTUActorSheet {
	/** @override */
	static get defaultOptions() {
		const options = foundry.utils.mergeObject(super.defaultOptions, {
			classes: ['pe', 'sheet', 'actor', 'gen8'],
			template: 'systems/pe/static/templates/actor/pokemon-sheet.hbs',
			width: 1200,
			height: 640,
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
			options.template = 'systems/pe/static/templates/actor/pokemon-sheet-compact.hbs';
			options.width = 980;
			options.height = 650;
		}

		return options;
	}

	get ballStyle() {
		if (this.actor.flags.pe.theme) return this.actor.flags.pe.theme;
		const name = this.actor.system.pokeball;
		// A Ball written in the world may choose its background (`system.ball.theme`): kept
		// on the Pokémon at capture, else read from the world item of that name.
		const caught = this.actor.flags.pe.ballTheme;
		if (caught?.theme && caught.ball === name) return caught.theme;
		const custom = name && game.items.find(i => i.name === name && i.system.subtype === "pokeball")?.system.ball?.theme;
		return custom || ballTheme(name);
	}

	/** @override */
	async getData() {
		const data = await super.getData();
		data.dtypes = ['String', 'Number', 'Boolean'];

		// Prepare items.
		if (this.actor.type == 'pokemon') {
			await this._prepareCharacterItems(data);
		}

		data['natures'] = CONFIG.PTU.data.natureData;

		// Each option is annotated with the stats it moves, e.g. "Adamant (+ATQ / -ATS)".
		// `natures` above is the raw table and stays for anything else reading it.
		data['natureChoices'] = natureOptions(CONFIG.PTU.data.natureData);

		data["ballStyle"] = this.ballStyle;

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
		data.wildGm = await this._wildGameplay();

		// Epopee: the "Évolutions" list beside the species.
		const species = this.actor.itemTypes.species[0];
		data.speciesStages = speciesStages(species).map(stage => ({
			slug: stage.slug,
			label: stage.slug === species.slug ? `✓ ${stageLabel(stage)}` : stageLabel(stage)
		}));

		return data;
	}

	/**
	 * Epopee: for the GM looking at a wild Pokémon, the "Gameplay" of its species (how it behaves, the move it
	 * always knows), drawn beside the sheet. Null for everyone else.
	 */
	async _wildGameplay() {
		if (!game.user.isGM || !this.actor.isWild) return null;
		const gameplay = this.actor.species?.system?.gameplay;
		const TextEditor = foundry.applications.ux.TextEditor.implementation;
		const named = (entry) => {
			let name = entry.slug ?? "?";
			try { name = (entry.uuid ? fromUuidSync(entry.uuid, { strict: false })?.name : null) ?? name; } catch (_error) { /* not indexed */ }
			return { uuid: entry.uuid, name };
		};
		return {
			html: gameplay?.behavior ? await TextEditor.enrichHTML(gameplay.behavior, { async: true, secrets: true }) : "",
			guaranteed: (gameplay?.guaranteedMoves ?? []).map(named)
		};
	}

	/**
	 * Epopee: the GM's column of a wild Pokémon is added to the width of the sheet, once.
	 * @override
	 */
	/** @override Open tooltips are dropped first: they would otherwise be removed one by one during the closing animation. */
	async close(options = {}) {
		document.querySelectorAll(".tooltipster-base").forEach((element) => element.remove());
		return super.close(options);
	}

	async _render(force, options) {
		await super._render(force, options);
		const column = this.element?.[0]?.querySelector(".pe-wild-gm");
		if (column && !this._wildGmWidened) {
			this._wildGmWidened = true;
			this.setPosition({ width: this.position.width + column.offsetWidth });
		}
		else if (!column && this._wildGmWidened) {
			this._wildGmWidened = false;
			this.setPosition({ width: Math.max(600, this.position.width - 300) });
		}
	}

	/**
	 * Derived values the Epopee sheet displays: the Fragments, the STAB stat, and the
	 * per-stat MdS gauge state.
	 *
	 * Fragments are pure display - the maths lives in combat-math/formula.js and is
	 * reused here so the sheet can never disagree with the damage roll.
	 */
	_prepareEpopeeData() {
		return {
			...prepareEpopeeSheetData(this.actor, { includeFlavours: true }),
			trainingDifficulty: this.actor.system.trainingDifficulty ?? 50,
			moves: this._prepareMoveSplit(),
			heldItems: this._prepareHeldItemSplit(),
			loyaltyChecked: this.actor.system.loyalty?.checked ?? 0,
			// Actions tab: Compétences above Capacités when set (the list order button).
			skillsFirst: this.actor.getFlag("pe", "skillsFirst") === true,
			statuses: this._prepareStatusCount(),
			// Common Aptitudes with their tooltip, size and weight categories, Mechanics rows.
			aptitudes: prepareAptitudes(this.actor, { showAll: this._showAllAptitudes }),
			// Arme Vivante: Capacities still to choose (the tag of the Aptitude and the banner of the sheet).
			livingWeaponPending: this.actor.livingWeaponPending
		};
	}

	/**
	 * Count the statuses weighing on this Pokemon, against the 3 the doc allows.
	 *
	 * Counts only the eight real statuses in STATUS_DEFINITIONS. `actor.conditions` also
	 * carries Traps, Coats and bookkeeping entries such as `fainted`, and counting those
	 * would show a Pokemon at 5/3 for being asleep behind a Substitute.
	 *
	 * Only active ones count: an inactive condition is present but not weighing on the
	 * Pokemon, so it would inflate the tally without affecting play.
	 *
	 * Soft, like the move split: `over` is a flag for the sheet, not a block. A status is
	 * usually inflicted rather than chosen, so refusing the fourth would mean dropping
	 * something the GM just applied.
	 */
	_prepareStatusCount() {
		const slugs = new Set(Object.values(STATUS_DEFINITIONS).map(d => d.slug));
		const active = (this.actor.conditions ?? []).filter(c => c.active && slugs.has(c.slug));

		return {
			list: active,
			count: active.length,
			max: MAX_STATUSES,
			over: active.length > MAX_STATUSES
		};
	}

	/**
	 * Split moves into Naturelles (level-up / egg) and Techniques (TM / move tutor),
	 * capped at 4 each. Going over is allowed but flagged - the doc asks for a
	 * notification, not a hard block, so a Pokemon mid-reorganisation isn't broken.
	 */
	_prepareMoveSplit() {
		// Capacities from a Class Trait have their own list and take no slot.
		const moves = splitClassMoves(this.actor.itemTypes?.move ?? [], (id) => this.actor.items.get(id)).ordinary;

		// Technique is the explicit case; everything else is Naturelle. Matching both
		// exactly would drop a move carrying an unexpected acquisition out of both lists.
		// Kept identical to the split in getData so the two can never disagree.
		const bucket = (isTechnical) => {
			const list = moves
				.filter(m => !m.system.isStruggle && (m.system.acquisition === "technical") === isTechnical)
				.map(m => ({ move: m, usage: itemUsage(m) }));
			// A move flagged "free" (system.free) stays listed but takes no slot.
			const count = list.filter(({ move }) => !move.system.free).length;
			return { list, count, over: count > MAX_MOVES_PER_KIND };
		};

		const natural = bucket(false);
		const technical = bucket(true);

		return {
			natural,
			technical,
			max: MAX_MOVES_PER_KIND,
			anyOver: natural.over || technical.over
		};
	}

	/**
	 * "En fin de scene, un objet Trouve va dans l'inventaire du dresseur du Pokemon
	 * s'il en a un."
	 *
	 * Moves the item rather than copying it, and clears the slot on arrival so it
	 * doesn't stay flagged as a Pokemon's found item in the trainer's bag. Does nothing
	 * when the Pokemon has no trainer, which is why the return value is reported.
	 *
	 * @returns {Promise<string[]>} names of the items handed over
	 */
	async _handOverFoundItems() {
		const trainer = this.actor.trainer;
		if (!trainer) return [];

		const found = this.actor.itemTypes.item.filter(i => (i.system.heldSlot ?? "") === "found");
		if (!found.length) return [];

		const payload = found.map(i => {
			const data = i.toObject();
			data.system.heldSlot = "";
			return data;
		});

		await trainer.createEmbeddedDocuments("Item", payload);
		await this.actor.deleteEmbeddedDocuments("Item", found.map(i => i.id));

		return found.map(i => i.name);
	}

	/**
	 * Split held items into Objet Tenu and Objet Trouvé, 1 of each. An item with no slot
	 * is listed with the Objets Tenus: the sheet has no "carried" list any more, and an
	 * item it did not show would be lost from sight. Too many of them raise the
	 * "1 maximum" warning, which is what an extra item on a Pokémon is.
	 */
	_prepareHeldItemSplit() {
		const items = this.actor.itemTypes?.item ?? [];
		const slotOf = (item) => item.system.heldSlot ?? "";

		const held = items.filter(i => slotOf(i) !== "found");
		const found = items.filter(i => slotOf(i) === "found");

		return {
			held,
			found,
			heldOver: held.length > 1,
			foundOver: found.length > 1
		};
	}


	/** @override */
	_getHeaderButtons() {
		let buttons = super._getHeaderButtons();

		if (this.actor.isOwner) {
			// Epopee: "Rappel" stays a header button; Fin de Scène, Repos, Entraînement,
			// Jets de statut and Soigner live in the "Actions rapides" drop-down
			// (actor/quick-actions.js).
			buttons = buttons.filter(b => b.class !== "heal-character");
			buttons.unshift(...statusHeaderButtons(this.actor, { roll: false }));
			buttons.unshift(quickActionsHeaderButton(this.actor, {
				// Epopee: the Jet d'Entraînement, as the button beside the Training DC.
				training: (event) => runTraining(this.actor, event),
				// "En fin de scène, un objet Trouvé va dans l'inventaire du dresseur."
				handOver: () => this._handOverFoundItems()
			}));
			buttons.unshift({
				label: localize("PTU.Epopee.Sheet.Button.Party"),
				class: "part-screen",
				icon: "fas fa-users",
				onclick: () => new PTUPartySheet({ actor: this.actor }).render(true)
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

		// Initialize containers.
		const abilities = [];
		const capabilities = [];
		const items = [];
		const edges = [];
		const effects = [];
		const conditions = this.actor.conditions;
		const contestmoves = [];
		const spiritactions = [];

		// Iterate through items, allocating to containers
		// let totalWeight = 0;
		for (let i of this.actor.items.contents.sort((a, b) => (a.sort || 0) - (b.sort || 0))) {
			i.img = i.img || DEFAULT_TOKEN;

			switch (i.type) {
				case 'ability':
					abilities.push(i);
					break;
				case 'capability':
					capabilities.push(i);
					break;
				case 'pokeedge':
					edges.push(i);
					break;
				case 'effect':
					effects.push(i);
					break;
				case 'contestmove':
					contestmoves.push(i);
					break;
				case 'spiritaction':
					spiritactions.push(i);
					break;
				case 'item':
					items.push(i);
					break;
			}
		}

		// Assign and return
		sheetData.abilities = abilities;
		sheetData.capabilities = capabilities;
		sheetData.edges = edges;
		sheetData.effects = effects;
		sheetData.conditions = conditions;
		sheetData.contestmoves = contestmoves;
		sheetData.spiritactions = spiritactions;
		sheetData.items = items;

		sheetData.actions = await (async () => {
			const moves = [];
			const struggles = [];
			const effects = {};

			for (const statistic of this.actor.attacks) {
				// Common moves (Lutte, Garde, Réaction) have their own panel.
				if (statistic.item.system.common && !statistic.item.id) continue;
				if (statistic.item.system.isStruggle) struggles.push(statistic.item);
				else moves.push(statistic.item);

				const effect = statistic.item.system.effect + (statistic.item.effectReference ? "<br/></br>" + statistic.item.effectReference : "");
				//effects[statistic.item.id] = await TextEditor.enrichHTML(effect, {async: true});
			}

			const sorted = moves.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

			// Epopee: "Split entre Capacites Naturelles (par LvL ou Oeuf) et Capacites
			// Techniques (par CT ou move tutor) -- 4 max chacun (notif quand y'en a trop)".
			// Over the cap is allowed but flagged, so reorganising a moveset isn't blocked.
			// Anything not explicitly "technical" counts as Naturelle, rather than both
			// lists demanding an exact match. An unexpected value - a legacy "tutor" or
			// "egg", a capitalised "Natural" - used to match neither, and the move then
			// showed in no list at all while still sitting on the Pokemon. Routing the
			// remainder to Naturelles means nothing can silently disappear.
			// Capacities from Class Traits are listed apart ("Capacités de <Classe>"):
			// neither Naturelles nor Techniques, and they take no slot.
			const { ordinary, groups } = splitClassMoves(sorted, (id) => this.actor.items.get(id));
			const technical = ordinary.filter(m => m.system.acquisition === "technical");
			const natural = ordinary.filter(m => m.system.acquisition !== "technical");
			const naturalCount = natural.filter(m => !m.system.free).length;
			const technicalCount = technical.filter(m => !m.system.free).length;

			return {
				moves: sorted,
				natural,
				technical,
				classGroups: groups,
				// Free moves (system.free) are listed but do not take a slot.
				naturalCount,
				technicalCount,
				naturalOver: naturalCount > MAX_MOVES_PER_KIND,
				technicalOver: technicalCount > MAX_MOVES_PER_KIND,
				maxPerKind: MAX_MOVES_PER_KIND,
				struggles,
				commons: prepareCommonMoves(this.actor),
				effects
			}
		})();

		return sheetData;
	}

	/** @override */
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

		html.find('.list-order-toggle').click(async () => {
			const current = this.actor.getFlag("pe", "skillsFirst") === true;
			await this.actor.setFlag("pe", "skillsFirst", !current);
		});

		html.find('.loyalty-cell').click((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			const { checked, unlocked } = this.actor.system.loyalty;
			if (index >= unlocked) return;
			const newChecked = (index + 1 === checked) ? index : index + 1;
			this.actor.update({ "system.loyalty.checked": newChecked });
		});

		// MdS gauges: clicking cell N sets the stage to N, clicking the current value
		// clears it back to 0, so one control both sets and unsets.
		html.find('.mds-cell').click((ev) => {
			const { stat, index } = ev.currentTarget.dataset;
			// PRE and ESQ cells carry data-group="secondaryStats"; the six stats have none.
			const group = ev.currentTarget.dataset.group || "stats";
			const target = Number(index);
			const entry = this.actor.system[group]?.[stat];
			const current = clampStages((entry?.stage?.value ?? 0) + (entry?.stage?.mod ?? 0));
			this.actor.update({ [`system.${group}.${stat}.stage.value`]: current === target ? 0 : target });
		});

		html.find('.contest-mode-toggle').click(async () => {
			const current = this.actor.getFlag("pe", "contestMode") === true;
			await this.actor.setFlag("pe", "contestMode", !current);
		});

		// Jet d'Entraînement: 1d100 against the Training DC, through the roll dialog.
		html.find('.training-roll').click((event) => runTraining(this.actor, event));

		html.find('.moment-create').click(() => {
			const moments = [...this.actor.system.narrative.momentsOfBrilliance, ""];
			const unlocked = Math.min(20, this.actor.system.loyalty.unlocked + 1);
			this.actor.update({ "system.narrative.momentsOfBrilliance": moments, "system.loyalty.unlocked": unlocked });
		});

		html.find('.moment-delete').click((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			const moments = this.actor.system.narrative.momentsOfBrilliance.filter((_, i) => i !== index);
			// Undo what creating it did: lock the cell it opened (never below the 10 base
			// cells), and drop a tick that now sits on a locked cell.
			const { checked, unlocked } = this.actor.system.loyalty;
			const newUnlocked = Math.max(10, unlocked - 1);
			this.actor.update({
				"system.narrative.momentsOfBrilliance": moments,
				"system.loyalty.unlocked": newUnlocked,
				"system.loyalty.checked": Math.min(checked, newUnlocked)
			});
		});

		html.find('.moment-text').change((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			const moments = [...this.actor.system.narrative.momentsOfBrilliance];
			moments[index] = ev.currentTarget.value;
			this.actor.update({ "system.narrative.momentsOfBrilliance": moments });
		});

		// Personal quests: a free list like the Moments, each with a "done" box. Unlike a
		// Moment, a quest opens no Loyalty cell. Pokemon made before the field existed
		// have no list yet, hence the fallback.
		const quests = () => foundry.utils.deepClone(this.actor.system.narrative?.personalQuests ?? []);
		html.find('.quest-create').click(() => {
			this.actor.update({ "system.narrative.personalQuests": [...quests(), { text: "", done: false }] });
		});
		html.find('.quest-delete').click((ev) => {
			const index = Number(ev.currentTarget.dataset.index);
			this.actor.update({ "system.narrative.personalQuests": quests().filter((_, i) => i !== index) });
		});
		html.find('.quest-text').change((ev) => {
			const list = quests();
			list[Number(ev.currentTarget.dataset.index)].text = ev.currentTarget.value;
			this.actor.update({ "system.narrative.personalQuests": list });
		});
		html.find('.quest-done').change((ev) => {
			const list = quests();
			list[Number(ev.currentTarget.dataset.index)].done = ev.currentTarget.checked;
			this.actor.update({ "system.narrative.personalQuests": list });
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

		$(html).find('input[name="system.boss.bars"]').tooltipster({
			theme: `tooltipster-shadow ball-themes ${this.ballStyle}`,
			position: 'bottom',
			content: game.i18n.localize("PTU.BossBarTooltip")
		});

		$(html).find('.species.linked-item').each(async (i, element) => {
			await CONFIG.PTU.util.Enricher.enrichContentLinks(element);
		});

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

		html.find('.pe-evolution-select').change((ev) => this._onPickStage(ev));
		html.find('.pe-reset-sprite').click(() => this._onResetSprite());
		html.find('.pe-reset-token').click(() => this._onResetToken());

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

		// Arme Vivante: the icon of the Aptitude, its tag and the banner open the choice of Capacities.
		html.find('.pe-living-weapon-open').click((event) => {
			event.preventDefault();
			event.stopPropagation();
			return openLivingWeapon(this.actor);
		});

		// Add Inventory Item
		html.find('.item-create').click(this._onItemCreate.bind(this));

		html.find('.item-enable').click((ev) => {
			const li = $(ev.currentTarget).parents('.item');
			/** @type {PTUItem} */
			const item = this.actor.items.get(li.data('itemId'));
			return item?.toggleEnableState?.();
		});

		html.find('.item-to-chat').click((ev) => {
			const li = $(ev.currentTarget).parents('.item');
			// Common moves are not embedded: they only exist among the attacks.
			const item = this.actor.items.get(li.data('itemId')) ?? this.actor.attacks?.get(li.data('itemId'))?.item;
			return item?.sendToChat?.();
		});

		// Update Inventory Item
		html.find('.item-edit').click((ev) => {
			const li = $(ev.currentTarget).parents('.item');
			const item = this.actor.items.get(li.data('itemId'));
			item.sheet.render(true);
		});

		html.find(".item-quantity input[type='number']").change((ev) => {
			const value = Number(ev.currentTarget.value);
			const id = ev.currentTarget.dataset.itemId;
			if (value >= 0 && id) {
				const item = this.actor.items.get(id);
				item?.update({ "system.quantity": value });
			}
		});

		html.find('.item-delete').click(this._onItemDelete.bind(this));

		this._contextMenu(html);
	}

	/**
	 * A stage picked in the "Évolutions" list opens the level-up window on it: nothing
	 * changes until it is submitted.
	 */
	async _onPickStage(event) {
		// Not a field of the sheet: keep it from submitting the whole form.
		event.stopPropagation();
		const select = event.currentTarget;
		const slug = select.value;
		select.value = "";

		const stage = speciesStages(this.actor.itemTypes.species[0]).find(s => s.slug === slug);
		if (stage) await this.actor.openSpeciesChange(stage);
	}

	/** The species' default images for this Pokémon, or null with a warning. */
	async _defaultImages() {
		const species = this.actor.itemTypes.species[0];
		if (!species) return null;
		const images = await getSpeciesImages(species, { gender: this.actor.system.gender, shiny: this.actor.system.shiny });
		if (images.img) return images;
		ui.notifications.warn(localize("PTU.Epopee.Notify.NoSpeciesImage", { species: species.name }));
		return null;
	}

	async _onResetSprite() {
		const images = await this._defaultImages();
		if (images) await this.actor.update({ img: images.img });
	}

	/** Token image and footprint, on the prototype and on the tokens linked to it. */
	async _onResetToken() {
		const images = await this._defaultImages();
		if (!images) return;

		const { width, height } = tokenSize(this.actor.itemTypes.species[0].system.size.sizeClass);
		const update = { "texture.src": images.tokenImg, width, height };

		// The sheet of an unlinked token changes that token only.
		if (this.actor.isToken) return this.actor.token.update(update);

		await this.actor.update({
			"prototypeToken.texture.src": images.tokenImg,
			"prototypeToken.width": width,
			"prototypeToken.height": height
		});
		for (const token of this.actor.getActiveTokens(false, true)) {
			if (token.actorLink) await token.update(update);
		}
	}

	_contextMenu(html) {
		// Convert jQuery object to HTMLElement for v13 compatibility
		const htmlElement = html instanceof jQuery ? html[0] : html;
		
		foundry.applications.ux.ContextMenu.implementation.create(this, htmlElement, ".move-item", [
			{
				name: localize("PTU.Epopee.Sheet.Menu.Roll"),
				icon: '<i class="fas fa-dice"></i>',
				callback: this.#onMoveRoll.bind(this),
			},
			{
				name: localize("PTU.Epopee.Sheet.Menu.SendToChat"),
				icon: '<i class="fas fa-comment"></i>',
				callback: (ev) => {
					const li = ev.closest('.item');
					const itemId = li.dataset.itemId;
					const item = this.actor.items.get(itemId);
					return item?.sendToChat?.();
				}
			},
			{
				name: localize("PTU.Epopee.Sheet.Menu.Edit"),
				icon: '<i class="fas fa-edit"></i>',
				callback: (ev) => {
					const li = ev.closest('.item');
					const itemId = li.dataset.itemId;
					const item = this.actor.items.get(itemId);
					item.sheet.render(true);
				}
			},
			{
				name: localize("PTU.Epopee.Sheet.Menu.Delete"),
				icon: '<i class="fas fa-trash"></i>',
				callback: this._onItemDelete.bind(this),
			},
		], { jQuery: false })
	}

	/**
	 * Route a dropped move into the list it was dropped on.
	 *
	 * Naturelles and Techniques render through the same partial with `type="move"`, so a
	 * dropped move carried nothing to say which list it landed in and always took the
	 * `"natural"` default from template.json. Dropping onto Techniques appeared to do
	 * nothing: the move was added, just to the other list. The drop zones now carry
	 * `data-acquisition` and this reads it.
	 *
	 * Only set when the drop actually lands in a marked zone, so dropping elsewhere on
	 * the sheet keeps the item's own value rather than being forced to "natural".
	 *
	 * @override
	 */
	async _onDropItem(event, data) {
		if (!this.actor.isOwner) return false;

		// Epopee: an item dropped on Objet Tenu / Objet Trouvé takes that slot. Anywhere
		// else it keeps its own slot; a new item has none and is listed as an Objet Tenu.
		const slotZone = event.target?.closest?.("[data-held-slot]");
		if (slotZone) {
			const item = await Item.implementation.fromDropData(data);
			if (item?.type === "item") {
				const heldSlot = slotZone.dataset.heldSlot ?? "";
				if (this.actor.items.has(item.id)) {
					const existing = this.actor.items.get(item.id);
					if ((existing.system.heldSlot ?? "") !== heldSlot) await existing.update({ "system.heldSlot": heldSlot });
					return false;
				}
				const itemData = item.toObject();
				itemData.system = { ...itemData.system, heldSlot };
				return this._onDropItemCreate(itemData);
			}
		}

		// Epopee: a Capacity of this Pokémon dropped on its Arme Vivante Aptitude takes a place of the Living Weapon.
		if (event.target?.closest?.("[data-living-weapon]")) {
			const moved = await Item.implementation.fromDropData(data);
			if (moved?.type === "move" && this.actor.items.has(moved.id)) {
				await assignLivingWeaponMove(this.actor, moved);
				return false;
			}
		}

		const zone = event.target?.closest?.("[data-acquisition]");
		const acquisition = zone?.dataset?.acquisition;

		if (acquisition) {
			const item = await Item.implementation.fromDropData(data);

			// Only moves have an acquisition, and only a move already on this actor is a
			// re-sort rather than a new drop - that case is left to the default handler.
			if (item?.type === "move" && !this.actor.items.has(item.id)) {
				const itemData = item.toObject();
				itemData.system = { ...itemData.system, acquisition };
				return this._onDropItemCreate(itemData);
			}

			if (item?.type === "move" && this.actor.items.has(item.id)) {
				const existing = this.actor.items.get(item.id);
				if (existing.system.acquisition !== acquisition) {
					await existing.update({ "system.acquisition": acquisition });
				}
				return false;
			}
		}

		// Epopee: at most 1 Poke-Atout every 15 levels (Pusher ones are not counted).
		const dropped = await Item.implementation.fromDropData(data);
		if (dropped?.type === "pokeedge" && !this.actor.items.has(dropped.id)
			&& dropped.system?.origin?.toLowerCase() !== "pusher") {
			const pep = this.actor.system.tp?.pep ?? {};
			if ((pep.value ?? 0) >= (pep.max ?? 0)) {
				ui.notifications.warn(game.i18n.format("PTU.PokeedgeLimit", {
					name: this.actor.name,
					max: pep.max ?? 0,
					level: this.actor.system.level?.current ?? 0
				}));
				return false;
			}
		}

		return super._onDropItem(event, data);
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

		// Same routing as the drop handler: the "+" button sits inside one of the two
		// move lists, so a move created from the Techniques header should land there
		// rather than taking the "natural" default.
		const zone = event.currentTarget?.closest?.("[data-acquisition]");
		if (type === "move" && zone?.dataset?.acquisition) {
			itemData.system.acquisition = zone.dataset.acquisition;
		}

		// Likewise, an item created from the Objet Tenu or Objet Trouvé header takes that slot.
		const slotZone = event.currentTarget?.closest?.("[data-held-slot]");
		if (type === "item" && slotZone) {
			itemData.system.heldSlot = slotZone.dataset.heldSlot ?? "";
		}

		if (itemData.type === "ActiveEffect") {
			throw new Error("ActiveEffects are not supported in PTU");
		}

		// Finally, create the item!
		console.debug("Created new item", itemData);
		return this.actor.createEmbeddedDocuments("Item", [itemData]);
	}

	/**
	 * Handle deleting an Owned Item for the actor.
	 * @param {Event} event   The originating click event
	 * @private
	 */
	_onItemDelete(event) {
		const li = $(event.currentTarget).parents('.item');
		const itemId = li.data('itemId');
		const item = this.actor.items.get(itemId);
		if (!item) throw new Error(`Item ${itemId} not found`);

		const deleteItem = async () => {
			await item.delete();
			li.slideUp(200, () => this.render(false));
		}
		if (event?.shiftKey) {
			return deleteItem();
		}


		const granter = this.actor.items.get(item.flags.pe?.grantedBy?.id ?? "");
		if (granter) {
			const parentGrant = Object.values(granter?.flags.pe?.itemGrants ?? {}).find((g) => g.id === item.id);

			if (parentGrant?.onDelete === "restrict") {
				return Dialog.prompt({
					title: game.i18n.localize("DIALOG.DeleteItem.Title"),
					content: game.i18n.format("DIALOG.DeleteItem.Restricted", { name: item.name, parentName: granter.name }),
				})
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