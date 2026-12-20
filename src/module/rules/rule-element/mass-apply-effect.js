import { PTUPredicate } from "../../system/predication.js";
import { PredicateField } from "../../system/schema-data-fields.js";
import { RuleElementPTU } from "./base.js";

/**
 * MassApplyEffect (PTR 4.5.0, 0e81cff6e / c39bd6090 / bb0420d9a / 94c04d494), adapted to Épopée.
 *
 * Puts an Effect on a set of actors and takes it off when they leave that set. The Effect is a real
 * item on each target, flagged `flags.pe.massApplyEffect` (it cannot be deleted by hand), so that
 * whatever it carries works there, GrantItem, TempHP and ChoiceSet included - what `"scope":
 * "party"` cannot do.
 *
 *  - `party`: the Pokémon of the same Trainer's party, as Épopée reads it (`partyTrainer`: folder,
 *    then flags, then owner; a boxed Pokémon is out). On a Pokémon, its own Trainer's party; on a
 *    Trainer, theirs.
 *  - `allies` / `enemies`: the actors of the tokens on the GM's current scene with the same / the
 *    opposite alliance (never the whole world: it would fill every NPC of the world).
 *  - `emanation`: the actors of the tokens of the GM's current scene within `range` (scene units,
 *    metres) of one of the source's tokens; `alliance` narrows it to allies or enemies.
 *
 * `targetPredicate` is tested against the target's roll options, `predicate` (as usual) against
 * the source's. `includeSelf` lets the source receive it too.
 *
 * Only the active GM writes. Re-evaluation is debounced and cheap when nothing in the world
 * carries the rule (scripts/hooks/mass-apply-effect.js).
 */
class MassApplyEffectRuleElement extends RuleElementPTU {
    static MODES = ["party", "allies", "enemies", "emanation"];

    static defineSchema() {
        const { fields } = foundry.data;
        return {
            ...super.defineSchema(),
            uuid: new fields.StringField({ required: true, nullable: false, blank: false, initial: undefined }),
            mode: new fields.StringField({ required: true, choices: MassApplyEffectRuleElement.MODES, initial: "party" }),
            range: new fields.NumberField({ required: false, nullable: true, initial: null }),
            alliance: new fields.StringField({ required: false, choices: ["all", "allies", "enemies"], initial: "all" }),
            targetPredicate: new PredicateField({ required: false, nullable: false, initial: [] }),
            includeSelf: new fields.BooleanField({ required: false, nullable: false, initial: false }),
        };
    }

    constructor(source, item, options = {}) {
        const targetPredicate = source.targetPredicate;
        if (!(targetPredicate instanceof PTUPredicate)) {
            source.targetPredicate = !targetPredicate || (Array.isArray(targetPredicate) && targetPredicate.length === 0)
                ? new PTUPredicate()
                : new PTUPredicate(Array.isArray(targetPredicate) ? targetPredicate : [targetPredicate]);
        }
        super(source, item, options);
    }

    /** Identifies this rule on this actor: an unlinked token's actor has its own uuid. */
    get sourceKey() {
        return `${this.actor.uuid}/${this.item.id}/${this.sourceIndex ?? 0}`;
    }

    /** The Trainer whose party this rule speaks for. */
    get #sourceTrainer() {
        if (this.actor.type === "character") return this.actor;
        return this.actor.partyTrainer ?? null;
    }

    /**
     * Should this rule put its Effect on this actor?
     * @param {PTUActor} target
     * @param {{tokens?: Token[]}} [context] the target's tokens on the current scene
     */
    testTarget(target, { tokens = [] } = {}) {
        if (!this.includeSelf && target.uuid === this.actor.uuid) return false;

        switch (this.mode) {
            case "party": {
                if (target.type !== "pokemon") return false;
                const trainer = this.#sourceTrainer;
                if (!trainer || target.partyTrainer?.id !== trainer.id) return false;
                break;
            }
            case "allies":
                if (target.uuid !== this.actor.uuid && !this.actor.isAllyOf(target)) return false;
                if (!tokens.length) return false;
                break;
            case "enemies":
                if (!this.actor.isEnemyOf(target) || !tokens.length) return false;
                break;
            case "emanation":
                if (this.alliance === "allies" && target.uuid !== this.actor.uuid && !this.actor.isAllyOf(target)) return false;
                if (this.alliance === "enemies" && !this.actor.isEnemyOf(target)) return false;
                if (!this.#inRange(tokens)) return false;
                break;
            default:
                return false;
        }

        if (this.targetPredicate?.length > 0) {
            const predicate = this.resolveInjectedProperties(this.targetPredicate);
            const test = predicate instanceof PTUPredicate ? predicate : new PTUPredicate(predicate);
            if (!test.test(new Set(target.getRollOptions()))) return false;
        }
        return true;
    }

    /** The source's tokens on the current scene: its own token if unlinked, its linked tokens otherwise. */
    get sourceTokens() {
        if (!canvas?.ready) return [];
        if (this.actor.isToken) return [this.actor.token?.object].filter(Boolean);
        return this.actor.getActiveTokens(true, false);
    }

    /** Can this rule be a source right now? Party rules live in the world; the others need a token here. */
    get isActiveSource() {
        if (this.mode === "party") return !this.actor.isToken;
        return this.sourceTokens.length > 0;
    }

    #inRange(targetTokens) {
        const range = Number(this.range);
        if (!Number.isFinite(range) || !targetTokens.length) return false;
        const sourceTokens = this.sourceTokens;
        for (const source of sourceTokens) {
            for (const target of targetTokens) {
                if (source === target) return true;
                const distance = source.distanceTo?.(target);
                if (Number.isFinite(distance) && distance <= range) return true;
            }
        }
        return false;
    }

    /** The Effect's data, ready to create on a target. */
    async effectData() {
        const uuid = this.resolveInjectedProperties(this.uuid);
        let effect = null;
        try {
            effect = await fromUuid(uuid);
        }
        catch (error) {
            this.failValidation(`Failed to load effect UUID "${uuid}": ${error.message}`);
            return null;
        }
        if (!(effect instanceof CONFIG.PTU.Item.documentClass)) {
            this.failValidation(`Effect with UUID "${uuid}" not found or is not an item`);
            return null;
        }
        const data = effect.toObject();
        delete data._id;
        foundry.utils.setProperty(data, "flags.pe.massApplyEffect", true);
        foundry.utils.setProperty(data, "flags.pe.massApplyEffectSource", this.sourceKey);
        foundry.utils.setProperty(data, "flags.core.sourceId", effect.uuid);
        return data;
    }

    /**
     * Re-evaluate every MassApplyEffect of the world and of the current scene, and add or remove
     * the Effects on their targets. Active GM only.
     */
    static async applyToActors() {
        if (!game.user.isActiveGM) return;

        // The actors that can be a source or a target: world actors, plus the unlinked token actors
        // of the scene the GM is looking at, with their tokens there.
        const scene = canvas?.ready ? canvas.scene : null;
        const tokensOf = new Map();
        const actors = new Map(game.actors.map((a) => [a.uuid, a]));
        if (scene) {
            for (const token of canvas.tokens.placeables) {
                const actor = token.actor;
                if (!actor) continue;
                actors.set(actor.uuid, actor);
                if (!tokensOf.has(actor.uuid)) tokensOf.set(actor.uuid, []);
                tokensOf.get(actor.uuid).push(token);
            }
        }

        const sources = [];
        for (const actor of actors.values()) {
            for (const rule of actor.rules ?? []) {
                if (rule instanceof MassApplyEffectRuleElement && !rule.ignored && rule.isActiveSource && rule.test()) sources.push(rule);
            }
        }
        MassApplyEffectRuleElement.hasEmanation = sources.some((r) => r.mode === "emanation");
        MassApplyEffectRuleElement.hasSources = sources.length > 0;
        const activeKeys = new Set(sources.map((r) => r.sourceKey));

        for (const target of actors.values()) {
            const applied = target.items.filter((i) => i.flags?.pe?.massApplyEffect);
            if (!sources.length && !applied.length) continue;

            const tokens = tokensOf.get(target.uuid) ?? [];
            const wanted = sources.filter((rule) => rule.testTarget(target, { tokens }));
            const wantedKeys = new Set(wanted.map((r) => r.sourceKey));

            const toRemove = applied.filter((i) => {
                const key = i.flags.pe.massApplyEffectSource;
                return !wantedKeys.has(key) || !activeKeys.has(key);
            });
            if (toRemove.length) {
                await target.deleteEmbeddedDocuments("Item", toRemove.map((i) => i.id), { massApplyEffect: true });
            }

            const present = new Set(applied.filter((i) => !toRemove.includes(i)).map((i) => i.flags.pe.massApplyEffectSource));
            const toCreate = [];
            for (const rule of wanted) {
                if (present.has(rule.sourceKey)) continue;
                const data = await rule.effectData();
                if (data) toCreate.push(data);
            }
            if (toCreate.length) await target.createEmbeddedDocuments("Item", toCreate, { massApplyEffect: true });
        }
    }
}

/** Set by applyToActors, read by the hooks to skip work. */
MassApplyEffectRuleElement.hasEmanation = false;
MassApplyEffectRuleElement.hasSources = false;

export { MassApplyEffectRuleElement };
