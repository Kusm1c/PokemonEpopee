/**
 * Epopee: put hazards and walls on the map with the mouse - a click per square, right click or Escape to stop.
 */
import { localize } from "../i18n.js";
import { emitSocket, onSocket } from "../travel/socket.js";
import { WALL_DEFINITIONS } from "../environment/definitions.js";
import { placeHazard } from "../environment/hazards.js";

const PLACE = "moves.placeHazard";

/** @returns {Promise<{x: number, y: number}|null>} the top-left corner of the square clicked, null to stop */
function pickSquare() {
    return new Promise((resolve) => {
        const view = canvas.app.view ?? canvas.app.canvas;
        const end = (value) => {
            view.removeEventListener("pointerdown", onDown, true);
            document.removeEventListener("keydown", onKey, true);
            resolve(value);
        };
        const onDown = (event) => {
            if (event.button !== 0 && event.button !== 2) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.button === 2) return end(null);
            const point = canvas.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY });
            const { x, y } = canvas.grid.getTopLeftPoint(point);
            end({ x, y });
        };
        const onKey = (event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopImmediatePropagation();
            end(null);
        };
        view.addEventListener("pointerdown", onDown, true);
        document.addEventListener("keydown", onKey, true);
    });
}

/** @returns {Promise<number>} how many were placed */
async function pickAndPlace({ slug, count, title }) {
    if (!canvas?.ready) return 0;
    let placed = 0;
    while (placed < count) {
        ui.notifications.info(localize("PTU.Epopee.MoveRules.PickSquare", { move: title, n: placed + 1, count }));
        const point = await pickSquare();
        if (!point) break;
        if (slug in WALL_DEFINITIONS) {
            const { placeWall } = await import("../environment/walls.js");
            await placeWall({ ...point, slug });
        }
        else if (game.user.isGM) await placeHazard(point.x, point.y, slug);
        else if (game.users.activeGM) emitSocket(PLACE, { gmId: game.users.activeGM.id, sceneId: canvas.scene.id, ...point, slug });
        else {
            ui.notifications.warn(localize("PTU.Epopee.Environment.Notify.NoGm"));
            break;
        }
        placed++;
    }
    return placed;
}

onSocket(PLACE, async ({ gmId, sceneId, x, y, slug }) => {
    if (game.user.id !== gmId) return;
    // The GM's client places on the scene it shows.
    if (canvas.scene?.id !== sceneId) return ui.notifications.warn(localize("PTU.Epopee.MoveRules.OtherScene"));
    await placeHazard(x, y, slug);
});

export { pickAndPlace };
