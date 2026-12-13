/**
 * Parsing for PTR's `system.frequency` string, so it can drive a real usage counter
 * instead of being a display label.
 *
 * Stock PTR writes things like "At-Will", "Scene x2", "Daily x3", "EOT", "Static", and
 * often with an action suffix ("At Will - Standard Action"). Nothing in the codebase
 * read the number back out, which is why the End of Scene button had nothing to reset.
 *
 * Pure module, written without `?.` / `??` so `scripts/test-usage.mjs` runs under the
 * old node available here.
 */

/** Periods a usage pool can reset on, in the order they are refreshed. */
const PERIODS = {
    EOT: "eot",       // every other turn
    TURN: "turn",     // once per round, back at the start of the user's turn ("1/tour")
    SCENE: "scene",
    DAILY: "daily"
};

/** Frequencies that never run out and so need no counter. */
const UNLIMITED = ["at-will", "at will", "static", "", "none", "a volonte", "a-volonte", "statique", "passif", "passive"];

/** Period words, English and French (accents already removed), to a period. */
const PERIOD_WORDS = {
    eot: PERIODS.EOT,
    turn: PERIODS.TURN, tour: PERIODS.TURN, round: PERIODS.TURN,
    scene: PERIODS.SCENE,
    daily: PERIODS.DAILY, day: PERIODS.DAILY, jour: PERIODS.DAILY, journalier: PERIODS.DAILY, quotidien: PERIODS.DAILY
};

/** "Scène x2 - Action Libre" -> "scene x2"; accents and case dropped. */
function normalizeHead(raw) {
    // Strip the action suffix: "At Will - Standard Action" -> "At Will". A spaced dash
    // only, so "À-volonté" or "Sang-Froid" are not cut.
    var head = raw.split(/\s[-–—]\s|\s-$/)[0];
    if (head === raw && raw.indexOf("-") !== -1 && raw.toLowerCase().indexOf("at-will") !== 0) {
        // PTR also writes "At Will-Standard": cut at the first dash followed by a capital.
        head = raw.split(/-(?=\s*[A-Z])/)[0];
    }
    return head.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * @typedef {object} ParsedFrequency
 * @property {string|null} period    One of PERIODS, or null when unlimited
 * @property {number|null} max       Uses per period, or null when unlimited
 * @property {boolean} unlimited
 * @property {string} raw
 */

/**
 * @param {string} frequency
 * @returns {ParsedFrequency}
 */
function parseFrequency(frequency) {
    const raw = typeof frequency === "string" ? frequency.trim() : "";
    const unlimited = { period: null, max: null, unlimited: true, raw };
    if (raw.toLowerCase().indexOf("at-will") === 0) return unlimited;

    const head = normalizeHead(raw);
    if (UNLIMITED.indexOf(head) !== -1) return unlimited;

    // "Un tour sur deux", French for EOT.
    if (/^(?:un )?tour sur deux$/.test(head)) return { period: PERIODS.EOT, max: 1, unlimited: false, raw };

    // "Scene x2", "Daily", "Scène x2", "Journalier x3", "Tour"
    var match = head.match(/^(eot|turn|tour|round|scene|daily|day|jour|journalier|quotidien)(?:\s*x\s*(\d+))?$/);
    if (match) {
        return { period: PERIOD_WORDS[match[1]], max: match[2] ? Number(match[2]) : 1, unlimited: false, raw };
    }

    // "1/tour", "3/jour", "2 / scène", "2/scenes"
    match = head.match(/^(\d+)\s*\/\s*(turn|tour|round|scene|day|jour)s?$/);
    if (match) {
        return { period: PERIOD_WORDS[match[2]], max: Number(match[1]), unlimited: false, raw };
    }

    return unlimited;
}

/**
 * How many uses an item has left.
 *
 * `used` is what is stored on the item; everything else is derived, so an item whose
 * frequency changes recomputes its pool without needing a migration.
 *
 * @param {string} frequency
 * @param {number} used
 * @returns {{unlimited: boolean, period: string|null, max: number|null, used: number, remaining: number|null, exhausted: boolean}}
 */
function usageState(frequency, used) {
    const parsed = parseFrequency(frequency);
    const spent = Number.isFinite(Number(used)) && Number(used) > 0 ? Math.floor(Number(used)) : 0;

    if (parsed.unlimited) {
        return { unlimited: true, period: null, max: null, used: 0, remaining: null, exhausted: false };
    }

    const remaining = Math.max(0, parsed.max - spent);
    return {
        unlimited: false,
        period: parsed.period,
        max: parsed.max,
        used: Math.min(spent, parsed.max),
        remaining,
        exhausted: remaining === 0
    };
}

/**
 * Does this frequency reset when the given period elapses?
 *
 * A day contains scenes, so resetting "daily" alone would leave Scene pools stale after
 * a night's rest. Callers decide whether to cascade; `resetsOn` answers only the direct
 * question.
 *
 * @param {string} frequency
 * @param {string} period
 * @returns {boolean}
 */
function resetsOn(frequency, period) {
    const parsed = parseFrequency(frequency);
    if (parsed.unlimited) return false;
    return parsed.period === period;
}

/**
 * "Every Other Turn": a move used in round R cannot be used in round R + 1 and is
 * available again from round R + 2.
 *
 * A use made outside combat has no round (null), so the next turn that comes around
 * recharges it.
 *
 * @param {number|null} usedRound round the move was used in
 * @param {number} round current round
 * @returns {boolean}
 */
function eotRecharged(usedRound, round) {
    if (usedRound === null || usedRound === undefined) return true;
    return Number(round) >= Number(usedRound) + 2;
}

export { PERIODS, parseFrequency, usageState, resetsOn, eotRecharged };
