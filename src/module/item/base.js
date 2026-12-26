import { localizedTypeImage } from "../types/images.js";
import { sourceUuidOf } from "../system/compendium-sync.js";
import { frequencyLabel } from "./move/labels.js";
import { parseFrequency } from "../usage/frequency.js";
import { RuleElements } from "../rules/index.js";
import { localize } from "../i18n.js";
import { processGrantDeletions } from "../rules/rule-element/grant-item/helper.js";
import { statusDefinition, whenReapplied } from "../statuses/definitions.js";
import { sluggify } from "../../util/misc.js"
import { fixAssetPath } from "../../util/asset-paths.js";
import { GrantItemRuleElement } from "../rules/rule-element/grant-item/rule-element.js";
import { allNames, applyContentI18n, foldText, normalizeItemTexts } from "../system/content-i18n.js";
import { refusesStatus } from "../environment/rules.js";
import { isLivingWeaponSlug, LIVING_WEAPON_RULE } from "../actor/pokemon/living-weapon-slots.js";

class PTUItem extends Item {

    get sourceId() {
        return this.flags?.core?.sourceId ?? undefined;
    }

    get schemaVersion() {
        return Number(this.system.schema?.version) || null;
    }

    get slug() {
        // A stored slug is only usable if it is actually a string. A malformed one - an
        // array or object, which a bad import or a hand-edit can leave behind - used to
        // be returned as-is and then blow up in the first `slug.replace(...)` downstream,
        // aborting data preparation for the whole document and cascading from there.
        // Falling back to the name keeps one bad record from taking the session down.
        const stored = this.system?.slug;
        if (typeof stored === "string" && stored.length) return stored;
        if (stored != null && typeof stored !== "string") {
            console.warn(`PokemonEpopee | ${this.uuid}: system.slug is ${typeof stored}, falling back to the name.`);
        }
        return sluggify(this.baseName);
    }

    /** The stored name, whatever language the item is shown in (see content-i18n.js). */
    get baseName() {
        return this._source?.name ?? this.name;
    }

    get grantedBy() {
      // return this.flags.pe.grantedBy ? this.actor?.items.get(this.flags.pe.grantedBy.id) : null;
      const id = this.flags.pe.grantedBy?.id ?? "";
      return ((id === this.id) ? null : (this.actor?.items.get(id) ?? null));
    }

    /** Put here by a MassApplyEffect rule (rules/rule-element/mass-apply-effect.js). */
    get isMassApplyEffect() {
        return !!this.flags?.pe?.massApplyEffect;
    }

    get grantedBySameType() {
        return this.grantedBy?.type === this.type;
    }

    get isGranted() {
        return this.flags.pe.grantedBy ? this.flags.pe.grantedBy.onDelete != "detach" : false;
    }

    get hasAutomation() {
        return this.rules.length > 0 && this.rules.some((rule) => !rule.ignored);
    }

    /** Epopee: the Living Weapon (Arme Vivante) Aptitude of a Pokémon (it has the rule, or the slug): its icon opens the choice of Capacities. */
    get livingWeaponActive() {
        return this.type === "capability" && this.actor?.type === "pokemon"
            && (isLivingWeaponSlug(this.slug) || (this.system?.rules ?? []).some((rule) => rule?.key === LIVING_WEAPON_RULE));
    }

    /** Epopee: Capacities of the Living Weapon still to choose (0 on any other item). */
    get livingWeaponPending() {
        return this.livingWeaponActive ? (this.actor.livingWeaponPending ?? 0) : 0;
    }

    get realId() {
        return this.id;
    }

    get rollOptions() {
        return this.flags.pe?.rollOptions;
    }

    get rollable() {
        return false;
    }

    get usable() {
        // A Talent or an object that changes the turn order, or an object with its own
        // action (Carapace Mue), is used from its chat card.
        return !!(this.flags?.pe?.turnAction || this.flags?.pe?.useAction || this.activates || this.countsUses);
    }

    /** Epopee: a Talent with a limited frequency and nothing automated: its button only counts the use. */
    get countsUses() {
        return this.type === "ability" && !parseFrequency(this.system.frequency).unlimited;
    }

    /** Epopee: does it do something when it is used (a MoveEffect rule, "activate": Intimidation)? */
    get activates() {
        return this.type !== "move" && (this.system.rules ?? []).some((r) => r?.key === "MoveEffect" && r.on === "activate" && !r.ignored);
    }

    get range() {
        return this.system.range?.split(",").map(r => r.trim()) ?? [];
    }

    get referenceEffect() {
        return this.system.referenceEffect ?? null;
    }

    get schemaVersion() {
        return Number(this.system.schema?.version) || null;
    }

    get isClass() {
        return this.img.includes("class");
    }

    get enabled() {
        return !!(this.system.enabled ?? true)
    }

    /** Change state of whether items automation should be enabled or disabled. If called
     *  without argument, toggles between on and off.
     * @param newState
     * @return {Promise<abstract.Document|*>}
     */
    async toggleEnableState(newState = !this.enabled) {
        await this.update({ "system.enabled": newState })
        for (const rule of this.rules) {
            if (rule.ignored || !(rule instanceof GrantItemRuleElement)) continue;
            return this.actor.update({ "system.timestamp": Date.now() })
        }
    }

    /**
     * Epopee: a link written with a name of the item (`@UUID[...]{Horn Leech}`) shows the name in the client's
     * language (Encornebois): the text of a Species, an Ability or a journal keeps the language it was written
     * in, the links in it follow the player. A label that is not one of the item's names is left as written.
     * @override
     */
    toAnchor(options = {}) {
        const label = options?.name;
        if (typeof label === "string" && label.trim() && this.name) {
            const wanted = foldText(label.trim());
            if (allNames(this).some((name) => foldText(name) === wanted)) options = { ...options, name: this.name };
        }
        return super.toAnchor(options);
    }

    /** @override */
    prepareBaseData() {
        // Shown right even straight from a compendium; what is stored is left as it is.
        this.img = fixAssetPath(this.img);
        // Shown in the client's language (French or English); the stored fields are kept.
        applyContentI18n(this);
        // Line breaks of every text are <br> (a literal "\n" in the data would show as is).
        normalizeItemTexts(this);
        this.flags.pe = foundry.utils.mergeObject({ rulesSelections: {} }, this.flags.pe ?? {});

        this.flags.pe = foundry.utils.mergeObject(this.flags.pe ?? {}, {
            rollOptions: {
                all: {
                    [`item:id:${this._id}`]: true,
                    [`item:slug:${this.slug}`]: true,
                    [`item:type:${this.type}`]: true,
                    [`${this.type}:${this.slug}`]: true
                },
                item: {
                    [`item:id:${this._id}`]: true,
                    [`item:slug:${this.slug}`]: true,
                    [`item:type:${this.type}`]: true,
                    [`${this.type}:${this.slug}`]: true,
                }
            }
        });

        if (this.enabled) {
            this.flags.pe.rollOptions.all[`item:enabled`] = true;
            this.flags.pe.rollOptions.item[`item:enabled`] = true;
        }
    }

    /** @override */
    _initialize() {
        this.rules = [];
        super._initialize();
    }

    /** @override */
    async delete(context) {
        if (this.actor) {
            await this.actor.deleteEmbeddedDocuments("Item", [this._id], context);
            return this;
        }
        return super.delete(context);
    }

    /** @override */
    async _buildEmbedHTML(config, options = {}) {
        options = { ...options, _embedDepth: options._embedDepth + 1, relativeTo: this };
        if (!this.system?.effect) return document.createElement("div");
        const {
            secrets = options.secrets,
            documents = options.documents,
            links = options.links,
            rolls = options.rolls,
            embeds = options.embeds
        } = config;
        foundry.utils.mergeObject(options, { secrets, documents, links, rolls, embeds });
        const enrichedPage = await foundry.applications.ux.TextEditor.implementation.enrichHTML(this.system.effect, options);
        const container = document.createElement("div");
        container.innerHTML = enrichedPage;
        return container;
    }

    /**
     * Retrieve all roll option from the requested domains. Micro-optimized in an excessively verbose for-loop.
     * @param domains The domains of discourse from which to pull options. Always includes the "all" domain.
     */
    getRollOptions(domains = []) {
        if (!Array.isArray(domains)) domains = [domains];
        const withAll = Array.from(new Set(["all", ...domains]));
        const { rollOptions } = this;
        const toReturn = new Set();

        for (const domain of withAll) {
            for (const [option, value] of Object.entries(rollOptions[domain] ?? {})) {
                if (value) toReturn.add(option);
            }
        }

        return Array.from(toReturn).sort();
    }

    /**
     * Retrieve additional roll options that are based on the interaction between this item and a target.
     * For example, a move which is super effective against the target would want to include an additional
     * "super-effective" roll option when calculating damage.
     * 
     * These should be VERY minimal, since we don't want to constantly have to recalculate things if they
     * don't actually depend on the target or affect a roll.
     */
    getRollOptionsWithTarget(target, domains = []) {
        return [];
    }

    /** @override */
    getRollData() {
        return { actor: this.actor, item: this };
    }

    _updateIcon({ source, update } = { source: undefined, update: false }) {
        source ??= foundry.utils.duplicate(this);

        let required = false;
        source.img ||= `/systems/pe/static/css/images/icons/${source.type}_icon.png`
        if (source.img == "icons/svg/item-bag.svg" || source.img == "icons/svg/mystery-man.svg") {
            if (source.type == "move") {
                source.img = CONFIG.PTU.data.typeEffectiveness[source.system.type.titleCase()].images.icon;
            }
            else if (source.type == "contestmove") {
                source.img = `/systems/pe/static/css/images/types2/${source.system.type}IC_Icon.png`;
            }
            else {
                source.img = `/systems/pe/static/css/images/icons/${source.type}_icon.png`;
            }
            required = true;
        }

        if (update && required) return this.update(source);
        else return source;
    }

    /** @override */
    prepareActorData() {
        const { actor } = this;
        if (!actor) return;
        const slug = this.slug;
        actor.rollOptions.all[`${this.type}:${slug}`] = true;
    }

    /** @override */
    static async createDocuments(data = [], context = {}) {
        const sources = data.map((d) => (d instanceof PTUItem ? d.toObject() : d));

        const actor = context.parent;
        if (!actor) return super.createDocuments(sources, context);

        const validTypes = actor.allowedItemTypes;
        const items = [];
        const outputSources = [];

        for (const source of sources) {
            // Champ Électrifié / Champ Brumeux (environment/rules.js): the status does not land.
            if (source.type === "condition" && refusesStatus(actor, source.system?.slug || sluggify(source.name ?? ""))) {
                ui.notifications.info(localize("PTU.Epopee.Environment.Notify.StatusRefused", { name: source.name, actor: actor.name }));
                continue;
            }
            if (!validTypes.includes(source.type)) {
                ui.notifications.error(localize("PTU.Epopee.Notify.CannotAdd", { type: game.i18n.localize(`TYPES.Item.${source.type}`), actor: actor.name }));
                return [];
            }

            if (!(context.keepId || context.keepEmbeddedIds)) {
                source._id = foundry.utils.randomID();
            }

            if (source.system.stackSlugs) source.system.slug = sluggify(source.name + foundry.utils.randomID());

            const item = new CONFIG.Item.documentClass(source, { parent: actor });

            if (item.type === "condition") {
                // Epopee: a status is known by its slug ("burned"), not by its name, which is French now
                // ("Brûlure"): compared by name, a second Brûlure was added to the first.
                const isStatus = item.isInHUD || !!statusDefinition(item.slug);
                const slug = isStatus ? item.slug : sluggify(item.name.replaceAll(/\d/g, ''));
                const existing = actor.itemTypes.condition.find(c => c.slug === slug);
                const outcome = existing ? whenReapplied(slug, !!existing.system.value.isValued) : null;
                if (existing && outcome !== "extend") {
                    if (outcome === "increase") existing.increase();
                    continue;
                }
            }

            items.push(item);
            outputSources.push(item._source);
        }

        if (!context.keepId) context.keepId = true;

        const getSimpleGrants = async (item) => {
            const granted = (await item.createGrantedItems?.({ size: context.parent?.size })) ?? [];
            if (!granted.length) return [];
            const reparented = granted.map(
                (i) =>
                (i.parent
                    ? i
                    : new CONFIG.Item.documentClass(i._source, { parent: actor }))
            );
            return [...reparented, ...(await Promise.all(reparented.map(getSimpleGrants))).flat()];
        };

        const promiseOutput = await Promise.all(items.map(async item => {
            const grants = await getSimpleGrants(item);
            if (grants.length) return grants;
            return [];
        }))
        items.push(...promiseOutput.flat());

        for (const item of items) {
            item.prepareActorData?.();

            const itemSource = (() => {
                if (item.type !== "condition") return item._source;

                const existing = actor.itemTypes.condition.find(c => c.slug === sluggify(item.name));
                if (existing) {
                    return existing._source;
                }
                return item._source
            })();

            const rules = item.prepareRuleElements();
            for (let i = 0; i < rules.length; i++) {
                const ruleSource = itemSource.system.rules[i];
                await rules[i].preCreate?.({ itemSource, ruleSource, pendingItems: outputSources, context });
            }
        }

        if (game.combat && outputSources.some(i => i.type === "condition" && sluggify(i.name) === "fainted")) {
            const combatant = game.combat.getCombatantsByActor(actor)?.[0]
            if (combatant && !combatant.defeated && combatant.canUserModify(game.user, "update", { defeated: true })) await combatant.update({ defeated: true })
        }

        return super.createDocuments(outputSources, context);
    }

    /** @override */
    static async deleteDocuments(ids = [], context = {}) {
        ids = Array.from(new Set(ids));
        const actor = context.parent;
        if (actor) {
            const items = ids.flatMap((id) => actor.items.get(id) ?? []);

            // An Effect put by a MassApplyEffect rule (or by the weather window) goes away with
            // its source; deleting it by hand would only see it come back.
            if (!context.massApplyEffect && !context.globalEffect) {
                for (const item of [...items]) {
                    if (!item.flags?.pe?.massApplyEffect && !item.flags?.pe?.globalEffect) continue;
                    ui.notifications.warn(localize("PTU.Epopee.Notify.AppliedByRule", { name: item.name }));
                    items.splice(items.indexOf(item), 1);
                    ids = ids.filter((id) => id !== item.id);
                }
            }

            for (const item of [...items]) {
                for (const rule of item.rules) {
                    await rule.preDelete?.({ pendingItems: items, context });
                }

                await processGrantDeletions(item, items);
            }
            if (game.combat && items.some(i => i.type === "condition" && i.slug === "fainted")) {
                const combatant = game.combat.getCombatantsByActor(actor)?.[0]
                if (combatant && combatant.defeated && combatant.canUserModify(game.user, "update", { defeated: false })) await combatant.update({ defeated: false })
            }

            ids = Array.from(new Set(items.map((i) => i._id)).filter((id) => actor.items.has(id)));
        }
        return super.deleteDocuments(ids, context);
    }

    /** @override */
    async _preCreate(data, options, user) {
        await super._preCreate(data, options, user);

        this._source.system.rules = this._source.system.rules.filter((r) => !r.removeUponCreate);

        // Epopee: a copy remembers what the compendium said, so that a later refresh can tell
        // a text a player rewrote from one that is merely out of date.
        const uuid = sourceUuidOf(this._source);
        if (uuid && !this.pack && !this._source.flags?.pe?.synced) {
            const { sourceFingerprint } = await import("../setup/compendium-refresh.js");
            const synced = await sourceFingerprint(uuid, this.type);
            if (synced) this.updateSource({ "flags.pe.synced": synced });
        }
    }

    /** @override */
    async _preUpdate(changed, options, user) {
        for (const rule of this.rules) {
            await rule.preUpdate?.(changed);
        }

        await super._preUpdate(changed, options, user);
    }

    /** @override */
    _onCreate(data, options, userId) {
        super._onCreate(data, options, userId);
        if (!(this.actor && game.user.id === userId)) return;

        this.actor.reset();
        const actorUpdates = {};
        for (const rule of this.rules) {
            rule.onCreate?.(actorUpdates);
        }

        const updateKeys = Object.keys(actorUpdates);
        if (updateKeys.length > 0 && !updateKeys.every(k => k === "_id")) this.actor.update(actorUpdates);
    }

    /** @override */
    _onDelete(options, userId) {
        super._onDelete(options, userId);
        if (!(this.actor && game.user.id === userId)) return;

        const actorUpdates = {};
        for (const rule of this.rules) {
            rule.onDelete?.(actorUpdates);
        }

        const updateKeys = Object.keys(actorUpdates);
        if (updateKeys.length > 0 && !updateKeys.every(k => k === "_id")) this.actor.update(actorUpdates);
    }

    prepareRuleElements(options = {}) {
        if (!this.actor) throw new Error("PTU | Item must have an actor to prepare rule elements");

        return (this.rules = this.actor.canHostRuleElements ? RuleElements.fromOwnedItem(this, options) : []);
    }

    async refreshFromCompendium() {
        if (!this.isOwned) return ui.notifications.error(localize("PTU.Epopee.Notify.RefreshNotOwned"));
        if (!sourceUuidOf(this.toObject())) return ui.notifications.warn(localize("PTU.Epopee.Notify.RefreshNoSource"));

        const { refreshItem } = await import("../setup/compendium-refresh.js");
        await refreshItem(this);
    }

    async use(options = {}) {
        if (!this.actor || !this.isOwner) return;
        if (this.flags?.pe?.useAction === "shed-shell") {
            const { useShedShell } = await import("../statuses/shed-shell.js");
            return useShedShell(this, options);
        }
        if (!this.flags?.pe?.turnAction) return this.activates || this.countsUses ? this.activate(options) : undefined;
        const { runTurnAction } = await import("../combat/turn-actions.js");
        return runTurnAction(this, { targets: options.targets ?? [...game.user.targets] });
    }

    /** Epopee: use a Talent (Intimidation, Hydratation) on the user's targets: its "activate" rules, one use spent. */
    async activate({ targets = [...game.user.targets] } = {}) {
        const { canUse, spendUse } = await import("../usage/engine.js");
        if (!canUse(this)) return;
        if (!this.activates) {
            await spendUse(this);
            return ui.notifications.info(localize("PTU.Epopee.MoveRules.Counted", { name: this.name, actor: this.actor.name }));
        }
        const { runMoveEffects } = await import("../moves/outcomes.js");
        const done = await runMoveEffects({ actor: this.actor, move: this, on: "activate", targets: targets.map((t) => ({ actor: t?.actor ?? t })).filter((t) => t.actor) });
        // Nothing happened (no target, a choice left): nothing is spent.
        if (done) await spendUse(this);
        else ui.notifications.warn(game.i18n.localize("PTU.Notifications.NoEffect"));
    }

    async sendToChat() {
        const tags = await (async () => {
            const tags = [];
            if (this.system.frequency) tags.push({ slug: "frequency", label: game.i18n.localize("PTU.Tags.Frequency"), value: frequencyLabel(this.system.frequency, { hideDefault: false }) });
            if (this.system.range) tags.push({ slug: "range", label: game.i18n.localize("PTU.Tags.Range"), value: this.system.range });
            if (this.system.damageBase) tags.push({ slug: "db", label: game.i18n.localize("PTU.Tags.DB"), value: this.system.damageBase + " DB" });
            return tags;
        })();

        const flavor = await (async () => {
            const typeAndCategoryHeader = (() => {
                if (this.type !== "move") return null;

                const header = document.createElement("div");
                header.classList.add("header-bar");
                header.classList.add("type-category");

                const type = document.createElement("div");
                type.classList.add("type-img");

                const typeImg = document.createElement("img");
                typeImg.src = localizedTypeImage(CONFIG.PTU.data.typeEffectiveness[this.system.type].images.bar);
                type.append(typeImg);

                const category = document.createElement("div");
                category.classList.add("type-img");

                const categoryImg = document.createElement("img");
                categoryImg.src = `/systems/pe/static/css/images/categories/${this.system.category}.png`;
                category.append(categoryImg);

                header.append(category, type);
                return [header]
            })();

            const header = document.createElement("div");
            header.classList.add("header-bar");
            if (this.img) {
                header.append((() => {
                    const img = document.createElement("img");
                    img.classList.add("item-img", "item-icon");
                    img.src = this.img;
                    return img;
                })());
            }
            header.append((() => {
                const h3 = document.createElement("h3");
                h3.classList.add("action");
                h3.innerHTML = this.name;
                return h3;
            })());
            return [header, typeAndCategoryHeader ?? []]
                .flat()
                .map(e => (typeof e === "string" ? e : e.outerHTML))
                .join("");
        })();

        const referenceEffect = this.referenceEffect ? await foundry.applications.ux.TextEditor.implementation.enrichHTML(`@UUID[${foundry.utils.duplicate(this.referenceEffect)}]`, { async: true }) : null;

        // Epopee: the text as HTML. A Trait's text is HTML (paragraphs, lists, the blockquote
        // of its flavour text, @UUID links); printed as a string it showed its tags. A plain
        // PTR text keeps its line breaks.
        const effect = await (async () => {
            const raw = String(this.system.effect ?? "").trim();
            if (!raw) return "";
            const html = /<[a-z][\s\S]*>/i.test(raw)
                ? raw
                : raw.split(/\n+/).map((line) => `<p>${Handlebars.escapeExpression(line)}</p>`).join("");
            return foundry.applications.ux.TextEditor.implementation.enrichHTML(html, { async: true, relativeTo: this });
        })();

        const chatData = {
            user: game.user._id,
            item: this,
            effect,
            tags,
            referenceEffect
        }

        ChatMessage.create({ content: await foundry.applications.handlebars.renderTemplate(`/systems/pe/static/templates/chat/chat-items.hbs`, chatData), flavor, flags: { pe: { origin: { item: this.uuid } } } })
    }
}

const PTUItemProxy = new Proxy(PTUItem, {
    construct(_target, args) {
        const subType = args[0]?.system?.subtype;
        if (subType && subType != "item") {
            return new CONFIG.PTU.Item.documentClasses[subType](...args);
        }

        return new CONFIG.PTU.Item.documentClasses[args[0].type](...args);
    }
})

export { PTUItem, PTUItemProxy }