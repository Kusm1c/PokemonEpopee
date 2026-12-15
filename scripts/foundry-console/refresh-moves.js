// Épopée : remet les Capacités déjà posées sur les acteurs au niveau du compendium pe.moves.
// À coller dans une macro Foundry de type Script, à lancer en MJ, APRÈS l'import des lots.
// SIMULATION = true : liste les différences (console F12) sans rien écrire.
// Attention : les retouches faites à la main sur ces champs sont écrasées.
const SIMULATION = true;

const FIELDS = ["effect", "snippet", "rules", "referenceEffect", "slug", "type", "category",
    "damageBase", "frequency", "ac", "range", "keywords"];
const PREFIX = "Compendium.pe.moves.";

/** Comparaison sans ordre des clés ni clés vides. */
const normal = (v) => Array.isArray(v) ? v.map(normal)
    : v && typeof v === "object"
        ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] != null).map((k) => [k, normal(v[k])]))
        : v;
const same = (a, b) => JSON.stringify(normal(a ?? null)) === JSON.stringify(normal(b ?? null));

if (!game.user.isGM) return ui.notifications.error("Réservé au MJ.");
const documents = await game.packs.get("pe.moves").getDocuments();
const latest = new Map(documents.map((d) => [d.id, d.toObject()]));

// Acteurs du monde, plus les tokens non liés (seulement leurs objets propres).
const tokenActors = game.scenes.contents.flatMap((scene) =>
    scene.tokens.contents.filter((t) => !t.actorLink && t.actor).map((t) => t.actor));

let changedMoves = 0;
let changedActors = 0;
const orphans = [];
for (const actor of [...game.actors.contents, ...tokenActors]) {
    const own = actor.isToken ? new Set((actor.token._source.delta?.items ?? []).map((i) => i._id)) : null;
    const updates = [];
    for (const item of actor.items.filter((i) => i.type === "move")) {
        if (own && !own.has(item.id)) continue;
        const source = String(item.flags?.core?.sourceId || item._stats?.compendiumSource || "");
        const reference = source.startsWith(PREFIX) ? latest.get(source.split(".").at(-1)) : null;
        if (!reference) {
            orphans.push(`${actor.name} : ${item.name}`);
            continue;
        }
        const current = item.toObject().system;
        // Un Trait peut donner une Capacité avec sa propre fréquence : on la garde.
        const fields = FIELDS.filter((f) => !(f === "frequency" && item.flags?.pe?.grantedBy))
            .filter((f) => reference.system[f] !== undefined && !same(current[f], reference.system[f]));
        if (!fields.length) continue;
        const update = { _id: item.id, "system.schema.version": reference.system.schema?.version };
        for (const f of fields) update[`system.${f}`] = reference.system[f];
        updates.push(update);
        console.log(`${actor.name} : ${item.name} [${fields.join(", ")}]`);
    }
    if (!updates.length) continue;
    changedActors++;
    changedMoves += updates.length;
    if (!SIMULATION) await actor.updateEmbeddedDocuments("Item", updates);
}

if (orphans.length) console.log(`Sans lien avec pe.moves (non touchées) :\n${orphans.join("\n")}`);
ui.notifications.info(`${SIMULATION ? "Simulation : " : ""}${changedMoves} Capacité(s) `
    + `${SIMULATION ? "à mettre à jour" : "mise(s) à jour"} sur ${changedActors} acteur(s). Détail en console (F12).`);
