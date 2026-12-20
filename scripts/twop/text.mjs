/**
 * Text helpers shared by the TWOP lot builder and its tests: clean a text from the site,
 * cut it into short paragraphs, cap a snippet.
 *
 * Plain text everywhere: paragraphs are separated by a blank line ("\n\n"), which the
 * species sheet turns into <p> (helper `peParagraphs`).
 */

/** Longest paragraph of flavour text, in characters. */
export const PARAGRAPH_MAX = 350;
/** Longest species snippet, in characters. */
export const SNIPPET_MAX = 250;

const ENTITIES = { "&nbsp;": " ", "&amp;": "&", "&quot;": "\"", "&#39;": "'", "&apos;": "'", "&lt;": "<", "&gt;": ">", "&eacute;": "é", "&rsquo;": "’", "&lsquo;": "‘", "&ldquo;": "“", "&rdquo;": "”", "&hellip;": "…", "&mdash;": "—", "&ndash;": "–" };

/** Plain text: line breaks kept as paragraph breaks, tags and entities resolved. */
export function cleanText(value) {
    if (typeof value !== "string") return "";
    return value
        .replace(/<br\s*\/?>|<\/br>|<\/p>\s*<p[^>]*>/gi, "\n\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&[a-z]+;|&#\d+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? (entity.startsWith("&#") ? String.fromCharCode(Number(entity.slice(2, -1))) : entity))
        .replace(/\u00a0/g, " ")
        .replace(/[ \t]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

/**
 * Sentences of a paragraph. A full stop ends a sentence only when followed by a space and a
 * capital (or an opening quote), and not after a common abbreviation ("Mr. Mime", "e.g.").
 */
export function sentences(paragraph) {
    const out = [];
    const re = /([.!?…]+["”’»)]?)\s+(?=["“«(]?[A-ZÀ-ÖØ-Þ0-9])/g;
    let start = 0;
    let match;
    while ((match = re.exec(paragraph))) {
        const end = match.index + match[1].length;
        const before = paragraph.slice(Math.max(start, end - 6), end);
        if (/(?:\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|approx|No|Mt|Lt|Ft)\.|\b(?:e\.g|i\.e)\.)$/.test(before)) continue;
        out.push(paragraph.slice(start, end).trim());
        start = match.index + match[0].length;
    }
    const rest = paragraph.slice(start).trim();
    if (rest) out.push(rest);
    return out;
}

/** Cut a piece longer than `max` at the clause, then word, nearest its middle. */
function splitLong(piece, max) {
    if (piece.length <= max) return [piece];
    const middle = piece.length / 2;
    for (const sep of [/; /g, /: /g, /, (?=\w)/g, / — /g, / /g]) {
        let best = -1;
        for (const m of piece.matchAll(sep)) {
            const at = m.index + m[0].length - 1;
            if (at <= 0 || at >= piece.length - 1) continue;
            if (best < 0 || Math.abs(at - middle) < Math.abs(best - middle)) best = at;
        }
        if (best > 0) {
            const left = piece.slice(0, best).trim();
            const right = piece.slice(best).trim();
            if (left.length > 20 && right.length > 20) return [...splitLong(left, max), ...splitLong(right, max)];
        }
    }
    return [piece];
}

/**
 * Regroup the sentences of one paragraph into paragraphs of at most `max` characters, of
 * even length: the fewest paragraphs that fit, then filled to an equal share.
 */
function regroup(paragraph, max) {
    if (paragraph.length <= max) return [paragraph];
    const parts = sentences(paragraph).flatMap((s) => splitLong(s, max));
    const count = Math.ceil(paragraph.length / max);
    const target = paragraph.length / count;
    const out = [];
    let current = "";
    for (const part of parts) {
        const joined = current ? `${current} ${part}` : part;
        if (current && (joined.length > max || (current.length >= target && out.length < count - 1))) {
            out.push(current);
            current = part;
        } else {
            current = joined;
        }
    }
    if (current) out.push(current);
    return out;
}

/** Clean text, cut into airy paragraphs of at most `max` characters, joined by blank lines. */
export function paragraphs(value, max = PARAGRAPH_MAX) {
    const text = cleanText(value);
    if (!text) return "";
    return text.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean)
        .flatMap((p) => regroup(p, max))
        .join("\n\n");
}

/** Longest paragraph of a text made by `paragraphs`. */
export function longestParagraph(value) {
    return Math.max(0, ...String(value ?? "").split(/\n\s*\n/).map((p) => p.trim().length));
}

/** Keep whole sentences (or clauses) until `max`; never cut a word. */
export function capText(value, max = SNIPPET_MAX) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    if (text.length <= max) return text;
    let out = "";
    for (const piece of text.split(/(?<=[.;])\s+/)) {
        if ((out ? `${out} ${piece}` : piece).length > max) break;
        out = out ? `${out} ${piece}` : piece;
    }
    if (out) return out;
    const cut = text.slice(0, max - 1);
    return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}
