function extractModifiers(synthetics, selectors, options = {}) {
    const { modifierAdjustments, statisticsModifiers } = synthetics;
    const modifiers = Array.from(new Set(selectors))
        .flatMap((s) => statisticsModifiers[s] ?? [])
        .flatMap((d) => d(options) ?? []);
    for (const modifier of modifiers) {
        modifier.adjustments = extractModifierAdjustments(modifierAdjustments, selectors, modifier.slug);
    }

    return modifiers;
}

function extractModifierAdjustments(
    adjustmentsRecord,
    selectors,
    slug
) {
    const adjustments = Array.from(new Set(selectors.flatMap((s) => adjustmentsRecord[s] ?? [])));
    return adjustments.filter((a) => [slug, null].includes(a.slug));
}

function extractNotes(rollNotes, selectors) {
    return selectors.flatMap(s => (rollNotes[s] ?? []).map(n => n.clone()));
}

function extractDamageDice(deferredDice, selectors, options = {}) {
    return selectors
        .flatMap(s => deferredDice[s] ?? [])
        .flatMap(d => d(options) ?? []);
}

/**
 * Epopee: the options of a roll, with how effective the move is on this very target. The roll may
 * have had several, and `move:super-effective` said only that one of them was weak to it.
 */
function againstTarget(options, { origin, target, item }) {
    if (!item?.getRollOptionsWithTarget || origin === target) return [...options];
    return [...[...options].filter((o) => o !== "move:super-effective" && o !== "move:not-very-effective"), ...item.getRollOptionsWithTarget(target)];
}

async function extractEphemeralEffects({ affects, origin, target, item, domains, options }) {
    if (!(origin && target)) return [];

    const [effectsFrom, effectsTo] = affects === "target" ? [origin, target] : [target, origin];
    const fullOptions = [...againstTarget(options, { origin, target, item }), ...effectsTo.getSelfRollOptions(affects)];
    const resolvables = item?.type == "move" ? { move: item } : {};
    return (
        await Promise.all(
            domains
                .flatMap(s => effectsFrom.synthetics.ephemeralEffects[s]?.[affects] ?? [])
                .map(d => d({ test: fullOptions, resolvables }))
        )
    ).flatMap(e => e ?? [])
}

async function extractApplyEffects({ affects, origin, target, item, domains, options, roll }) {
    if (!(origin && target)) return [];

    const [effectsFrom, effectsTo] = affects === "target" ? [origin, target] : [target, origin];
    const fullOptions = [...againstTarget(options, { origin, target, item }), ...effectsTo.getSelfRollOptions(affects)];
    const resolvables = item?.type == "move" ? { move: item } : {};
    return (
        await Promise.all(
            domains
                .flatMap(s => effectsFrom.synthetics.applyEffects[s]?.[affects] ?? [])
                .map(d => d({ test: fullOptions, resolvables, roll }))
        )
    ).flatMap(e => e ?? [])
}

/**
 * Epopee: slugs of the Effects the actor's RemoveEffect rules take off it in these domains.
 * @param {{actor: Actor, domains: string[], options: string[]|Set<string>}} params
 * @returns {string[]}
 */
function extractRemoveEffects({ actor, domains, options }) {
    if (!actor?.synthetics?.removeEffects) return [];
    const test = [...options, ...(actor.getSelfRollOptions?.("origin") ?? [])];
    return [...new Set(
        domains
            .flatMap(s => actor.synthetics.removeEffects[s] ?? [])
            .map(d => d({ test }))
            .filter(slug => !!slug)
    )];
}

function extractRollSubstitutions(substitutions, domains, rollOptions) {
    return domains
        .flatMap((d) => foundry.utils.deepClone(substitutions?.[d] ?? []))
        .filter((s) => s.predicate?.test(rollOptions) ?? true);
}

async function processPreUpdateActorHooks(changed, { pack }) {
    const actorId = String(changed._id);
    const actor = pack ? await game.packs.get(pack)?.getDocument(actorId) : game.actors.get(actorId);
    if (!(actor instanceof CONFIG.PTU.Actor.documentClass)) return;

    if (actor.prototypeToken.actorLink !== true) {
        changed.prototypeToken ??= {};
        changed.prototypeToken.actorLink = true;
    }

    // Run preUpdateActor rule element callbacks
    const rules = actor.rules.filter((r) => !!r.preUpdateActor);
    if (rules.length === 0) return;

    actor.flags.pe.rollOptions = actor.clone(changed, { keepId: true }).flags.pe.rollOptions;
    const createDeletes = (
        await Promise.all(
            rules.map(
                (r) =>
                    actor.items.has(r.item.id) ? r.preUpdateActor() : { create: [], delete: [] })
        )
    ).reduce(
        (combined, cd) => ({
            create: [...combined.create, ...cd.create],
            delete: Array.from(new Set([...combined.delete, ...cd.delete])),
        }),
        { create: [], delete: [] }
    );
    createDeletes.delete = createDeletes.delete.filter((id) => actor.items.has(id));

    await actor.createEmbeddedDocuments("Item", createDeletes.create, { keepId: true, render: false });
    await actor.deleteEmbeddedDocuments("Item", createDeletes.delete, { render: false });
}

export { extractEphemeralEffects, extractApplyEffects, extractRemoveEffects, extractDamageDice, extractNotes, extractModifierAdjustments, extractRollSubstitutions, extractModifiers, processPreUpdateActorHooks }

globalThis.extractEphemeralEffects = extractEphemeralEffects;
globalThis.extractDamageDice = extractDamageDice;
globalThis.extractNotes = extractNotes;
globalThis.extractModifierAdjustments = extractModifierAdjustments;
globalThis.extractRollSubstitutions = extractRollSubstitutions;
globalThis.extractModifiers = extractModifiers;
