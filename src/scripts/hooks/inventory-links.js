import { LINKS_FLAG } from "../../module/actor/sheet/inventory-sections.js";

/**
 * Epopee: an expedition inventory shows the items of the characters it references, so its
 * sheet has to follow them: when one of those characters gains, loses or changes an item
 * (or their slots), every open sheet that references them is drawn again.
 */
export const InventoryLinksHooks = {
    listen() {
        const refresh = (actor) => {
            if (!actor?.id) return;
            for (const app of Object.values(ui.windows)) {
                const shown = app?.actor;
                if (!app.rendered || !shown || shown.id === actor.id) continue;
                const links = Object.values(shown.getFlag?.("pe", LINKS_FLAG) ?? {});
                if (links.some(link => link?.actorId === actor.id)) app.render(false);
            }
        };

        for (const hook of ["createItem", "updateItem", "deleteItem"]) {
            Hooks.on(hook, (item) => refresh(item.parent));
        }
        Hooks.on("updateActor", (actor) => refresh(actor));
    }
};
