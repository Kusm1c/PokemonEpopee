/**
 * Checks that a Pokémon sheet finds its background from the Ball's name, in English and
 * in French, and that every theme it can return exists in the CSS.
 *
 *     node scripts/test-ball-theme.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ballTheme, THEMES } from "../src/module/actor/pokemon/ball-theme.js";

// [English name, French name, theme]
const RENAMED = [
    ["Great Ball", "Super Ball", "great"], ["Ultra Ball", "Hyper Ball", "ultra"],
    ["Lure Ball", "Appât Ball", "lure"], ["Dive Ball", "Scuba Ball", "dive"],
    ["Dusk Ball", "Sombre Ball", "dusk"], ["Quick Ball", "Rapide Ball", "quick"],
    ["Heavy Ball", "Masse Ball", "heavy"], ["Level Ball", "Niveau Ball", "level"],
    ["Moon Ball", "Lune Ball", "moon"], ["Love Ball", "Love Ball", "love"],
    ["Nest Ball", "Faiblo Ball", "nest"], ["Timer Ball", "Chrono Ball", "timer"],
    ["Repeat Ball", "Bis Ball", "repeat"], ["Net Ball", "Filet Ball", "net"],
    ["Luxury Ball", "Luxe Ball", "luxury"], ["Friend Ball", "Copain Ball", "friend"],
    ["Premier Ball", "Honor Ball", "premier"], ["Heal Ball", "Soin Ball", "heal"],
    ["Park Ball", "Parc Ball", "park"], ["Sport Ball", "Compét’Ball", "sport"],
    ["Cherish Ball", "Mémoire Ball", "cherish"], ["Fast Ball", "Speed Ball", "fast"]
];

test("French and English names give the same theme", () => {
    for (const [en, fr, theme] of RENAMED) {
        assert.equal(ballTheme(en), theme, en);
        assert.equal(ballTheme(fr), theme, fr);
    }
});

test("case, accents, spacing and suffixes do not matter", () => {
    assert.equal(ballTheme("appat ball"), "lure");
    assert.equal(ballTheme("  MASTER BALL "), "master");
    assert.equal(ballTheme("Friend Ball [F&S Playtest]"), "friend");
    assert.equal(ballTheme("Hyperball"), "ultra");
});

test("Basic and Poké Balls, unknown Balls and empty values are the default theme", () => {
    for (const name of ["Basic Ball", "Poké Ball", "Dark Ball", "Mystic Ball", "Truc", "", null, undefined]) {
        assert.equal(ballTheme(name), "default", String(name));
    }
});

test("every theme exists in the CSS", () => {
    for (const file of ["../static/css/main.less", "../static/css/main.css"]) {
        const css = readFileSync(new URL(file, import.meta.url), "utf8");
        for (const theme of THEMES) {
            const found = file.endsWith(".css")
                ? css.includes(`.ball-themes.${theme}`)
                : new RegExp(`&\\.${theme}\\b`).test(css);
            assert.ok(found, `${theme} missing from ${file}`);
        }
    }
});
