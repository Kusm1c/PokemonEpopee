import { localize } from "../i18n.js";
// Epopee: weather, fields and zones are global Effects now (environment/global-effects.js,
// compendium Effects of the "Environnement" folder). What stays here: hazards and walls.

const HAZARD_DEFINITIONS = {
    "sticky-web": {
        get label() { return localize("PTU.Epopee.Environment.Hazard.sticky-web"); },
        triggerRadius: 0,
        maxStacks: 1,
        oncePerTurn: true,
        stageDeltas: { spd: -1 }
    },
    spikes: {
        get label() { return localize("PTU.Epopee.Environment.Hazard.spikes"); },
        triggerRadius: 0,
        maxStacks: 3,
        hpDamageFractionPerStack: 1
    },
    "toxic-spikes": {
        get label() { return localize("PTU.Epopee.Environment.Hazard.toxic-spikes"); },
        triggerRadius: 0,
        maxStacks: 2,
        poisonIntensityPerStack: 1
    },
    "rock-trap": {
        get label() { return localize("PTU.Epopee.Environment.Hazard.rock-trap"); },
        triggerRadius: 3,
        maxStacks: 1,
        hpDamageFraction: 2,
        selfDestructs: true
    },
    "sharp-trap": {
        get label() { return localize("PTU.Epopee.Environment.Hazard.sharp-trap"); },
        triggerRadius: 0,
        maxStacks: 1,
        damageFormula: "7d10 + 28",
        selfDestructs: true,
        note: "Should also add the summoner's Special Attack as a Powerful move - not automated, no summoner-tracking exists yet."
    }
}

const WALL_DEFINITIONS = {
    reflect: {
        get label() { return localize("PTU.Epopee.Environment.Wall.reflect"); },
        duration: 5,
        extendedDuration: 8,
        note: "Treats the Defense of allies behind it as +2 Combat Stage against moves passing through. Ignored by Critical Hits. Not auto-applied - adjudicate manually."
    },
    "light-screen": {
        get label() { return localize("PTU.Epopee.Environment.Wall.light-screen"); },
        duration: 5,
        extendedDuration: 8,
        note: "Treats the Special Defense of allies behind it as +2 Combat Stage against moves passing through. Ignored by Critical Hits. Not auto-applied - adjudicate manually."
    },
    "aurora-veil": {
        get label() { return localize("PTU.Epopee.Environment.Wall.aurora-veil"); },
        duration: 5,
        extendedDuration: 8,
        note: "Treats the Defense AND Special Defense of allies behind it as +2 Combat Stage against moves passing through. Ignored by Critical Hits. Not auto-applied - adjudicate manually."
    },
    "rune-protect": {
        get label() { return localize("PTU.Epopee.Environment.Wall.rune-protect"); },
        duration: 5,
        extendedDuration: 8,
        note: "Moves passing through cannot apply Status alterations to allies behind it. Ignored by Critical Hits. Not auto-applied - adjudicate manually."
    },
    "mist": {
        get label() { return localize("PTU.Epopee.Environment.Wall.mist"); },
        duration: 5,
        extendedDuration: 8,
        note: "Moves and Abilities passing through cannot cause Combat Stages reductions to allies behind it. Ignored by Critical Hits. Not auto-applied - adjudicate manually."
    },
    "smokescreen": {
        get label() { return localize("PTU.Epopee.Environment.Wall.smokescreen"); },
        duration: 5,
        extendedDuration: 8,
        note: "Moves targeting allies behind it get +3 PRÉ if they have one. Not auto-applied - adjudicate manually."
    },
    "telekinesis": {
        get label() { return localize("PTU.Epopee.Environment.Wall.telekinesis"); },
        duration: 5,
        extendedDuration: 8,
        note: "Moves targeting allies behind it get +3 PRÉ if they have one. Not auto-applied - adjudicate manually."
    }
}

export { HAZARD_DEFINITIONS, WALL_DEFINITIONS }
