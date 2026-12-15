/**
 * Epopee: the Carapace Mue (`flags.pe.useAction: "shed-shell"`), used from its chat card.
 * A Free Action: the Pokémon escapes every Trap, is recalled, and another one may come out.
 * Single use. Only the Traps are removed here: the other statuses a recall purges ask for a
 * full turn in the Ball ("Rappel" button of the Pokémon sheet).
 */
import { statusDefinition } from "./definitions.js";
import { statusLabel } from "./engine.js";
import { localize } from "../i18n.js";

const K = "PTU.Epopee.Status.ShedShell";

/** The Pokémon that sheds: the holder, else the one Pokémon targeted or selected. */
function bearerOf(item, targets) {
    if (item.actor?.type === "pokemon") return item.actor;
    const owned = (tokens) => tokens.map(t => t.actor).filter(a => a?.type === "pokemon" && a.isOwner);
    const targeted = owned([...targets]);
    const pool = targeted.length ? targeted : owned(canvas?.tokens?.controlled ?? []);
    return pool.length === 1 ? pool[0] : null;
}

/**
 * @param {Item} item the Carapace Mue, owned by the Pokémon or by its Trainer
 * @param {object} [options]
 * @param {Token[]} [options.targets]
 * @returns {Promise<boolean>} whether the item was used up
 */
async function useShedShell(item, { targets = [...game.user.targets] } = {}) {
    const bearer = bearerOf(item, targets);
    if (!bearer) {
        ui.notifications.warn(localize(`${K}.NoPokemon`));
        return false;
    }

    const traps = (bearer.conditions?.active ?? []).filter(condition =>
        statusDefinition(condition.slug)?.kind === "trap" && bearer.items.has(condition.id));
    const names = traps.map(statusLabel);
    for (const trap of traps) {
        // Removing one may already have removed another (granted effects).
        if (bearer.items.has(trap.id)) await trap.delete();
    }

    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: bearer }),
        content: `<p><b>${item.name}</b></p><p>${names.length
            ? localize(`${K}.Escape`, { name: bearer.name, traps: names.join(", ") })
            : localize(`${K}.Recalled`, { name: bearer.name })}</p><p>${localize(`${K}.SendOut`)}</p>`
    });

    const quantity = Number(item.system.quantity) || 1;
    if (quantity > 1) await item.update({ "system.quantity": quantity - 1 });
    else await item.delete();
    return true;
}

export { useShedShell };
