/**
 * Epopee sheet data shared by the Pokemon and Trainer sheets.
 *
 * Both sheets show the same derived values - Fragments, STAB, the MdS gauges, the
 * three skill groups - so the maths lives here once. Sheet-specific pieces (Loyalty
 * gates on the Pokemon, item slots on the Trainer) stay in their own sheet class.
 */

import { MAX_COMBAT_STAGES } from "../combat-math/config.js";
import { clampStages, fragment, mdsTerm, stabValue } from "../combat-math/formula.js";
import { flavoursForNature } from "../natures/flavors.js";
import { SKILL_DIE_SIZE, SKILL_GROUPS, SKILL_GROUP_OVERRIDES, skillRank, skillRankBonus } from "../skills/config.js";
import { hpFragment } from "../statuses/roll.js";
import { commonMoveAccess } from "../moves/common.js";
import { localize } from "../i18n.js";
import { skillTip } from "../skills/preview.js";

/**
 * Per-stat Fragments and MdS gauge state.
 *
 * Fragments read `preStage` - the figure before PTR's +-10%-per-stage multiplier -
 * which is the same value the damage formula uses, so the sheet can never disagree
 * with the dice. See combat-math/actor.js `statForFormula`.
 */
function prepareStatDisplay(actor) {
    const stats = actor.system.stats ?? {};
    const level = actor.system.level?.current ?? 1;

    const fragments = {};
    const gauges = {};

    for (const [key, stat] of Object.entries(stats)) {
        if (key !== "hp") fragments[key] = fragment(stat.preStage ?? stat.total ?? stat.value ?? 0);
        if (!stat.stage) continue;

        const current = clampStages((stat.stage.value ?? 0) + (stat.stage.mod ?? 0));
        const term = mdsTerm(level, current);
        gauges[key] = {
            current,
            positive: Array.from({ length: MAX_COMBAT_STAGES }, (_, i) => ({ index: i + 1, filled: current > i })),
            negative: Array.from({ length: MAX_COMBAT_STAGES }, (_, i) => ({ index: -(i + 1), filled: current < -i })),
            dice: term.dice || "-",
            formula: term.formula || ""
        };
    }

    // PRE and ESQ get the same gauge, and their MdS the same dice: the accuracy check rolls
    // them (system/check/attack.js), on the attack for PRE, on the difficulty for ESQ.
    const secondaryGauges = {};
    for (const [key, stat] of Object.entries(actor.system.secondaryStats ?? {})) {
        const current = clampStages((Number(stat?.stage?.value) || 0) + (Number(stat?.stage?.mod) || 0));
        const term = mdsTerm(level, current);
        secondaryGauges[key] = {
            current,
            positive: Array.from({ length: MAX_COMBAT_STAGES }, (_, i) => ({ index: i + 1, filled: current > i })),
            negative: Array.from({ length: MAX_COMBAT_STAGES }, (_, i) => ({ index: -(i + 1), filled: current < -i })),
            dice: term.dice || "-",
            formula: term.formula || ""
        };
    }

    return { fragments, gauges, secondaryGauges };
}

/**
 * Bucket skills into VOLONTÉ / SAVOIR / ÉMOTION and flatten every value the row needs.
 *
 * Flattened deliberately: grouping adds nesting, and `../` paths in Handlebars resolve
 * against context depth, so they break silently when the depth changes.
 */
function prepareSkillGroups(actor) {
    const skills = Object.entries(actor.system.skills ?? {});
    const groups = SKILL_GROUPS.map(g => ({ ...g, skills: [] }));
    const other = { id: "other", labelKey: "PTU.Epopee.SkillGroupOther", colour: "#777777", text: "#fff", skills: [] };
    const origins = actor.origins ?? {};

    for (const [key, skill] of skills) {
        // Same helper the roll engine uses, so the formula printed here cannot drift
        // from the dice actually thrown. See system/check/skill.js prepareModifiers.
        const diceCount = skillRank(skill);
        const modifier = skillRankBonus(diceCount) + (skill.modifier?.total ?? 0);

        // Belt and braces: derived fields are set during data prep, but a skill the
        // species data doesn't know about used to arrive here bare and render as
        // "PTU.Skills.undefined". Falling back to the key keeps the row readable.
        const slug = skill.slug ?? key;
        const rank = skill.rank ?? "invalid";

        // The group is the one that holds the row (Intimidation sits in ÉMOTION whatever type the actor stored),
        // so the row takes the colour of that group.
        const group = SKILL_GROUP_OVERRIDES[key] ?? skill.type;

        const entry = {
            key,
            type: SKILL_GROUPS.some(g => g.id === group) ? group : skill.type,
            rank,
            labelKey: `PTU.Skills.${slug}`,
            rankLabelKey: `PTU.Skill${rank.toString().capitalize()}`,
            rollFormula: `${diceCount}d${SKILL_DIE_SIZE}${modifier ? (modifier > 0 ? `+${modifier}` : `${modifier}`) : ""}`,
            valuePath: `system.skills.${key}.value.value`,
            value: skill.value?.value,
            valueMod: skill.value?.mod,
            valueTotal: skill.value?.total,
            valueOrigins: foundry.utils.getProperty(origins, `system.skills.${key}.value.mod`),
            modifierPath: `system.skills.${key}.modifier.value`,
            modifierValue: skill.modifier?.value,
            modifierMod: skill.modifier?.mod,
            modifierTotal: skill.modifier?.total,
            modifierOrigins: foundry.utils.getProperty(origins, `system.skills.${key}.modifier.mod`),
            // The recap of the roll (formula, range, where each part comes from), shown on the row's idle zones.
            tip: skillTip({
                title: game.i18n.localize(`PTU.Skills.${slug}`),
                rankLabel: game.i18n.localize(`PTU.Skill${rank.toString().capitalize()}`),
                dice: skill.value?.total,
                modifier: skill.modifier?.total,
                actor,
                key
            })
        };

        (groups.find(g => g.id === group) ?? other).skills.push(entry);
    }

    return other.skills.length ? [...groups, other] : groups;
}

/**
 * The block both sheets put on `data.epopee`.
 *
 * @param {object} actor
 * @param {{includeFlavours?: boolean}} [options] Flavours are Nature-driven, so only
 *        meaningful for Pokemon - a Trainer has no Nature.
 */
function prepareEpopeeSheetData(actor, { includeFlavours = false } = {}) {
    const level = actor.system.level?.current ?? 1;
    const { fragments, gauges, secondaryGauges } = prepareStatDisplay(actor);

    const data = {
        fragments,
        gauges,
        secondaryGauges,
        hpFragment: hpFragment(actor.system.health?.max ?? 0),
        stab: stabValue(level),
        skillDieSize: SKILL_DIE_SIZE,
        skillGroups: prepareSkillGroups(actor),
        contestMode: actor.getFlag("pe", "contestMode") === true
    };

    if (includeFlavours) {
        data.flavours = flavoursForNature(actor.system.nature?.value, CONFIG.PTU.data.natureData);
    }

    return data;
}

/**
 * Keep the copies of a field shown on several tabs (HP, name, gender...) in step with
 * the named field.
 *
 * Only one copy keeps its `name`; the others carry `data-link` instead. Two inputs
 * sharing a name make FormDataExtended submit an array ([45, 45]) rather than a number,
 * so a copy stays unnamed and hands its edit to the named field. Capture phase, so this
 * runs before submitOnChange reads the form.
 */
function bindLinkedFields(sheet) {
    const form = sheet.form;
    if (!form) return;
    form.addEventListener("change", (event) => {
        const path = event.target?.dataset?.link;
        if (!path) return;
        const field = form.querySelector(`[name="${CSS.escape(path)}"]`);
        if (!field) return;
        if (field.type === "checkbox") field.checked = event.target.checked;
        else field.value = event.target.value;
    }, true);
}

/**
 * Skill choices for the sheet's selects, named in the player's language. The skill data
 * carries an English `label` ("Technology Ed") that would otherwise show as is.
 *
 * @returns {{value: string, label: string}[]}
 */
function skillOptions(actor) {
    return Object.entries(actor.system.skills ?? {}).map(([key, skill]) => {
        const slug = skill.slug ?? key;
        return { value: slug, label: game.i18n.localize(`PTU.Skills.${slug}`) };
    });
}

/**
 * The Common Moves panel: Lutte, Garde, Réaction and any other move ticked "common" in the
 * Moves compendium, with whether this actor's Loyalty unlocks it.
 */
function prepareCommonMoves(actor) {
    const entries = [];
    for (const statistic of actor.attacks ?? []) {
        const item = statistic.item;
        if (!item?.system?.common || item.id) continue;

        const access = commonMoveAccess(actor, item);
        const status = !access.required
            ? ""
            : access.locked
                ? localize("PTU.Epopee.LoyaltyProgress", { current: access.current, required: access.required })
                : localize("PTU.Epopee.LoyaltyMet", { required: access.required });

        entries.push({
            item,
            id: item.realId,
            locked: access.locked,
            required: access.required,
            status,
            hint: access.locked ? localize("PTU.Epopee.LockedLoyalty", { required: access.required, current: access.current }) : ""
        });
    }
    return entries.sort((a, b) => a.required - b.required || a.item.name.localeCompare(b.item.name, game.i18n.lang));
}

export { prepareEpopeeSheetData, prepareStatDisplay, prepareSkillGroups, bindLinkedFields, skillOptions, prepareCommonMoves };
