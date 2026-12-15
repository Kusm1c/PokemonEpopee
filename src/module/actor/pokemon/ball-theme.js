/**
 * Epopee: the sheet background of a Pokémon follows the Ball it was caught in
 * (`system.pokeball`, the Ball's name). Themes are the `.ball-themes.<theme>` classes of
 * static/css/main.less, named after the English Balls; French names are aliases.
 */
const THEMES = new Set([
    "air", "cherish", "default", "dive", "dusk", "earth", "fabulous", "fast", "friend", "gossamer",
    "great", "hail", "heal", "heavy", "level", "love", "lure", "luxury", "master", "mold", "moon",
    "nest", "net", "park", "power", "premier", "quick", "rain", "repeat", "safari", "sand", "solid",
    "sport", "sun", "timer", "ultra"
]);

const ALIASES = {
    basic: "default", poke: "default",
    super: "great", hyper: "ultra", appat: "lure", scuba: "dive", sombre: "dusk", rapide: "quick",
    masse: "heavy", niveau: "level", lune: "moon", faiblo: "nest", chrono: "timer", bis: "repeat",
    filet: "net", luxe: "luxury", copain: "friend", honor: "premier",
    soin: "heal", parc: "park", compet: "sport", memoire: "cherish", speed: "fast"
};

/**
 * The theme of a Ball name, English or French, whatever its case, accents, spacing or
 * suffix ("Appât Ball", "appat ball", "Friend Ball [F&S Playtest]"). A Ball without a
 * theme of its own gets "default".
 * @param {string} name
 * @returns {string}
 */
function ballTheme(name) {
    const key = String(name ?? "")
        .normalize("NFD").replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/\[.*?\]|\(.*?\)/g, "")
        .replace(/ball/g, "")
        .replace(/[^a-z]/g, "");
    const theme = ALIASES[key] ?? key;
    return THEMES.has(theme) ? theme : "default";
}

export { ballTheme, THEMES };
