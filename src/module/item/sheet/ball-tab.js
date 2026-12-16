/**
 * Epopee: the "Poké Ball" tab of the item sheet, where a Ball is written without rule
 * elements: base modifier, bonuses and their conditions, what the capture does to the
 * Pokémon, sheet background and craft cost (data: system/ball-bonus.js).
 */

import { sluggify } from "../../../util/misc.js";
import { localize } from "../../i18n.js";
import { THEMES } from "../../actor/pokemon/ball-theme.js";
import { BONUS_TYPES, ballBonuses, ballEffectHtml } from "../../system/ball-bonus.js";
import { WEATHER_DEFINITIONS } from "../../environment/definitions.js";
import { ALL_STATUS_DEFINITIONS } from "../../statuses/definitions.js";

/** The Ball each theme was drawn for, by its French name (ball-theme.js). */
const THEME_LABELS = {
    default: "Poké / Basic Ball", great: "Super Ball", ultra: "Hyper Ball", lure: "Appât Ball",
    dive: "Scuba Ball", dusk: "Sombre Ball", quick: "Rapide Ball", heavy: "Masse Ball",
    level: "Niveau Ball", moon: "Lune Ball", nest: "Faiblo Ball", timer: "Chrono Ball",
    repeat: "Bis Ball", net: "Filet Ball", luxury: "Luxe Ball", friend: "Copain Ball",
    premier: "Honor Ball", heal: "Soin Ball", park: "Parc Ball", sport: "Compét’ Ball",
    cherish: "Mémoire Ball", fast: "Speed Ball"
};

const l = (key, data) => localize(`PTU.Epopee.ItemSheet.Ball.${key}`, data);

/** Display name of a type, condition or weather slug. */
function slugName(kind, slug) {
    const path = { type: "PTU.Type", condition: "PTU.Epopee.Status.Label", weather: "PTU.Epopee.Environment.Weather" }[kind];
    const key = `${path}.${slug}`;
    return game.i18n.has(key) ? game.i18n.localize(key) : slug;
}

function options(entries, selected) {
    return entries.map(([value, label]) => ({ value, label, selected: value === selected }));
}

function sorted(slugs, kind) {
    return slugs.map(s => [s, slugName(kind, s)]).sort((a, b) => a[1].localeCompare(b[1]));
}

function typeSlugs() {
    return Object.keys(CONFIG.PTU.data.typeEffectiveness).filter(t => t !== "Untyped").map(t => t.toLowerCase());
}

const itemBonuses = (item) => ballBonuses(item.system, item.system.slug || sluggify(item.name));

/** Template data of the tab. */
function ballTabData(item) {
    const ball = item.system.ball ?? {};
    const rows = itemBonuses(item).map((bonus, index) => {
        const definition = BONUS_TYPES[bonus.type] ?? BONUS_TYPES.manual;
        const argument = String(bonus.arg ?? "");
        const [first = "", second = ""] = argument.split(",");
        const choices = {
            condition: () => sorted(Object.keys(ALL_STATUS_DEFINITIONS), "condition"),
            weather: () => sorted(Object.keys(WEATHER_DEFINITIONS), "weather")
        }[definition.arg];

        return {
            index,
            value: Number(bonus.value) || 0,
            arg: argument,
            text: bonus.text ?? "",
            manual: !!bonus.manual,
            scaled: !!definition.scaled,
            // A hand-ticked bonus is manual by nature, a scaled one cannot be.
            canBeManual: !definition.scaled && bonus.type !== "manual",
            types: options(Object.keys(BONUS_TYPES).map(t => [t, l(`Type.${t}`)]), bonus.type),
            isTypes: definition.arg === "types",
            firstType: options(sorted(typeSlugs(), "type"), first),
            secondType: options([["", "—"], ...sorted(typeSlugs(), "type")], second),
            choices: choices ? options([["", "—"], ...choices()], argument) : null,
            isNumber: definition.arg === "number",
            isText: ["capability", "text"].includes(definition.arg),
            argLabel: definition.arg === "none" ? "" : l(`Arg.${bonus.type}`)
        };
    });

    const themes = [...THEMES].map(t => [t, THEME_LABELS[t] ?? `${t.charAt(0).toUpperCase()}${t.slice(1)} Ball`])
        .sort((a, b) => a[1].localeCompare(b[1]));

    return {
        rows,
        capture: {
            loyalty: Number(ball.capture?.loyalty) || 0,
            heal: !!ball.capture?.heal,
            moment: !!ball.capture?.moment
        },
        craft: ball.craft ?? "",
        themes: options([["", l("ThemeFromName")], ...themes], ball.theme ?? ""),
        // Rules of the item on the capture roll count too: say so, the tab does not show them.
        hasRules: (item.system.rules ?? []).some(r => (r.selectors ?? []).some(s => String(s).includes("capture-roll")))
    };
}

/** The bonuses as the form shows them. */
function readRows(html) {
    return html.find(".ball-bonus").toArray().map(row => {
        const field = (name) => row.querySelector(`[data-ball-field="${name}"]`);
        const type = field("type").value;
        // A new condition type starts afresh: the old argument and wording mean nothing to it.
        const changed = type !== row.dataset.type;
        const args = [...row.querySelectorAll('[data-ball-field="arg"]')].map(e => e.value.trim()).filter(Boolean);
        const defaultArg = BONUS_TYPES[type]?.defaultArg ?? (BONUS_TYPES[type]?.arg === "types" ? "normal" : "");
        return {
            type,
            value: Number(field("value").value) || 0,
            arg: changed ? String(defaultArg) : [...new Set(args)].join(","),
            text: changed ? "" : field("text").value.trim(),
            manual: !!field("manual")?.checked
        };
    });
}

/** The craft quote already written in the effect, one line per paragraph. */
function quotedCraft(effect) {
    const quote = /<blockquote>([\s\S]*?)<\/blockquote>/.exec(effect ?? "")?.[1];
    if (!quote) return "";
    // DOMParser: what was typed in the effect is not run.
    const { body } = new DOMParser().parseFromString(quote.replace(/<\/p>/g, "</p>\n"), "text/html");
    return body.textContent.split("\n").map(line => line.trim()).filter(Boolean).join("\n");
}

async function writeEffect(item) {
    const effect = ballEffectHtml({
        modifier: item.system.modifier,
        bonuses: itemBonuses(item),
        capture: item.system.ball?.capture,
        craft: item.system.ball?.craft || quotedCraft(item.system.effect),
        name: slugName
    });
    if (item.system.effect?.trim()) {
        const confirmed = await Dialog.confirm({
            title: l("Generate"),
            content: `<p>${l("GenerateConfirm")}</p>${effect}`,
            defaultYes: false
        });
        if (!confirmed) return;
    }
    await item.update({ "system.effect": effect });
}

/** @param {JQuery} html the sheet's form @param {Item} item */
function activateBallListeners(html, item) {
    // These controls have no `name`: the list is saved as a whole, not by the form.
    const save = (bonuses) => item.update({ "system.ball.bonuses": bonuses });

    html.find("[data-ball-field]").on("change", (event) => {
        event.stopPropagation();
        save(readRows(html));
    });
    html.find('[data-action="ball-add"]').on("click", () => {
        save([...readRows(html), { type: "manual", value: 20, arg: "", text: "", manual: false }]);
    });
    html.find('[data-action="ball-remove"]').on("click", (event) => {
        const index = Number(event.currentTarget.dataset.index);
        save(readRows(html).filter((_, i) => i !== index));
    });
    html.find('[data-action="ball-effect"]').on("click", () => writeEffect(item));

    html.find('[data-action="ball-toggle"]').on("change", async (event) => {
        event.stopPropagation();
        const enabled = event.currentTarget.checked;
        const updates = { "system.subtype": enabled ? "pokeball" : "" };
        if (enabled) {
            updates["system.modifier"] = item.system.modifier ?? -15;
            if (!item.system.ball?.bonuses) updates["system.ball.bonuses"] = [];
        }
        await item.update(updates);
        // The throw belongs to the Ball's document class, chosen when the item is loaded.
        ui.notifications.info(l("Reload"));
    });
}

export { activateBallListeners, ballTabData, slugName };
