/**
 * Crawler for The World of Pokémon (https://theworldofpokemon.com): every species of every
 * region, with its research notes.
 *
 * The site builds each page in the browser from a handful of data scripts
 * (OverviewText.js and data/pkmnDB*.js): an entry page or a research page only holds
 * empty <div>s that `loadPage(n)` / `loadResearchPage(n)` fill. So instead of fetching some
 * 2 500 pages, this downloads those scripts once (8 requests), evaluates them in an empty
 * sandbox (nothing in them runs: only `var` declarations are read) and rebuilds, for each
 * species and each special form, what its two pages display.
 *
 * Usage (plain Node 18+, or Foundry's own Node like pack.ps1 does):
 *   node scripts/twop/crawl-twop.mjs [--out twop.json] [--region kanto,johto] [--cache dir]
 *
 *   --out     where to write the JSON (default: packs/_source/twop/twop.json, git-ignored)
 *   --region  keep only these regions (kanto, johto, hoenn, sinnoh, unova, kalos, alola,
 *             galar, hisui, paldea); regional forms follow their own region (Alolan → alola)
 *   --cache   folder for the downloaded scripts; reused when present (offline re-runs)
 *
 * Output: {source, fetchedAt, entries: [...]}, one entry per species or form:
 *   key ("national-1", "alolan-19", "mega-6x"…), number, form (""/alolan/galarian/hisuian/
 *   paldean/mega/gigantamax), name, region, category (the "Seed" of "the Seed Pokémon"),
 *   types, heightM, weightKg, abilities, eggGroups, habitat, overview, notes,
 *   research {family, scientificName, etymology, notes, diet, care, caution, didYouKnow},
 *   behavior {temperament, disposition, response, category} (scores -2..2, see
 *   https://theworldofpokemon.com/About/BehaviorAbout.html).
 *
 * Texts are kept as the site writes them (English, light HTML). Credit the site when they
 * are shown.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const BASE = "https://theworldofpokemon.com/";
const SCRIPTS = [
    "OverviewText.js",
    "data/pkmnDBEntry.js",
    "data/pkmnDBHabitat.js",
    "data/pkmnDBNotes.js",
    "data/pkmnDBDiet.js",
    "data/pkmnDBCare.js",
    "data/pkmnDBCaution.js"
];

/** National number ranges, as the site colours them by generation. */
const REGIONS = [
    ["kanto", 1, 151], ["johto", 152, 251], ["hoenn", 252, 386], ["sinnoh", 387, 493],
    ["unova", 494, 649], ["kalos", 650, 721], ["alola", 722, 809], ["galar", 810, 898],
    ["hisui", 899, 905], ["paldea", 906, 1025]
];
const FORM_REGION = { alolan: "alola", galarian: "galar", hisuian: "hisui", paldean: "paldea" };

/** The nine behaviour categories, by the sign of temperament and disposition (site's own table). */
const BEHAVIOR = [
    ["gentle", "wary", "distrustful"],
    ["amicable", "aloof", "watchful"],
    ["friendly", "curious", "territorial"]
];

function args(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i++) {
        if (!argv[i].startsWith("--")) continue;
        out[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    }
    return out;
}

async function download(file, cacheDir) {
    const cached = cacheDir ? path.join(cacheDir, file) : null;
    if (cached && fs.existsSync(cached)) return fs.readFileSync(cached, "utf8");
    // Polite: one request at a time, with a pause, and a recognisable agent.
    for (let attempt = 1; ; attempt++) {
        try {
            const response = await fetch(BASE + file, { headers: { "User-Agent": "PokemonEpopee-twop-crawler (Foundry system data import)" } });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const text = await response.text();
            // The host (SiteGround) answers a bot check with a small HTML page and status 200.
            // It is a person's to pass, in a browser: stop here rather than cache that page.
            if (/^\s*<(!doctype|html)/i.test(text) || text.includes("sgcaptcha")) {
                throw Object.assign(new Error("le site demande une vérification humaine (anti-robot). "
                    + "Ouvre https://theworldofpokemon.com dans un navigateur, enregistre les scripts listés en tête de ce "
                    + "fichier dans un dossier (mêmes chemins), puis relance avec --cache <dossier>."), { fatal: true });
            }
            if (cached) {
                fs.mkdirSync(path.dirname(cached), { recursive: true });
                fs.writeFileSync(cached, text);
            }
            await new Promise((r) => setTimeout(r, 500));
            return text;
        } catch (error) {
            if (error.fatal || attempt >= 3) throw new Error(`${file} : ${error.message}`);
            await new Promise((r) => setTimeout(r, 2000 * attempt));
        }
    }
}

/**
 * Evaluate the site's scripts in a sandbox with a do-nothing DOM. Their top level only
 * declares data (and one stray block touching `document`), which is all that is read.
 */
function evaluate(sources) {
    const nothing = new Proxy(function () {}, {
        get: (_, key) => (key === Symbol.toPrimitive ? () => "" : nothing),
        set: () => true,
        apply: () => nothing
    });
    const sandbox = { window: { location: { pathname: "/" } }, document: nothing, $: nothing, jQuery: nothing, console };
    vm.createContext(sandbox);
    for (const [file, code] of sources) {
        try {
            vm.runInContext(code, sandbox, { filename: file, timeout: 10000 });
        } catch (error) {
            throw new Error(`${file} ne s'évalue pas : ${error.message}`);
        }
    }
    return sandbox;
}

const text = (value) => (typeof value === "string" ? value.replace(/\u00a0/g, " ").trim() : "");
const num = (value) => {
    const n = parseFloat(String(value ?? "").replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
};
const score = (value) => {
    const n = parseInt(value, 10);
    return Number.isInteger(n) ? Math.max(-2, Math.min(2, n)) : null;
};

function behavior(t, d, r) {
    const temperament = score(t);
    const disposition = score(d);
    const response = score(r);
    if (temperament === null || disposition === null) return null;
    const row = Math.sign(temperament) + 1;
    const col = Math.sign(disposition) + 1;
    return { temperament, disposition, response, category: BEHAVIOR[row][col] };
}

function regionOf(number) {
    return REGIONS.find(([, from, to]) => number >= from && number <= to)?.[0] ?? "other";
}

/** Index ranges of the special lists, from the site's own loaders. */
function formOfSpecial(s, index) {
    const number = s.specialPkmnNum[index];
    const name = text(s.specialPkmn[index]);
    if (/^Mega\b/i.test(name) || /^Primal\b/i.test(name)) return "mega";
    if (/^Alolan\b/i.test(name)) return "alolan";
    if (/^Galarian\b/i.test(name)) return "galarian";
    if (/^Hisuian\b/i.test(name)) return "hisuian";
    if (/^Paldean\b/i.test(name)) return "paldean";
    if (/^Gigantamax\b/i.test(name)) return "gigantamax";
    if (s.AlolanPkmn?.includes(number) && index >= 50 && index < 70) return "alolan";
    if (s.GalarianPkmn?.includes(number) && index >= 70 && index < 90) return "galarian";
    return "special";
}

/** A placeholder rather than a text: empty, or the bare name in capitals ("PECHARUNT"). */
const placeholder = (value) => !value || value.length < 40 || /^[^a-z]*$/.test(value);

/**
 * Research notes are written once per family: the research page of every stage is the one
 * of `overviewResearchLink[n]` (Ivysaur and Venusaur show Bulbasaur's page), and the arrays
 * only hold text at that index.
 */
function research(s, n) {
    const family = Number(text(s.overviewResearchLink?.[n])) || null;
    const pick = (array) => {
        for (const index of [family, n]) {
            const value = index === null ? "" : text(array?.[index]);
            if (!placeholder(value)) return value;
        }
        return "";
    };
    const sn = text(s.overviewSN?.[family ?? n]) || text(s.overviewSN?.[n]);
    const [genus, species] = sn.split(" ");
    const at = s.overviewSN?.[family] ? family : n;
    const etymology = sn.includes(" ")
        ? `${genus} ${text(s.etymology1?.[at])} ${species} ${text(s.etymology2?.[at])}`.replace(/\s+/g, " ").trim()
        : "";
    const dyk = text(s.DYKText?.[n]);
    return {
        family,
        scientificName: sn,
        etymology,
        notes: pick(s.overviewResearch),
        diet: pick(s.overviewDiet),
        care: pick(s.overviewCare),
        caution: pick(s.overviewCaution),
        // The site prints "<name><DYK text>": the text starts with the verb.
        didYouKnow: dyk ? `${text(s.overviewName[n])}${dyk.startsWith("'") ? "" : " "}${dyk.replace(/^\s+/, "")}` : ""
    };
}

function nationalEntry(s, n) {
    const number = num(s.overviewNum?.[n]) ?? n;
    const types = [text(s.overviewType1?.[n]), text(s.overviewType2?.[n])].filter((t) => t && t !== "Unknown");
    return {
        key: `national-${n}`,
        number,
        form: "",
        name: text(s.overviewName[n]),
        region: regionOf(number),
        category: text(s.overviewNickname?.[n]),
        types,
        heightM: num(s.overviewHtMet?.[n]),
        weightKg: num(s.overviewWtMet?.[n]),
        abilities: [s.overviewAbility1?.[n], s.overviewAbility2?.[n], s.overviewAbility3?.[n]].map(text).filter(Boolean),
        eggGroups: [s.overviewEgg1?.[n], s.overviewEgg2?.[n]].map(text).filter(Boolean),
        habitat: text(s.overviewHabitat?.[n]),
        overview: text(s.overviewEntry?.[n]),
        notes: text(s.overviewEvo?.[n]),
        research: research(s, n),
        behavior: behavior(s.overviewTemperament?.[n], s.overviewDisposition?.[n], s.overviewResponse?.[n])
    };
}

function specialEntry(s, index) {
    const n = s.specialPkmnNum[index];
    if (!n) return null;
    const form = formOfSpecial(s, index);
    const name = text(s.specialPkmn[index]);
    const types = [text(s.specialType1?.[index]), text(s.specialType2?.[index])].filter((t) => t && t !== "Unknown");
    const base = nationalEntry(s, n);
    const suffix = /\bX$/.test(name) ? "x" : /\bY$/.test(name) ? "y" : /\bZ$/.test(name) ? "z" : "";
    return {
        key: `${form}-${n}${suffix}`,
        number: base.number,
        form,
        name,
        region: FORM_REGION[form] ?? base.region,
        category: base.category,
        types: types.length ? types : base.types,
        heightM: num(s.specialHtMet?.[index]) ?? base.heightM,
        weightKg: num(s.specialWtMet?.[index]) ?? base.weightKg,
        abilities: [s.specialAbility1?.[index], s.specialAbility2?.[index], s.specialAbility3?.[index]].map(text).filter(Boolean),
        eggGroups: base.eggGroups,
        habitat: text(s.specialHabitat?.[index]) || base.habitat,
        overview: text(s.SpecialEntry?.[index]),
        notes: text(s.specialLink?.[index]).replace(/<[^>]+>/g, "").replace(/\s+/g, " "),
        // The research page of a form is its family's.
        research: base.research,
        behavior: behavior(s.specialPkmnTemperament?.[index], s.specialPkmnDisposition?.[index], s.specialPkmnResponse?.[index]) ?? base.behavior
    };
}

async function main() {
    const options = args(process.argv.slice(2));
    const out = options.out ?? path.join("packs", "_source", "twop", "twop.json");
    const regions = options.region ? new Set(String(options.region).split(",").map((r) => r.trim().toLowerCase())) : null;

    const sources = [];
    for (const file of SCRIPTS) {
        process.stdout.write(`  ${file}…`);
        sources.push([file, await download(file, options.cache)]);
        process.stdout.write(" ok\n");
    }
    const s = evaluate(sources);
    if (!Array.isArray(s.overviewName) || !Array.isArray(s.overviewEntry)) {
        throw new Error("Le site a changé : overviewName / overviewEntry introuvables.");
    }

    const entries = [];
    for (let n = 1; n < s.overviewName.length; n++) {
        if (!text(s.overviewName[n])) continue;
        entries.push(nationalEntry(s, n));
    }
    for (let index = 0; index < (s.specialPkmn?.length ?? 0); index++) {
        const entry = specialEntry(s, index);
        if (entry) entries.push(entry);
    }
    const kept = regions ? entries.filter((e) => regions.has(e.region)) : entries;

    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify({ source: BASE, fetchedAt: new Date().toISOString(), entries: kept }, null, 1));

    const byRegion = kept.reduce((acc, e) => ({ ...acc, [e.region]: (acc[e.region] ?? 0) + 1 }), {});
    const withNotes = kept.filter((e) => e.research.notes).length;
    console.log(`${kept.length} entrées (${withNotes} avec notes de recherche) → ${out}`);
    console.log(Object.entries(byRegion).map(([r, c]) => `${r} ${c}`).join(", "));
}

main().catch((error) => {
    console.error("ERREUR:", error.message);
    process.exit(1);
});
