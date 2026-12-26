/**
 * The tables and worked examples of the rulebook (docs/livre-de-regles), computed from the code the
 * system runs on: a number changed there changes here at the next build, and the book cannot disagree.
 */
import { readFileSync } from "node:fs";
import {
    FRAGMENT_DIVISOR, MDS_DIE_BY_LEVEL
} from "../../src/module/combat-math/config.js";
import { applyDamageFormula, attackTerm, computePower, defenseTerm, mdsDieSize, stabValue } from "../../src/module/combat-math/formula.js";
import { SKILL_DIE_SIZE, SKILL_RANK_BONUS } from "../../src/module/skills/config.js";
import { captureHpDifficulty, CAPTURE_BASE_DC, CAPTURE_NATURAL } from "../../src/module/system/capture.js";
import { CONDITIONS, PATHS, TERRAINS, TRAVEL_PACES } from "../../src/module/travel/tables.js";
import { COAT_DEFINITIONS, STATUS_DEFINITIONS, TRAP_DEFINITIONS } from "../../src/module/statuses/definitions.js";
import { STATUS_TIERS } from "../../src/module/statuses/config.js";
import { HAZARD_DEFINITIONS, WALL_DEFINITIONS } from "../../src/module/environment/definitions.js";
import { getOrigins } from "../../src/module/origins/data.js";
import { FLAVOUR_BY_STAT } from "../../src/module/natures/flavors.js";
import { natureData } from "../../src/scripts/config/data/nature.js";
import { dbData } from "../../src/scripts/config/data/damage-base.js";
import { levelProgression } from "../../src/scripts/config/data/level-progression.js";
import { typeEffectiveness } from "../../src/scripts/config/data/effectiveness.js";

const fr = JSON.parse(readFileSync(new URL("../../static/lang/fr.json", import.meta.url), "utf8")).PTU;
const E = fr.Epopee;

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

const row = (cells) => `| ${cells.join(" | ")} |`;
const table = (head, rows) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
const number = (value) => Number(value).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
const signed = (value) => (value > 0 ? `+${value}` : `${value}`);

/** "2d8+10" -> {count, faces, flat} */
function dice(formula) {
    const [, count, faces, flat] = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(formula);
    return { count: Number(count), faces: Number(faces), flat: Number(flat ?? 0) };
}
const average = ({ count, faces, flat }) => count * (faces + 1) / 2 + flat;

/** The chances, out of 100, that `ranks`d20 + 10 x ranks reaches `dc`, the best of `rolls` kept. */
function skillChance(ranks, dc, rolls = 1) {
    let odds = new Map([[0, 1]]);
    for (let i = 0; i < ranks; i++) {
        const next = new Map();
        for (const [sum, p] of odds) for (let face = 1; face <= SKILL_DIE_SIZE; face++) next.set(sum + face, (next.get(sum + face) ?? 0) + p / SKILL_DIE_SIZE);
        odds = next;
    }
    let p = 0;
    for (const [sum, chance] of odds) if (sum + ranks * SKILL_RANK_BONUS >= dc) p += chance;
    return 100 * (1 - (1 - p) ** rolls);
}
const percent = (value) => (value >= 99.95 ? "100 %" : value < 0.05 ? "—" : value < 1 ? "< 1 %" : `${Math.round(value)} %`);

const TYPES = ["Normal", "Fire", "Water", "Grass", "Electric", "Ice", "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"];
const typeName = (type) => fr.Type[type.toLowerCase()];
const STATS = { HP: "PV", Attack: "Attaque", Defense: "Défense", "Special Attack": "Attaque Spéciale", "Special Defense": "Défense Spéciale", Speed: "Vitesse" };
const FLAVOURS = { Spicy: "Épicé", Sour: "Acide", Sweet: "Sucré", Dry: "Sec", Bitter: "Amer" };
const list = (types) => types.length ? types.map(typeName).join(", ") : "—";

/* -------------------------------------------- */
/*  Tables                                      */
/* -------------------------------------------- */

/** The results a band of a status roll covers: "100 ou moins", "101 à 125", "126 ou plus". */
function bandRange(tiers) {
    const index = tiers.map((id) => STATUS_TIERS.findIndex((t) => t.id === id));
    const from = Math.min(...index) ? STATUS_TIERS[Math.min(...index) - 1].max + 1 : null;
    const to = STATUS_TIERS[Math.max(...index)].max;
    if (from === null) return `${to} ou moins`;
    return to === Infinity ? `${from} ou plus` : `${from} à ${to}`;
}

/** What a status does as long as it lasts, whatever the rolls (compendium Effets). */
const STATUS_PERMANENT = {
    infatuation: "Seuls les Pokémon peuvent être Amoureux.",
    burned: "Attaque −2 MdS.",
    frostbite: "Attaque Spéciale −2 MdS.",
    paralysis: "Vitesse et modes de déplacement divisés par 2.",
    poisoned: "A une **intensité**, qui commence à 2.",
    sleep: "A une **intensité**, qui commence à 5 : chaque niveau retire 10 au jet de statut."
};
const ON_RECALL = {
    cure: "purgé",
    resetIntensity: "l'intensité revient à sa valeur de départ",
    none: "reste"
};
const COAT_PERMANENT = {
    "fire-whirl": "les Capacités Feu qui touchent ses alliés à 4 m ou moins de lui sont lancées comme avec −2 MdS",
    "mud-throw": "les Capacités Électrik qui touchent ses alliés à 4 m ou moins de lui sont lancées comme avec −2 MdS",
    "powder-cloud": "a une intensité, qui commence à 1 : si le porteur utilise une Capacité Feu, la Nuée explose et il perd 4 Fragments de PV par niveau d'intensité",
    roots: "récupère 1 Fragment de PV au début de chaque tour ; ne peut pas être rappelé ou chassé de force ; perd toute immunité au type Sol",
    "aurora-veil": "pendant une Tempête de Neige, les dégâts subis baissent de son niveau",
    "mist-coat": "ses MdS sont purgées, et il n'en reçoit plus",
    "power-coat": "ses Capacités font un Coup Critique sur 80+ (ou +15 de taux de critique si elles en ont déjà un)",
    substitute: "un clone, avec ses propres PV, encaisse à sa place (sauf les Capacités Sonores et Sociales) ; le surplus est perdu quand il disparaît",
    "aqua-ring": "récupère 1 Fragment de PV au début de chaque tour"
};
const COAT_BONUS = {
    "fire-whirl": "effet doublé ce tour",
    "mud-throw": "effet doublé ce tour",
    roots: "1 Fragment de PV de plus",
    "aqua-ring": "1 Fragment de PV de plus",
    "aurora-veil": "agit même sans Tempête de Neige, jusqu'à son prochain tour",
    "mist-coat": "+10 aux jets de ses Actions de Réaction et de Protection, jusqu'à son prochain tour",
    "power-coat": "+10 de taux de critique",
    "powder-cloud": "l'intensité baisse de 1",
    substitute: "le clone récupère 1 Fragment de PV du porteur"
};

const RANKS = ["Pathetic", "Untrained", "Novice", "Adept", "Expert", "Master"];

const TABLES = {
    /** Ranks: what is rolled. */
    "rangs-de-competence": () => table(
        ["Rang", "Nom", "Jet", "Minimum", "Moyenne", "Maximum"],
        RANKS.map((rank, i) => {
            const n = i + 1;
            const flat = n * SKILL_RANK_BONUS;
            return [n, fr[`Skill${rank}`], `${n}d${SKILL_DIE_SIZE}+${flat}`, n + flat, number(n * (SKILL_DIE_SIZE + 1) / 2 + flat), n * SKILL_DIE_SIZE + flat];
        })
    ),

    /** The chances to reach a DD, by rank. */
    "chances-de-reussite": () => {
        const dcs = [25, 40, 50, 60, 75, 90, 100, 125, 150];
        return table(
            ["Rang", ...dcs.map((dc) => `DD ${dc}`)],
            RANKS.map((rank, i) => [`${i + 1} ${fr[`Skill${rank}`]}`, ...dcs.map((dc) => percent(skillChance(i + 1, dc)))])
        );
    },
    "chances-deux-jets": () => {
        const dcs = [25, 40, 50, 60, 75, 90, 100, 125, 150];
        return table(
            ["Rang", ...dcs.map((dc) => `DD ${dc}`)],
            RANKS.map((rank, i) => [`${i + 1} ${fr[`Skill${rank}`]}`, ...dcs.map((dc) => percent(skillChance(i + 1, dc, 2)))])
        );
    },

    /** The Origins: money, Trait, starting items. */
    "origines": () => table(
        ["Origine", "Argent", "Trait d'Origine", "Choix"],
        getOrigins().map((origin) => [
            `**${origin.name}**`, `${number(origin.money)} ₽`, origin.trait?.name ?? "—",
            origin.trait?.choices?.length ? `${origin.trait.picks > 1 ? `${origin.trait.minPicks === origin.trait.picks ? "" : "jusqu'à "}${origin.trait.picks} parmi : ` : ""}${origin.trait.choices.join(", ")}` : "—"
        ])
    ),
    "origines-objets": () => getOrigins().map((origin) => `- **${origin.name}** : ${origin.items.map((item) => item.label.trim()).join(" ; ")}.`).join("\n"),

    /** The Trainer's levels (character/document.js: 1 Trait a level, 3 Atouts then 1 every 2 levels, level + 9 points). */
    "niveaux-de-dresseur": () => table(
        ["Niveau", "Traits", "Atouts", "Points de statistiques", "PV (avec 10 en PV)", "STAB"],
        [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50].map((level) => [
            level, level, 3 + Math.floor(level / 2), level + 9, 10 + 2 * level + 3 * 10, stabValue(level)
        ])
    ),

    /** The experience at which each level is reached (pokemon/level.js). */
    "experience": () => {
        const cells = Array.from({ length: 100 }, (_, i) => i + 1).map((level) => [level, levelProgression[level]]);
        const columns = 5, size = 20;
        return table(
            Array.from({ length: columns }, () => ["Niveau", "XP"]).flat(),
            Array.from({ length: size }, (_, r) => Array.from({ length: columns }, (_, c) => cells[c * size + r]).flatMap(([level, exp]) => [`**${level}**`, number(exp)]))
        );
    },

    "natures": () => {
        const label = (name) => E.Natures[name] ?? name;
        const rows = Object.entries(natureData).map(([name, [up, down]]) => up === down
            ? [label(name), "—", "—", "—", "—", 1]
            : [label(name), `+ ${STATS[up]}`, `− ${STATS[down]}`, FLAVOURS[FLAVOUR_BY_STAT[up]] ?? "aucun", FLAVOURS[FLAVOUR_BY_STAT[down]] ?? "aucun", 0]);
        rows.sort((a, b) => a[5] - b[5] || a[0].localeCompare(b[0], "fr"));
        return table(["Nature", "Augmente", "Baisse", "Goût préféré", "Goût détesté"], rows.map((r) => r.slice(0, 5)));
    },

    "bases-de-degats": () => table(
        ["BDD", "Dés", "Moyenne", "Coup Critique", "Moyenne critique"],
        Array.from({ length: 28 }, (_, i) => i + 1).map((db) => {
            const base = dice(dbData[db]);
            const crit = { count: base.count * 2, faces: base.faces, flat: base.flat * 2 };
            return [db, dbData[db], number(average(base)), `${crit.count}d${crit.faces}+${crit.flat}`, number(average(crit))];
        })
    ),

    "des-de-mds": () => table(
        ["Niveau de celui qui porte la MdS", "Dé par MdS", "Moyenne", "À 6 MdS"],
        MDS_DIE_BY_LEVEL.map(({ maxLevel, die }, i) => {
            const from = i ? MDS_DIE_BY_LEVEL[i - 1].maxLevel + 1 : 1;
            return [`${from} à ${maxLevel}`, `1d${die}`, number((die + 1) / 2), `6d${die}`];
        })
    ),

    "types-offensif": () => table(
        ["Capacité de type", "Super efficace (×2) contre", "Peu efficace (×0,5) contre", "Sans effet sur"],
        TYPES.map((type) => {
            const against = (value) => TYPES.filter((target) => typeEffectiveness[target].effectiveness[type] === value);
            return [`**${typeName(type)}**`, list(against(2)), list(against(0.5)), list(against(0))];
        })
    ),
    "types-defensif": () => table(
        ["Pokémon de type", "Faible à (×2)", "Résiste à (×0,5)", "Immunisé à"],
        TYPES.map((type) => {
            const from = (value) => TYPES.filter((source) => typeEffectiveness[type].effectiveness[source] === value);
            return [`**${typeName(type)}**`, list(from(2)), list(from(0.5)), list(from(0))];
        })
    ),

    /** Each status: what it does, its immune types, what its roll gives, what a recall does. */
    "statuts": () => Object.values(STATUS_DEFINITIONS)
        .sort((a, b) => E.Status.Label[a.slug].localeCompare(E.Status.Label[b.slug], "fr"))
        .map((definition) => {
            const { slug } = definition;
            const immune = definition.typeImmunities.map(typeName);
            const facts = [
                STATUS_PERMANENT[slug],
                immune.length ? `Types immunisés : ${immune.join(", ")}.` : "",
                `Rappelé un tour dans sa Ball : ${ON_RECALL[definition.onRecall]}.`
            ].filter(Boolean).join(" ");
            const rows = definition.bands.map((band) => [
                bandRange(band.tiers),
                band.key === "cured" ? "**Guéri.**" : `${E.Status.Effect[slug][band.key]}${slug === "poisoned" && band.key === "fades" ? " À 0, la cible est guérie." : ""}`
            ]);
            return `### ${E.Status.Label[slug]}\n\n${facts}\n\n${table(["Jet de statut", "Effet"], rows)}`;
        }).join("\n\n"),

    "manteaux": () => table(
        ["Manteau", "Effet pour le porteur", "Sur 126 ou plus au jet de statut"],
        Object.keys(COAT_DEFINITIONS)
            .sort((a, b) => E.Status.Label[a].localeCompare(E.Status.Label[b], "fr"))
            .map((slug) => [`**${E.Status.Label[slug]}**`, COAT_PERMANENT[slug], COAT_BONUS[slug]])
    ),

    /** The shapes and the keywords, from the help the sheets show on a move's tags. */
    "portees": () => table(
        ["Portée", "Ce qu'elle touche"],
        ["melee", "range", "self", "burst", "blast", "close-blast", "cone", "line", "wide-line", "all-adjacent-foes", "field"].map((key) => {
            const sized = ["range", "burst", "blast", "close-blast", "cone", "line", "wide-line"].includes(key);
            return [`**${E.MoveTags.Range[key]}${sized ? " N" : ""}**`, E.TagHelp.Range[key].replaceAll("{n}", "N").replace(/^Explosion en cercle (.*) collée/, "Cercle $1 collé").replace(/^Explosion en cercle/, "Cercle")];
        })
    ),
    "mots-cles": () => {
        const skipped = ["free-action", "full-action", "movement-action", "trainer-or-pokemon-action", "self", "special", "playtest", "moderate", "powerful", "all-adjacent-foes"];
        return table(
            ["Mot-clé", "Effet"],
            Object.entries(E.MoveTags.Keyword)
                .filter(([key]) => !skipped.includes(key) && E.TagHelp.Keyword[key])
                .map(([key, label]) => [`**${label}**`, E.TagHelp.Keyword[key].replace("{n} des dégâts", "une part des dégâts").replace("ce round, ou le suivant", "cette manche, ou le suivant").replace("ce round", "cette manche").replace("La capacité", "La Capacité")])
                .sort((a, b) => a[0].localeCompare(b[0], "fr"))
        );
    },

    "pieges": () => {
        const notes = {
            immobilized: "-25 aux jets de précision et de compétence",
            secretion: "+2 tours à chaque nouvelle Sécrétion subie",
            "time-howl": "ses PV et ses autres statuts sont figés ; en fin de tour, la cible revient où elle était au début de ce tour",
            block: "garde son Action de Mouvement",
            "spirit-lock": "ne peut pas s'éloigner du lanceur, mais peut tourner autour de lui"
        };
        return table(
            ["Piège", "Durée", "PV perdus au début du tour", "Particularité"],
            Object.values(TRAP_DEFINITIONS)
                .map(({ slug, trap }) => [
                    E.Status.Label[slug],
                    trap.rounds === null ? "la scène" : `${trap.rounds} tour${trap.rounds > 1 ? "s" : ""}`,
                    trap.damage ? `${trap.damage} Fragment${trap.damage > 1 ? "s" : ""}` : "—",
                    notes[slug] ?? "—"
                ])
                .sort((a, b) => a[0].localeCompare(b[0], "fr"))
        );
    },

    "dangers": () => table(
        ["Danger", "Se déclenche", "Couches", "Effet"],
        Object.entries(HAZARD_DEFINITIONS).map(([slug, d]) => {
            const effects = [];
            if (d.stageDeltas) effects.push(...Object.entries(d.stageDeltas).map(([stat, n]) => `${signed(n)} MdS de ${{ spd: "Vitesse" }[stat] ?? stat}`));
            if (d.hpDamageFractionPerStack) effects.push(`${d.hpDamageFractionPerStack} Fragment de PV par couche`);
            if (d.hpDamageFraction) effects.push(`${d.hpDamageFraction} Fragments de PV`);
            if (d.damageFormula) effects.push(`${d.damageFormula.replaceAll(" ", "")} dégâts`);
            if (d.poisonIntensityPerStack) effects.push(`Empoisonnement, intensité +${d.poisonIntensityPerStack} par couche`);
            if (d.selfDestructs) effects.push("puis le Danger disparaît");
            return [`**${E.Environment.Hazard[slug]}**`, d.triggerRadius ? `à ${d.triggerRadius} m ou moins` : "sur sa case", d.maxStacks, effects.join(" ; ")];
        })
    ),

    "murs": () => table(
        ["Mur", "Durée", "Pour les alliés derrière le Mur"],
        Object.entries(WALL_DEFINITIONS).map(([slug, d]) => [
            `**${E.Environment.Wall[slug]}**`, `${d.duration} tours (${d.extendedDuration} si prolongé)`,
            E.Setup.Wall.Notes[slug].replace(/ Ignoré par les coups critiques\./, "").replace(/ À appliquer à la main\./, "").replace("MdS contre les capacités", "MdS contre les Capacités").replace(/^Les capacités/, "Les Capacités").replace("les talents", "les Talents").replaceAll("le mur", "le Mur")
        ])
    ),

    "capture-pv": () => table(
        ["PV de la cible", "Difficulté"],
        [["1 PV", 1, 1], ["moins de 25 %", 10, 10], ["25 % à moins de 50 %", 30, 30], ["50 % à 75 %", 60, 60], ["plus de 75 %", 90, 90]]
            .map(([label, value, share]) => [label, signed(captureHpDifficulty(value, share)).replace(/^0$/, "0")])
    ),

    "terrains": () => table(
        ["Terrain", ...PATHS.map((p) => E.Travel.Path[p]), "DD de Navigation", "DD de Forage"],
        TERRAINS.map((t) => [E.Travel.Terrain[t.id], ...PATHS.map((p) => `×${t.speed[p]}`), t.navigationDC, t.forageDC])
    ),
    "conditions-de-voyage": () => table(
        ["Condition", "Vitesse"],
        CONDITIONS.filter((c) => c.id !== "none").map((c) => [E.Travel.Condition[c.id], `×${c.speed}`])
    ),
    "modes-de-voyage": () => table(
        ["Mode", "Vitesse", "Effets"],
        TRAVEL_PACES.map((p) => [`**${E.Travel.Pace[p.id].Name}**`, `${p.kmPerHour} km/h`, E.Travel.Pace[p.id].Effect])
    ),

    "puissance": () => {
        // aptitudes.js reads Foundry when called: only its table is read, from the source.
        const source = readFileSync(new URL("../../src/module/actor/aptitudes.js", import.meta.url), "utf8");
        const kg = JSON.parse(/POWER_KG = Object\.freeze\((\[[^\]]*\])\)/.exec(source)[1]);
        const half = Math.ceil(kg.length / 3);
        return table(
            Array.from({ length: 3 }, () => ["Puissance", "Charge"]).flat(),
            Array.from({ length: half }, (_, r) => [0, 1, 2].flatMap((c) => {
                const i = c * half + r;
                return kg[i] === undefined ? ["", ""] : [`**${i + 1}**`, `${number(kg[i])} kg`];
            }))
        );
    },
    "intelligence": () => table(
        ["Rang", "Niveau", "Ce que ça veut dire"],
        Array.from({ length: 10 }, (_, i) => i + 1).map((rank) => {
            const { Name, Text } = E.Aptitudes.Table.intelligence[rank];
            return [rank, Name, Text];
        })
    ),
    "poids": () => table(["Classe de poids", "Poids réel"], [1, 2, 3, 4, 5, 6].map((n) => [n, E.Aptitudes.Table.weight[n]])),

    /* -------------------------------------------- */
    /*  Worked examples                             */
    /* -------------------------------------------- */

    /** One attack from the roll to the HP, with the dice written down: everything else is computed. */
    "exemple-degats": () => {
        const level = 25, attack = 42, defense = 30, db = 8;
        const base = dice(dbData[db]);
        const rolled = 11, stageRolled = 7;
        const jet = rolled + base.flat;
        const power = computePower({ jet, level, attackStat: attack, moderate: true, offensiveStageDice: stageRolled, sameType: true });
        const guard = defenseTerm(defense);
        const dealt = applyDamageFormula({ power: power.total, defense: guard, typeMultiplier: 2, minimum: 1 });
        const full = computePower({ jet, level, attackStat: attack, moderate: false, offensiveStageDice: stageRolled, sameType: true });
        const dealtFull = applyDamageFormula({ power: full.total, defense: guard, typeMultiplier: 2, minimum: 1 });
        return [
            `Un Reptincel de niveau ${level} (Attaque Spéciale ${attack}, +2 MdS) touche un Herbizarre (Défense Spéciale ${defense}) avec une Capacité Feu Spéciale, Modérée, de Base de Dégâts ${db} (${dbData[db]}).`,
            "",
            "| Étape | Calcul | Total |",
            "| --- | --- | --- |",
            `| Dés de la Base de Dégâts | ${dbData[db]}, les dés font ${rolled} | ${jet} |`,
            `| STAB (il est de type Feu) | 5 + ${level} ÷ 5 | +${power.breakdown.stab} |`,
            `| Attaque Spéciale, Modérée | Fragment de ${attack} : ${attack} ÷ ${FRAGMENT_DIVISOR}, arrondi au supérieur | +${power.breakdown.attack} |`,
            `| +2 MdS, au niveau ${level} | 2d${mdsDieSize(level)}, les dés font ${stageRolled} | +${stageRolled} |`,
            `| **Puissance** | | **${power.total}** |`,
            `| Défense Spéciale de la cible | Fragment de ${defense} | −${guard} |`,
            `| Super efficace contre Plante | ${dealt.breakdown.afterDefense} × 2 | **${dealt.total} dégâts** |`,
            "",
            `Avec une Capacité *Puissante*, l'Attaque Spéciale compterait en entier : ${attackTerm(attack, false)} au lieu de ${power.breakdown.attack}, soit une Puissance de ${full.total} et ${dealtFull.total} dégâts.`
        ].join("\n");
    },

    "exemple-capture": () => {
        const level = 25, trainer = 12;
        const hp = captureHpDifficulty(40, 60);
        const dc = CAPTURE_BASE_DC + 2 * level + hp - 5 - 8;
        const chances = (ball) => {
            const need = Math.max(1, dc - trainer - ball);
            return [need, 101 - Math.min(need, CAPTURE_NATURAL)];
        };
        const [basic, basicOdds] = chances(-15);
        const [hyper, hyperOdds] = chances(15);
        return `Un Roucoups de niveau ${level}, à 60 % de ses PV, Confus, qui peut encore évoluer une fois : ${CAPTURE_BASE_DC} + ${2 * level} (niveau) + ${hp} (PV) − 5 (évolution) − 8 (statut) = **difficulté ${dc}**. Un Dresseur de niveau ${trainer} jette 1d100 + ${trainer} − 15 avec une Basic Ball : il lui faut ${basic} ou plus sur le dé, soit ${basicOdds} % de chances. Avec une Hyper Ball (+15), il lui faut ${hyper} : ${hyperOdds} %.`;
    }
};

/** @returns {string} the Markdown of a generated block */
function render(name) {
    if (!Object.hasOwn(TABLES, name)) throw new Error(`Bloc généré inconnu : ${name}`);
    return TABLES[name]();
}

export { TABLES, render, skillChance };
