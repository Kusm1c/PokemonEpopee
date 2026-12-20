/**
 * Build the `pe-recherche` lot: what The World of Pokémon says of each species, its snippet
 * and its GM behaviour, in French and in English, as compare-and-set patches for the species
 * compendium.
 *
 *   node scripts/twop/build-species-lot.mjs --twop packs/_source/twop/twop.json \
 *        --species packs/_source/species --moves packs/_source/moves \
 *        [--twop-fr packs/_source/twop/twop-fr.json] [--dex-i18n packs/_source/twop/species-dex-i18n.json] \
 *        [--names scripts/i18n/names.json] [--authored scripts/twop/authored] [--out packs/_import/pe-recherche]
 *
 * --species / --moves: a folder extracted with `pack.ps1 extract` (one JSON per document) or
 * a JSON array. --twop: the output of crawl-twop.mjs. --twop-fr: the same texts in French
 * (machine translation, see scripts/i18n/README.md). --dex-i18n: the other descriptions in
 * both languages. --names: names of species and moves in both languages (move links, rule).
 * --authored: texts written for Pokémon Épopée (Teleta species, legendaries).
 *
 * Per species, the patch sets (see the lot's README for the rules):
 *   system.dexentry            the site's overview for an exact match, else the current
 *                              text; either way cut into paragraphs of 350 characters at most
 *   system.research            notes, diet, care, caution, behaviour scores, scientific name…
 *   system.snippet             250 characters at most, in French
 *   system.gameplay            GM behaviour (HTML, French) and the move a wild one always knows
 *   flags.pe.i18n.<fr|en>.system  the texts above in each language (shown by content-i18n.js)
 *   flags.pe.i18nMachine.texts    which of them are machine translations, to review
 *
 * dexentry is only changed if it still holds what this run read (`expect`); the new fields
 * only if they are still absent (`expect: null`). An edit made in Foundry meanwhile is
 * reported as a conflict and kept.
 */
import fs from "node:fs";
import path from "node:path";
import { paragraphs, cleanText, longestParagraph, PARAGRAPH_MAX, SNIPPET_MAX } from "./text.mjs";

/* ------------------------------------------------------------------ inputs */

function args(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i++) {
        if (argv[i].startsWith("--")) out[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    }
    return out;
}

function loadDocs(location) {
    if (!location || !fs.existsSync(location)) throw new Error(`introuvable : ${location}`);
    if (fs.statSync(location).isDirectory()) {
        const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
            const full = path.join(dir, e.name);
            return e.isDirectory() ? walk(full) : e.name.endsWith(".json") ? [full] : [];
        });
        return walk(location).flatMap((file) => {
            const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
            return Array.isArray(parsed) ? parsed : [parsed];
        });
    }
    const parsed = JSON.parse(fs.readFileSync(location, "utf8"));
    return Array.isArray(parsed) ? parsed : parsed.entries ?? [parsed];
}

/* ------------------------------------------------------------------ vocabulary */

const TYPE_FR = {
    Normal: "Normal", Fighting: "Combat", Flying: "Vol", Poison: "Poison", Ground: "Sol", Rock: "Roche",
    Bug: "Insecte", Ghost: "Spectre", Steel: "Acier", Fire: "Feu", Water: "Eau", Grass: "Plante",
    Electric: "Électrik", Psychic: "Psy", Ice: "Glace", Dragon: "Dragon", Dark: "Ténèbres", Fairy: "Fée",
    Nuclear: "Nucléaire", Shadow: "Obscur", Untyped: "Sans type"
};

/** Attacking type -> types it hits super effectively (main series chart). */
const SUPER_EFFECTIVE = {
    Fire: ["Grass", "Ice", "Bug", "Steel"], Water: ["Fire", "Ground", "Rock"], Electric: ["Water", "Flying"],
    Grass: ["Water", "Ground", "Rock"], Ice: ["Grass", "Ground", "Flying", "Dragon"],
    Fighting: ["Normal", "Ice", "Rock", "Dark", "Steel"], Poison: ["Grass", "Fairy"],
    Ground: ["Fire", "Electric", "Poison", "Rock", "Steel"], Flying: ["Grass", "Fighting", "Bug"],
    Psychic: ["Fighting", "Poison"], Bug: ["Grass", "Psychic", "Dark"], Rock: ["Fire", "Ice", "Flying", "Bug"],
    Ghost: ["Psychic", "Ghost"], Dragon: ["Dragon"], Dark: ["Psychic", "Ghost"], Steel: ["Ice", "Rock", "Fairy"],
    Fairy: ["Fighting", "Dragon", "Dark"]
};

const HABITAT_FR = {
    forest: "forêts", forrest: "forêts", "temperate-forest": "forêts tempérées", grassland: "prairies", grasslands: "prairies",
    grasland: "prairies", field: "champs", plains: "plaines", mountain: "montagnes", mountains: "montagnes",
    cave: "grottes", caves: "grottes", underground: "souterrains", urban: "villes", industrial: "zones industrielles",
    rainforest: "jungles", ocean: "océans", oceans: "océans", beach: "plages", desert: "déserts", badland: "terres arides",
    freshwater: "eaux douces", fresh: "eaux douces", river: "rivières", tundra: "toundras", taiga: "taïgas",
    arctic: "régions arctiques", marsh: "marais", "marsh,": "marais", wetland: "marais", wetlands: "marais",
    ruins: "ruines", sky: "cieux", volcanos: "volcans", polluted: "zones polluées", space: "l'espace",
    "ultra space": "l'Ultra-Espace", "non-space": "les failles", any: "partout"
};

const DIET_FR = {
    herbivore: "herbivore", omnivore: "omnivore", omnivores: "omnivore", carnivore: "carnivore",
    phototroph: "phototrophe", terravore: "terravore (minéraux)", ergovore: "ergovore (énergie)",
    illumivore: "illumivore (lumière)", radiovore: "radiovore (radiations)", auravore: "auravore (aura)",
    "filter feeder": "filtreur", filter: "filtreur", detritivore: "détritivore"
};
const NO_FOOD = ["nullivore", "nulivore"];

/** The nine categories of the site (sign of temperament, sign of disposition). */
const CATEGORY_FR = {
    gentle: { label: "Doux", snippet: "Doux et craintif, amical envers les humains", field: "Tu approches les humains calmes, mais tu détales au moindre geste brusque." },
    wary: { label: "Méfiant", snippet: "Timide, réagit au moindre imprévu", field: "Tu te tiens à l'écart des humains et tu décampes au premier bruit inattendu." },
    distrustful: { label: "Farouche", snippet: "Farouche, fuit la présence humaine", field: "Tu évites les humains : tu te caches ou t'éloignes bien avant d'être vu, ce qui te rend difficile à capturer." },
    amicable: { label: "Sociable", snippet: "Placide et habitué aux humains", field: "Habitué aux humains, tu les laisses approcher sans les rechercher." },
    aloof: { label: "Indifférent", snippet: "Placide, indifférent aux humains", field: "Tu ignores les voyageurs tant qu'on ne te dérange pas directement." },
    watchful: { label: "Vigilant", snippet: "Vigilant, n'aime pas les intrus", field: "Tu surveilles les intrus de loin, prêt à fuir ou à attaquer au moindre faux pas." },
    friendly: { label: "Amical", snippet: "Hardi et amical envers les humains", field: "Tu viens volontiers vers les humains et tu peux même aider un voyageur en difficulté." },
    curious: { label: "Curieux", snippet: "Hardi et curieux des voyageurs", field: "Tu t'approches des voyageurs pour les examiner : ils ne te font pas peur." },
    territorial: { label: "Territorial", snippet: "Hardi et territorial, agressif envers les intrus", field: "Tu chasses les intrus de ton territoire, souvent sans la moindre provocation." }
};

const RESPONSE_FR = {
    "-2": { snippet: "fuit toujours le danger", gm: "Fuis dès que tu es touché ou qu'un allié tombe." },
    "-1": { snippet: "fuit plutôt le danger", gm: "Sous la moitié de tes PV, romps le combat dès qu'une issue est libre." },
    "0": { snippet: "fuit ou combat selon la situation", gm: "Sous la moitié de tes PV, fuis si une issue est libre ; sinon, combats." },
    "1": { snippet: "combat plutôt qu'il ne fuit", gm: "Combats jusqu'au quart de tes PV, puis tente de fuir." },
    "2": { snippet: "combat presque toujours", gm: "Combats jusqu'au K.O. : tu ne recules que s'il n'y a plus rien à défendre." }
};

const STATUS = [
    ["sleep", /endor|sommeil|asleep|\bsleep/i, "endormie"],
    ["poison", /empoisonn|poisons? (?:the|all)|is poisoned|badly poison/i, "empoisonnée"],
    ["paralysis", /paralys/i, "paralysée"],
    ["burn", /brûl|\bburns?\b/i, "brûlée"],
    ["freeze", /\bgel(?:é|e)|freez|frozen/i, "gelée"],
    ["confusion", /confus/i, "confuse"]
];

const STAT_FR = { hp: "PV", atk: "Attaque", def: "Défense", spatk: "Attaque Spéciale", spdef: "Défense Spéciale", spd: "Vitesse" };

/* ------------------------------------------------------------------ moves */

function moveInfo(doc, names) {
    const s = doc.system ?? {};
    const localized = names?.moves?.[doc._id];
    const effect = cleanText(s.effect ?? "");
    const db = Number.parseInt(s.damageBase, 10);
    const category = s.category ?? "Status";
    const statuses = STATUS.filter(([, re]) => re.test(effect)).map(([key]) => key);
    const self = /\b(?:lanceur|utilisateur|user|the user's|l'utilisateur)\b/i.test(effect);
    const onSelf = /^(?:self|soi)/i.test(String(s.range ?? "").trim());
    const raises = /augmente|raise|gagne \+|\+\d+\s*(?:MdS|CS|Combat Stage)/i.test(effect);
    // Not a way to weaken a foe: Rest puts the user to sleep, Dream Eater needs a sleeper,
    // Sheer Cold knocks out outright.
    const notDisabling = onSelf || /can only target|ne peut cibler que|only (?:hit|affect)s?|faint|K\.O\.|\bKO\b|One[- ]Hit|évanou/i.test(effect);
    return {
        id: doc._id,
        uuid: `Compendium.pe.moves.Item.${doc._id}`,
        name: doc.name,
        names: { fr: localized?.fr || doc.name, en: localized?.en || doc.name },
        slug: s.slug || sluggify(doc.name ?? ""),
        type: s.type ?? "Normal",
        category,
        db: Number.isFinite(db) ? db : 0,
        frequency: String(s.frequency ?? ""),
        statuses,
        damaging: category !== "Status" && Number.isFinite(db) && db > 0,
        setup: category === "Status" && raises && (self || onSelf || !/cible|target/i.test(effect)),
        heal: category === "Status" && /récupère|regagne|regain|soigne|heals?\b|restaure|restore/i.test(effect),
        disabler: category === "Status" && statuses.length > 0 && !notDisabling
    };
}

/** Same algorithm as src/util/misc.js `sluggify` (accents kept). */
function sluggify(text) {
    return String(text)
        .replace(/(\p{Lowercase_Letter})(\p{Uppercase_Letter}(?=[\p{Alphabetic}\p{Mark}\p{Decimal_Number}]))/gu, "$1-$2")
        .toLowerCase()
        .replace(/['’]/g, "")
        .replace(/[^\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Join_Control}]/gu, " ")
        .trim()
        .replace(/[-\s]+/g, "-");
}

/** The move's English name as the site writes it, from its slug ("razor-leaf" -> "Razor Leaf"). */
function englishName(move) {
    const fromSlug = move.slug.split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
    return [...new Set([fromSlug, move.name].filter((n) => /^[A-Za-z' -]+$/.test(n)))];
}

/** Moves the site names in its texts. A one-word name counts only mid-sentence ("Rest" vs "they rest"). */
function mentionedMoves(moves, texts) {
    const text = texts.filter(Boolean).join(" \n ");
    const found = new Map();
    for (const move of moves) {
        for (const name of englishName(move)) {
            const words = name.split(" ");
            const re = new RegExp(`(^|[^A-Za-z])${words.map((w) => w.replace(/[.*+?^${}()|[\]\\']/g, "\\$&")).join("[ -]?")}(?![A-Za-z])`, "g");
            for (const m of text.matchAll(re)) {
                const before = text.slice(0, m.index + m[1].length).trimEnd();
                if (words.length === 1 && (!before || /[.!?:]$/.test(before))) continue;
                found.set(move.id, Math.min(found.get(move.id) ?? Infinity, m.index));
            }
        }
    }
    return found;
}

/* ------------------------------------------------------------------ matching */

const FORM_KEYS = ["alolan", "galarian", "hisuian", "paldean"];
const OFFICIAL_MAX = 1025;

/** {entry, exact, behaviourOnly} for a species, or null. */
function matchTwop(species, byKey, byName) {
    const { number, form } = species.system;
    const name = species.name ?? "";
    if (number >= 1 && number <= OFFICIAL_MAX) {
        if (/^(Méga|Mega|Primo|Primal)[- ]/i.test(name)) {
            const suffix = /\bX$/.test(name) ? "x" : /\bY$/.test(name) ? "y" : /\bZ$/.test(name) ? "z" : "";
            const entry = byKey.get(`mega-${number}${suffix}`) ?? byKey.get(`mega-${number}`);
            if (entry) return { entry, exact: true };
            return byKey.has(`national-${number}`) ? { entry: byKey.get(`national-${number}`), exact: false } : null;
        }
        if (FORM_KEYS.includes(form)) {
            const entry = byKey.get(`${form}-${number}`);
            if (entry) return { entry, exact: true };
            return byKey.has(`national-${number}`) ? { entry: byKey.get(`national-${number}`), exact: false } : null;
        }
        const entry = byKey.get(`national-${number}`);
        if (!entry) return null;
        // A form of its own ("Lougaroc (Forme Nocturne)", "Motisma (Lavage)") keeps its text.
        const plain = !form && !/[()]/.test(name);
        return { entry, exact: plain };
    }
    // Delta species (Insurgence): same creature, other type. Behaviour only.
    const delta = /^Delta\s+(.+)$/i.exec(name);
    if (delta) {
        const entry = byName.get(delta[1].trim().toLowerCase());
        if (entry) return { entry, exact: false, behaviourOnly: true };
    }
    return null;
}

/* ------------------------------------------------------------------ English vocabulary */

const HABITAT_EN = {
    forest: "forests", forrest: "forests", "temperate-forest": "temperate forests", grassland: "grasslands", grasslands: "grasslands",
    grasland: "grasslands", field: "fields", plains: "plains", mountain: "mountains", mountains: "mountains",
    cave: "caves", caves: "caves", underground: "underground places", urban: "cities", industrial: "industrial areas",
    rainforest: "jungles", ocean: "oceans", oceans: "oceans", beach: "beaches", desert: "deserts", badland: "badlands",
    freshwater: "fresh waters", fresh: "fresh waters", river: "rivers", tundra: "tundras", taiga: "taigas",
    arctic: "arctic regions", marsh: "marshes", "marsh,": "marshes", wetland: "wetlands", wetlands: "wetlands",
    ruins: "ruins", sky: "skies", volcanos: "volcanoes", polluted: "polluted areas", space: "space",
    "ultra space": "Ultra Space", "non-space": "rifts", any: "everywhere"
};

const DIET_EN = {
    herbivore: "herbivore", omnivore: "omnivore", omnivores: "omnivore", carnivore: "carnivore",
    phototroph: "phototroph", terravore: "terravore (minerals)", ergovore: "ergovore (energy)",
    illumivore: "illumivore (light)", radiovore: "radiovore (radiation)", auravore: "auravore (aura)",
    "filter feeder": "filter feeder", filter: "filter feeder", detritivore: "detritivore"
};

const CATEGORY_EN = {
    gentle: { label: "Gentle", snippet: "Gentle and timid, friendly towards humans", field: "You approach calm humans, but bolt at the slightest sudden move." },
    wary: { label: "Wary", snippet: "Shy, reacts to the slightest surprise", field: "You keep away from humans and run off at the first unexpected noise." },
    distrustful: { label: "Distrustful", snippet: "Distrustful, avoids humans", field: "You avoid humans: you hide or slip away long before being seen, which makes you hard to catch." },
    amicable: { label: "Amicable", snippet: "Placid and used to humans", field: "Used to humans, you let them come close without seeking them out." },
    aloof: { label: "Aloof", snippet: "Placid, indifferent to humans", field: "You ignore travellers as long as nobody bothers you directly." },
    watchful: { label: "Watchful", snippet: "Watchful, dislikes intruders", field: "You watch intruders from afar, ready to flee or attack at the first misstep." },
    friendly: { label: "Friendly", snippet: "Bold and friendly towards humans", field: "You happily come up to humans and may even help a traveller in trouble." },
    curious: { label: "Curious", snippet: "Bold and curious about travellers", field: "You come up to travellers to look them over: they do not scare you." },
    territorial: { label: "Territorial", snippet: "Bold and territorial, aggressive towards intruders", field: "You drive intruders out of your territory, often without the slightest provocation." }
};

const RESPONSE_EN = {
    "-2": { snippet: "always flees danger", gm: "Flee as soon as you are hit or an ally falls." },
    "-1": { snippet: "tends to flee danger", gm: "Below half your HP, break off as soon as a way out is clear." },
    "0": { snippet: "flees or fights depending on the situation", gm: "Below half your HP, flee if a way out is clear; otherwise, fight." },
    "1": { snippet: "would rather fight than flee", gm: "Fight down to a quarter of your HP, then try to flee." },
    "2": { snippet: "almost always fights", gm: "Fight until knocked out: you only back down if there is nothing left to defend." }
};

const STATUS_WORD = {
    fr: { sleep: "endormie", poison: "empoisonnée", paralysis: "paralysée", burn: "brûlée", freeze: "gelée", confusion: "confuse" },
    en: { sleep: "asleep", poison: "poisoned", paralysis: "paralysed", burn: "burned", freeze: "frozen", confusion: "confused" }
};

/** Everything that differs between the French and the English texts. */
const VOCAB = {
    fr: {
        type: (t) => TYPE_FR[t] ?? t, habitat: HABITAT_FR, diet: DIET_FR, category: CATEGORY_FR, response: RESPONSE_FR,
        and: "et", or: "ou", untyped: "Sans type", noFood: "Ne se nourrit pas.",
        typesOf: (types, habitats) => `${types}${habitats ? ` des ${habitats}` : ""}.`,
        signature: (name) => `Signature : ${name}.`,
        size: (h, w) => `${decimal(h)} m, ${decimal(w)} kg.`
    },
    en: {
        type: (t) => t, habitat: HABITAT_EN, diet: DIET_EN, category: CATEGORY_EN, response: RESPONSE_EN,
        and: "and", or: "or", untyped: "Untyped", noFood: "Does not feed.",
        typesOf: (types, habitats) => `${types}${habitats ? ` of ${habitats}` : ""}.`,
        signature: (name) => `Signature: ${name}.`,
        size: (h, w) => `${String(Math.round(h * 10) / 10)} m, ${String(Math.round(w * 10) / 10)} kg.`
    }
};

/* ------------------------------------------------------------------ snippet */

function list(items, last = "et") {
    if (items.length <= 1) return items.join("");
    return `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;
}

function habitatsIn(species, lang) {
    const table = VOCAB[lang].habitat;
    const out = [];
    for (const h of asList(species.system.habitats)) {
        const label = table[String(h).trim().toLowerCase()];
        if (label && !out.includes(label)) out.push(label);
    }
    return out.slice(0, 3);
}

function dietIn(species, lang) {
    const v = VOCAB[lang];
    const raw = asList(species.system.diet).map((d) => String(d).trim().toLowerCase());
    if (raw.some((d) => NO_FOOD.includes(d))) return v.noFood;
    const out = [...new Set(raw.map((d) => v.diet[d]).filter(Boolean))];
    return out.length ? `${out.join(", ").replace(/^./, (c) => c.toUpperCase())}.` : "";
}

/** A list field that some species store as a comma-separated string. */
const asList = (value) => (Array.isArray(value) ? value : String(value ?? "").split(",")).map((v) => String(v).trim()).filter(Boolean);

const decimal = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

function snippetFor(species, behavior, signature, lang) {
    const v = VOCAB[lang];
    const types = (species.system.types ?? []).filter((t) => t && t !== "Untyped").map(v.type);
    const habitats = habitatsIn(species, lang);
    const parts = [v.typesOf(types.join("/") || v.untyped, habitats.length ? list(habitats, v.and) : "")];
    if (behavior?.category && v.category[behavior.category]) {
        const response = v.response[String(behavior.response ?? 0)]?.snippet;
        parts.push(`${v.category[behavior.category].snippet}${response ? `${lang === "fr" ? " ; " : "; "}${response}` : ""}.`);
    }
    const diet = dietIn(species, lang);
    if (diet) parts.push(diet);
    if (signature) parts.push(v.signature(signature.names[lang]));
    const { height, weight } = species.system.size ?? {};
    if (height > 0 && weight > 0) parts.push(v.size(height, weight));

    let out = "";
    for (const part of parts) {
        const next = out ? `${out} ${part}` : part;
        if (next.length <= SNIPPET_MAX) out = next;
    }
    return out;
}

/* ------------------------------------------------------------------ GM behaviour */

function levelOf(entry) {
    return entry.level === "Evo" ? 0 : Number(entry.level) || 1;
}

function role(stats) {
    const { hp = 0, atk = 0, def = 0, spatk = 0, spdef = 0, spd = 0 } = stats ?? {};
    const physical = atk >= spatk + 2;
    const special = spatk >= atk + 2;
    const fast = spd >= Math.max(hp, atk, def, spatk, spdef) && spd >= 7;
    const slow = spd <= 3;
    const bulky = hp + def + spdef >= 1.25 * (atk + spatk + spd);
    const weak = Math.abs(def - spdef) >= 2 ? (def < spdef ? "def" : "spdef") : null;
    return { physical, special, fast, slow, bulky, weak };
}

/** Pick the move a wild one always knows: named by the site first, else its most telling one. */
function pickSignature(levelMoves, species, mentioned, usage) {
    const types = new Set(species.system.types ?? []);
    let best = null;
    for (const { move, level } of levelMoves) {
        let score = 0;
        if (mentioned.has(move.id)) score += 12 - Math.min(6, mentioned.get(move.id) / 300);
        if (move.damaging && types.has(move.type)) score += 6;
        else if (move.damaging) score += 1;
        if (move.disabler || move.setup) score += 2;
        score += Math.max(0, 5 - Math.log2((usage.get(move.id) ?? 1)));
        if (level <= 30) score += 2;
        if (level > 40) score -= 10;
        if (level === 1) score -= 3;
        if (move.category !== "Status" && move.db >= 6) score += 1;
        if (!best || score > best.score) best = { move, level, score };
    }
    return best;
}

/** The phrases of the GM text, in each language. `L` = a move link in that language. */
const GM = {
    fr: {
        target: {
            status: (words) => `Vise d'abord une créature déjà ${words}, car elle ne peut plus ni fuir ni riposter correctement.`,
            victims: (types, stab) => `Vise d'abord une créature de type ${types}, car tes attaques ${stab} la frappent fort.`,
            flee: "Vise d'abord la créature qui bloque ta fuite, car tu cherches une issue plus qu'une victoire.",
            revenge: "Vise d'abord la dernière créature à t'avoir frappé, car tu rends coup pour coup.",
            territorial: " Un intrus sur ton territoire passe avant tout le reste.",
            fast: " Les plus lents sont tes proies favorites."
        },
        attack: (strong, early) => early ? `${strong} (ou, à bas niveau, ${early})` : strong,
        fallback: (disablers, stab, hasTypes) => `À défaut de ces Capacités : ${disablers ? "ta Capacité de statut la plus récente, puis " : ""}ta meilleure attaque ${stab || "disponible"}${hasTypes ? ", sinon ta meilleure attaque" : ""}.`,
        instinct: {
            weaken: (open, attack) => `Ton instinct est d'affaiblir avant de frapper : ouvre avec ${open}, puis enchaîne ${attack ? `avec ${attack}` : "avec ta meilleure attaque"}.`,
            rush: (attack, setup) => `Ton instinct est de foncer au contact${attack ? ` : ${attack} dès le premier tour` : ""}${setup ? `, après ${setup} si l'adversaire te laisse le temps` : ""}.`,
            snipe: (attack, setup) => `Ton instinct est de garder tes distances et de pilonner${attack ? ` avec ${attack}` : ""}${setup ? `, après ${setup} si tu es à l'abri` : ""}.`,
            hitRun: (attack) => `Ton instinct est de frapper puis de filer${attack ? ` : ${attack}` : ""}, et de reprendre aussitôt tes distances.`,
            tank: (attack, heal) => `Ton instinct est d'encaisser et d'user l'adversaire${attack ? ` avec ${attack}` : ""}${heal ? `, en te soignant avec ${heal} sous la moitié de tes PV` : ""}.`,
            brute: (attack, setup) => `Ton instinct est de frapper fort et sans détour${attack ? ` avec ${attack}` : ""}${setup ? `, après ${setup} si la voie est libre` : ""}.`
        },
        weak: {
            def: "Ta Défense est ton point faible : évite de rester au contact d'un adversaire physique.",
            spdef: "Ta Défense Spéciale est ton point faible : un attaquant spécial te fait vite reculer.",
            slow: "Tu es lent : tu frappes rarement en premier, alors fais compter chaque coup."
        },
        label: { target: "Cible.", instinct: "Instinct.", without: "Sans ses Capacités.", retreat: "Repli.", field: "Hors combat.", rule: "Règle sauvage.", notes: "Notes du MJ." },
        when: (level, raw) => raw === "Evo" ? "dès son évolution" : level <= 1 ? "dès sa naissance" : `dès le niveau ${level}`,
        rule: (name, move, when) => `Un ${name} sauvage connaît forcément ${move} s'il peut l'apprendre (${when}), même au détriment d'une autre Capacité.`,
        estimated: "Comportement par défaut, faute de notes de recherche : à affiner par le MJ.",
        or: "ou", and: "et"
    },
    en: {
        target: {
            status: (words) => `First target a creature that is already ${words}, since it can no longer flee or strike back properly.`,
            victims: (types, stab) => `First target a ${types}-type creature, since your ${stab} attacks hit it hard.`,
            flee: "First target the creature blocking your escape, since you seek a way out more than a victory.",
            revenge: "First target the last creature that hit you, since you return blow for blow.",
            territorial: " An intruder in your territory comes before everything else.",
            fast: " The slowest are your favourite prey."
        },
        attack: (strong, early) => early ? `${strong} (or, at low level, ${early})` : strong,
        fallback: (disablers, stab, hasTypes) => `Without these Moves: ${disablers ? "your most recent status Move, then " : ""}your best ${stab ? `${stab} attack` : "available attack"}${hasTypes ? ", otherwise your best attack" : ""}.`,
        instinct: {
            weaken: (open, attack) => `Your instinct is to weaken before striking: open with ${open}, then follow up ${attack ? `with ${attack}` : "with your best attack"}.`,
            rush: (attack, setup) => `Your instinct is to charge into melee${attack ? `: ${attack} from the first turn` : ""}${setup ? `, after ${setup} if your foe gives you time` : ""}.`,
            snipe: (attack, setup) => `Your instinct is to keep your distance and pound away${attack ? ` with ${attack}` : ""}${setup ? `, after ${setup} if you are safe` : ""}.`,
            hitRun: (attack) => `Your instinct is to strike and slip away${attack ? `: ${attack}` : ""}, then put distance between you at once.`,
            tank: (attack, heal) => `Your instinct is to soak up hits and wear your foe down${attack ? ` with ${attack}` : ""}${heal ? `, healing with ${heal} below half your HP` : ""}.`,
            brute: (attack, setup) => `Your instinct is to hit hard and head-on${attack ? ` with ${attack}` : ""}${setup ? `, after ${setup} if the way is clear` : ""}.`
        },
        weak: {
            def: "Your Defense is your weak point: avoid staying in melee with a physical attacker.",
            spdef: "Your Special Defense is your weak point: a special attacker quickly drives you back.",
            slow: "You are slow: you rarely strike first, so make every blow count."
        },
        label: { target: "Target.", instinct: "Instinct.", without: "Without its Moves.", retreat: "Retreat.", field: "Outside combat.", rule: "Wild rule.", notes: "GM notes." },
        when: (level, raw) => raw === "Evo" ? "once it evolves" : level <= 1 ? "from birth" : `from level ${level}`,
        rule: (name, move, when) => `A wild ${name} always knows ${move} if it can learn it (${when}), even at the expense of another Move.`,
        estimated: "Default behaviour, for lack of research notes: for the GM to refine.",
        or: "or", and: "and"
    }
};

function gameplayFor(species, behavior, levelMoves, signature, estimated, lang, speciesName, gmNotes) {
    const v = VOCAB[lang];
    const g = GM[lang];
    const L = (m) => `@UUID[${m.uuid}]{${m.names[lang]}}`;
    const some = (moves, max = 2) => {
        const picked = moves.slice(0, max).map(L);
        return picked.length > 1 ? `${picked.slice(0, -1).join(", ")} ${g.or} ${picked.at(-1)}` : picked[0] ?? "";
    };
    const types = (species.system.types ?? []).filter((t) => t && t !== "Untyped");
    const stab = new Set(types);
    const r = role(species.system.stats);
    const byLevel = levelMoves.map((e) => e.move);
    const attacks = levelMoves.filter((e) => e.move.damaging)
        .sort((a, b) => (stab.has(b.move.type) - stab.has(a.move.type)) || (b.move.db - a.move.db) || (a.level - b.level));
    const preferred = attacks.filter((e) => (r.physical ? e.move.category === "Physical" : r.special ? e.move.category === "Special" : true));
    const pool = preferred.length ? preferred : attacks;
    const strongest = pool[0]?.move;
    const earliest = ([...pool].filter((e) => stab.has(e.move.type)).sort((a, b) => a.level - b.level)[0]
        ?? [...pool].sort((a, b) => a.level - b.level)[0])?.move;
    const disablers = byLevel.filter((m) => m.disabler);
    const setups = byLevel.filter((m) => m.setup);
    const heals = byLevel.filter((m) => m.heal);
    const category = behavior?.category ?? "aloof";
    const response = Number(behavior?.response ?? 0);
    const temperament = Number(behavior?.temperament ?? 0);
    const statuses = [...new Set(disablers.flatMap((m) => m.statuses))];
    const statusWords = statuses.map((s) => STATUS_WORD[lang][s]);
    const stabTypes = list(types.map(v.type), g.and);
    const stabEither = list(types.map(v.type), g.or);
    const out = [];

    const victims = [...new Set(types.flatMap((t) => SUPER_EFFECTIVE[t] ?? []))].map(v.type);
    let target;
    if (statusWords.length) target = g.target.status(list(statusWords.slice(0, 2), g.or));
    else if (victims.length && (response >= 0 || category === "territorial")) target = g.target.victims(list(victims.slice(0, 3), g.or), stabTypes);
    else if (response < 0) target = g.target.flee;
    else target = g.target.revenge;
    if (category === "territorial") target += g.target.territorial;
    else if (r.fast && response >= 0) target += g.target.fast;
    out.push(`<p><strong>${g.label.target}</strong> ${target}</p>`);

    const attackText = !strongest ? "" : g.attack(L(strongest), earliest && earliest.id !== strongest.id ? L(earliest) : "");
    let instinct;
    if (disablers.length && (temperament <= 0 || r.special || r.bulky)) instinct = g.instinct.weaken(some(disablers), attackText);
    else if (response >= 1 && r.physical) instinct = g.instinct.rush(attackText, setups[0] ? L(setups[0]) : "");
    else if (r.special && !r.fast) instinct = g.instinct.snipe(attackText, setups[0] ? L(setups[0]) : "");
    else if (response < 0 && r.fast) instinct = g.instinct.hitRun(attackText);
    else if (r.bulky) instinct = g.instinct.tank(attackText, heals[0] ? L(heals[0]) : "");
    else instinct = g.instinct.brute(attackText, setups[0] && temperament > 0 ? L(setups[0]) : "");
    out.push(`<p><strong>${g.label.instinct}</strong> ${instinct}</p>`);
    out.push(`<p><strong>${g.label.without}</strong> ${g.fallback(disablers.length > 0, stabEither, types.length > 0)}</p>`);
    out.push(`<p><strong>${g.label.retreat}</strong> ${v.response[String(Math.max(-2, Math.min(2, response)))].gm}</p>`);

    const weak = r.weak === "def" ? g.weak.def : r.weak === "spdef" ? g.weak.spdef : r.slow ? g.weak.slow : "";
    const field = v.category[category]?.field ?? "";
    out.push(`<p><strong>${g.label.field}</strong> ${field}${weak ? ` ${weak}` : ""}</p>`);

    if (signature) {
        out.push(`<p><strong>${g.label.rule}</strong> ${g.rule(speciesName, L(signature.move), g.when(signature.level, signature.raw))}</p>`);
    }
    if (gmNotes) out.push(`<p><strong>${g.label.notes}</strong> ${gmNotes}</p>`);
    if (estimated) out.push(`<p><em>${g.estimated}</em></p>`);
    return out.join("\n");
}

/* ------------------------------------------------------------------ build */

const REGION_FILES = [
    ["kanto", 1, 151], ["johto", 152, 251], ["hoenn", 252, 386], ["sinnoh", 387, 493], ["unova", 494, 649],
    ["kalos", 650, 721], ["alola", 722, 809], ["galar", 810, 898], ["hisui", 899, 905], ["paldea", 906, 1025]
];

function fileOf(species) {
    const n = species.system.number;
    return REGION_FILES.find(([, a, b]) => n >= a && n <= b)?.[0] ?? (n >= 26000 ? "teleta" : "fangames");
}

function readme(stats, files) {
    const date = new Date().toISOString().slice(0, 10);
    return `# Lot pe-recherche : notes de recherche, résumés, comportement MJ (FR + EN)

Généré le ${date} par \`scripts/twop/build-species-lot.mjs\` à partir de
\`scripts/twop/crawl-twop.mjs\` (The World of Pokémon, https://theworldofpokemon.com), des
traductions (\`scripts/i18n/README.md\`) et des textes écrits pour Pokémon Épopée
(\`scripts/twop/authored/\` : espèces de Teleta, légendaires).
Ne pas éditer à la main : relancer le générateur.

## Import

Foundry fermé :

\`\`\`powershell
.\\scripts\\pack-tools\\pack.ps1 import pe-recherche
\`\`\`

L'import compacte le pack et le vérifie (\`check-pack.mjs\`) avant de rendre la main :
s'il signale un problème, **ne pas commiter**. Relancer l'import est sans risque.

## Ce que chaque correctif fait (\`species/<région>.patches.json\`)

| Champ | Règle |
|---|---|
| \`system.dexentry\` | Correspondance exacte (même numéro, même forme ; Méga et formes régionales par leur propre page) : l'aperçu du site. Sinon le texte actuel. Toujours découpé en paragraphes de ${PARAGRAPH_MAX} caractères au plus. \`expect\` = texte lu : une retouche faite depuis dans Foundry est gardée (conflit signalé). |
| \`system.research\` | Notes de recherche, alimentation, soins, précautions, comportement (tempérament / disposition / réaction, de -2 à 2), nom scientifique, étymologie, « le saviez-vous ». Une forme reprend la page de sa famille. Légendaires sans notes sur le site et espèces de Teleta : textes écrits pour Pokémon Épopée. |
| \`system.snippet\` | ${SNIPPET_MAX} caractères au plus : types, habitats, comportement, régime, Capacité signature, taille. |
| \`system.gameplay\` | Comportement MJ (inspiré des BEHAVIOR de Wilderfeast) : cible, instinct, replis sans ses Capacités, seuil de fuite, hors combat, règle sauvage, notes du MJ (Teleta). Capacité garantie (\`guaranteedMoves\`). |
| \`flags.pe.i18n.fr.system\` / \`flags.pe.i18n.en.system\` | Les mêmes textes en français et en anglais ; la fiche affiche ceux de la langue du client (\`src/module/system/content-i18n.js\`). |
| \`flags.pe.i18nMachine.texts\` | Les textes traduits automatiquement, à relire (ex. \`fr.system.research.notes\`). |

Tous les champs sauf \`dexentry\` ne s'écrivent que s'ils sont encore absents (\`expect: null\`).
Les fangames n'ont que leur description existante, traduite, et un comportement par défaut.

## Chiffres

| | |
|---|---|
| Espèces | ${stats.species} |
| Reliées au site (dont Delta : comportement seul) | ${stats.matched} |
| Correspondance exacte | ${stats.exact} |
| Descriptions remplacées par celle du site | ${stats.dexReplaced} |
| Descriptions seulement aérées | ${stats.dexReformatted} |
| Descriptions en français / en anglais | ${stats.dexFr} / ${stats.dexEn} |
| Notes de recherche du site | ${stats.research} |
| Notes écrites pour Pokémon Épopée (Teleta, légendaires) | ${stats.authored} |
| Comportement renseigné | ${stats.behaviour} |
| Comportement par défaut (à affiner) | ${stats.estimated} |
| Capacité garantie | ${stats.signature} |
| Espèces avec une traduction automatique à relire | ${stats.machine} |
| Plus long paragraphe | ${stats.longest} caractères |
| Plus long résumé | ${stats.snippetLongest} caractères |

Fichiers : ${files.map((f) => `\`${f}\``).join(", ")}.
`;
}

function loadJson(file, fallback) {
    if (!file || !fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** scripts/twop/authored/*.json merged, by species number (later files win). */
function loadAuthored(dir) {
    const out = {};
    if (!dir || !fs.existsSync(dir)) return out;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
        const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
        for (const [key, value] of Object.entries(data)) if (/^\d+$/.test(key)) out[key] = { ...out[key], ...value };
    }
    return out;
}

const RESEARCH_TEXTS = ["notes", "diet", "care", "caution"];
const RESEARCH_LINES = ["didYouKnow", "habitat", "etymology", "category"];

/** Paragraphs for long texts, one clean line for short ones; empty values left out. */
function researchTexts(source) {
    const out = {};
    for (const key of RESEARCH_TEXTS) if (source?.[key]) out[key] = paragraphs(source[key]);
    for (const key of RESEARCH_LINES) if (source?.[key]) out[key] = cleanText(source[key]);
    return out;
}

function main() {
    const o = args(process.argv.slice(2));
    const root = process.cwd();
    const twop = loadDocs(o.twop ?? path.join(root, "packs/_source/twop/twop.json"));
    const speciesDocs = loadDocs(o.species ?? path.join(root, "packs/_source/species"))
        .filter((d) => d.type === "species" && String(d._key ?? "!items!").startsWith("!items!"));
    const names = loadJson(o.names ?? path.join(root, "scripts/i18n/names.json"), {});
    const moveDocs = loadDocs(o.moves ?? path.join(root, "packs/_source/moves")).filter((d) => d.type === "move");
    const twopFr = loadJson(o["twop-fr"] ?? path.join(root, "packs/_source/twop/twop-fr.json"), {});
    const dexI18n = loadJson(o["dex-i18n"] ?? path.join(root, "packs/_source/twop/species-dex-i18n.json"), {});
    const authored = loadAuthored(o.authored ?? path.join(root, "scripts/twop/authored"));
    const outDir = o.out ?? path.join(root, "packs/_import/pe-recherche");

    const byKey = new Map(twop.map((e) => [e.key, e]));
    const byName = new Map(twop.filter((e) => !e.form).map((e) => [e.name.toLowerCase(), e]));
    const moves = new Map(moveDocs.map((d) => [d._id, moveInfo(d, names)]));

    // How many species learn each move by level: rare ones say more about a species.
    const usage = new Map();
    for (const s of speciesDocs) {
        for (const m of s.system.moves?.level ?? []) {
            const id = String(m.uuid ?? "").split(".").at(-1);
            usage.set(id, (usage.get(id) ?? 0) + 1);
        }
    }

    const files = new Map();
    const stats = { species: 0, matched: 0, exact: 0, dexReplaced: 0, dexReformatted: 0, research: 0, authored: 0, behaviour: 0, estimated: 0, signature: 0, dexFr: 0, dexEn: 0, machine: 0, longest: 0, snippetLongest: 0 };

    for (const species of speciesDocs.sort((a, b) => a.system.number - b.system.number || a.name.localeCompare(b.name))) {
        stats.species++;
        const number = Number(species.system.number) || 0;
        const match = matchTwop(species, byKey, byName);
        const entry = match?.entry ?? null;
        const behaviourOnly = match?.behaviourOnly === true;
        const hasSiteResearch = !!(entry && !behaviourOnly && (entry.research?.notes || entry.research?.diet));
        // Teleta: always the authored text. Legendaries: where the site has no notes. Never a Delta.
        const own = !behaviourOnly && (number >= 26000 || !hasSiteResearch) ? authored[String(number)] ?? null : null;
        const speciesNames = names.species?.[species._id] ?? {};
        if (match) stats.matched++;
        if (match?.exact) stats.exact++;

        const ops = [];
        const i18n = { fr: {}, en: {} };
        const machine = [];
        const put = (lang, key, value, isMachine) => {
            if (!value) return;
            setKey(i18n[lang], key, value);
            if (isMachine) machine.push(`${lang}.system.${key}`);
        };

        // Description: the site's own overview for an exact match, the current text otherwise.
        const current = species.system.dexentry ?? "";
        const exactSite = !!(match?.exact && entry?.overview);
        const source = exactSite ? entry.overview : current;
        const dexentry = paragraphs(source);
        if (dexentry && dexentry !== current) {
            ops.push({ path: "system.dexentry", expect: current, set: dexentry });
            if (source === current) stats.dexReformatted++;
            else stats.dexReplaced++;
        }
        stats.longest = Math.max(stats.longest, longestParagraph(dexentry));
        if (own?.fr?.dexentry || own?.en?.dexentry) {
            put("fr", "dexentry", paragraphs(own.fr?.dexentry ?? ""), false);
            put("en", "dexentry", paragraphs(own.en?.dexentry ?? ""), !!own.machineEn);
        } else if (exactSite) {
            put("en", "dexentry", dexentry, false);
            put("fr", "dexentry", paragraphs(twopFr[entry.key]?.overview ?? ""), true);
        } else if (dexI18n[species._id]) {
            const t = dexI18n[species._id];
            for (const lang of ["fr", "en"]) put(lang, "dexentry", paragraphs(t[lang] ?? ""), (t.machine ?? []).includes(lang));
        }
        if (i18n.fr.dexentry) stats.dexFr++;
        if (i18n.en.dexentry) stats.dexEn++;

        // Research notes (a form shares its family's), or the authored ones.
        const behavior = entry?.behavior ?? own?.behavior ?? null;
        const category = { fr: speciesNames.categoryFr ?? "", en: speciesNames.categoryEn ?? entry?.category ?? "" };
        if (hasSiteResearch) {
            const r = entry.research;
            const en = researchTexts({ ...r, habitat: entry.habitat, category: entry.category });
            const fr = researchTexts({ ...(twopFr[entry.key] ?? {}), category: category.fr });
            ops.push({
                path: "system.research", expect: null, set: {
                    source: "theworldofpokemon.com", key: entry.key, category: entry.category ?? "",
                    scientificName: r.scientificName ?? "", etymology: en.etymology ?? "", habitat: en.habitat ?? "",
                    notes: en.notes ?? "", diet: en.diet ?? "", care: en.care ?? "", caution: en.caution ?? "",
                    didYouKnow: en.didYouKnow ?? "", behavior: behavior ? { ...behavior } : null
                }
            });
            for (const [key, value] of Object.entries(en)) put("en", `research.${key}`, value, false);
            for (const [key, value] of Object.entries(fr)) put("fr", `research.${key}`, value, key !== "category");
            for (const key of RESEARCH_TEXTS) stats.longest = Math.max(stats.longest, longestParagraph(en[key]), longestParagraph(fr[key]));
            stats.research++;
        } else if (own?.fr) {
            const fr = researchTexts({ ...own.fr, habitat: own.fr.habitat ?? "", category: own.fr.category ?? category.fr });
            const en = researchTexts({ ...(own.en ?? {}), habitat: own.en?.habitat ?? entry?.habitat ?? "", category: own.en?.category ?? category.en });
            ops.push({
                path: "system.research", expect: null, set: {
                    source: number >= 26000 ? "pokemon-epopee (Teleta)" : entry ? "theworldofpokemon.com + pokemon-epopee" : "pokemon-epopee",
                    key: entry?.key ?? `pe-${number}`, category: fr.category ?? "",
                    scientificName: own.scientificName ?? entry?.research?.scientificName ?? "", etymology: "", habitat: fr.habitat ?? "",
                    notes: fr.notes ?? "", diet: fr.diet ?? "", care: fr.care ?? "", caution: fr.caution ?? "",
                    didYouKnow: fr.didYouKnow ?? "", behavior: behavior ? { ...behavior } : null
                }
            });
            for (const [key, value] of Object.entries(fr)) put("fr", `research.${key}`, value, false);
            for (const [key, value] of Object.entries(en)) put("en", `research.${key}`, value, !!own.machineEn && key !== "category" && key !== "habitat");
            if (entry?.habitat && twopFr[entry.key]?.habitat && !own.fr.habitat) put("fr", "research.habitat", cleanText(twopFr[entry.key].habitat), true);
            for (const key of RESEARCH_TEXTS) stats.longest = Math.max(stats.longest, longestParagraph(fr[key]), longestParagraph(en[key]));
            stats.authored++;
        }
        if (behavior) stats.behaviour++;

        // The move a wild one always knows, then the snippet and the GM text that name it.
        const levelMoves = (species.system.moves?.level ?? []).map((e) => {
            const move = moves.get(String(e.uuid ?? "").split(".").at(-1));
            return move ? { move, level: levelOf(e), raw: e.level } : null;
        }).filter(Boolean).sort((a, b) => a.level - b.level);
        const texts = entry && !behaviourOnly ? [entry.overview, entry.research?.notes, entry.research?.care, entry.research?.caution, entry.research?.didYouKnow] : [];
        const mentioned = mentionedMoves(levelMoves.map((e) => e.move), texts);
        const signature = pickSignature(levelMoves, species, mentioned, usage);
        if (signature) {
            signature.raw = levelMoves.find((e) => e.move.id === signature.move.id)?.raw;
            stats.signature++;
        }

        const snippet = { fr: snippetFor(species, behavior, signature?.move, "fr"), en: snippetFor(species, behavior, signature?.move, "en") };
        stats.snippetLongest = Math.max(stats.snippetLongest, snippet.fr.length, snippet.en.length);
        ops.push({ path: "system.snippet", expect: null, set: snippet.fr });
        put("fr", "snippet", snippet.fr, false);
        put("en", "snippet", snippet.en, false);

        const estimated = !behavior;
        if (estimated) stats.estimated++;
        const behaviorHtml = {};
        for (const lang of ["fr", "en"]) {
            const name = speciesNames[lang] || species.name;
            behaviorHtml[lang] = gameplayFor(species, behavior, levelMoves, signature, estimated, lang, name, own?.gm?.[lang] ?? "");
            put(lang, "gameplay.behavior", behaviorHtml[lang], false);
        }
        ops.push({
            path: "system.gameplay", expect: null, set: {
                behavior: behaviorHtml.fr,
                guaranteedMoves: signature ? [{ slug: signature.move.slug, uuid: signature.move.uuid }] : [],
                generated: true
            }
        });

        // French and English, laid over the stored fields by src/module/system/content-i18n.js.
        // A text identical to the stored one is left out: the stored field already shows it.
        const stored = { dexentry: dexentry || current };
        for (const op of ops) if (op.path.startsWith("system.") && op.path !== "system.dexentry") setKey(stored, op.path.slice(7), op.set);
        for (const lang of ["fr", "en"]) prune(i18n[lang], stored);
        ops.push({ path: "flags.pe.i18n.fr.system", expect: null, set: i18n.fr });
        ops.push({ path: "flags.pe.i18n.en.system", expect: null, set: i18n.en });
        ops.push({ path: "flags.pe.i18nMachine.texts", expect: null, set: machine });
        if (machine.length) stats.machine++;

        const file = fileOf(species);
        if (!files.has(file)) files.set(file, []);
        files.get(file).push({ _key: `!items!${species._id}`, _id: species._id, name: species.name, _ops: ops });
    }

    const dir = path.join(outDir, "species");
    fs.mkdirSync(dir, { recursive: true });
    for (const old of fs.readdirSync(dir)) if (old.endsWith(".patches.json")) fs.rmSync(path.join(dir, old));
    for (const [file, docs] of files) {
        // One document per line: about half the size of an indented file, still diffable.
        fs.writeFileSync(path.join(dir, `${file}.patches.json`), `[\n${docs.map((d) => JSON.stringify(d)).join(",\n")}\n]\n`);
    }
    fs.writeFileSync(path.join(outDir, "README.md"), readme(stats, [...files.keys()]));
    console.log(JSON.stringify(stats));
    if (stats.longest > PARAGRAPH_MAX) console.warn(`! un paragraphe dépasse ${PARAGRAPH_MAX} caractères (${stats.longest})`);
}

/** Removes from `block` the strings equal to those of `stored` at the same place. */
function prune(block, stored) {
    for (const [key, value] of Object.entries(block)) {
        if (typeof value === "string") {
            if (stored?.[key] === value) delete block[key];
        } else if (value && typeof value === "object") {
            prune(value, stored?.[key]);
            if (!Object.keys(value).length) delete block[key];
        }
    }
}

/** Sets a dotted key in a plain object ("research.notes"). */
function setKey(target, key, value) {
    const parts = key.split(".");
    let node = target;
    for (const part of parts.slice(0, -1)) node = node[part] ??= {};
    node[parts.at(-1)] = value;
}

main();
