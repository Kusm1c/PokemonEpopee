/**
 * The little Markdown the rulebook is written in, to the HTML of a journal page: headings, paragraphs,
 * lists (nested by two spaces), tables, quotes, rules, bold, italics, code, links. No dependency.
 */

const escapeHtml = (text) => text.replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** @param {(href: string, label: string) => string} link how a link is written */
function inline(text, link) {
    const kept = [];
    const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
    let out = text
        .replace(/`([^`]+)`/g, (_, code) => keep(`<code>${escapeHtml(code)}</code>`))
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => keep(link(href, label)))
        .replace(/<br\s*\/?>/g, () => keep("<br />"));
    out = escapeHtml(out)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, "$1<em>$2</em>");
    return out.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]);
}

const cells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/** What a reader sees of a cell: a link counts for its label. */
const shown = (cell = "") => cell.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\*/g, "");
/** A column with a longer cell than this is left-aligned. */
const LONG_CELL = 28;

function markdownToHtml(source, { link = (href, label) => `<a href="${href}">${label}</a>` } = {}) {
    const lines = source.replace(/<!--[\s\S]*?-->/g, "").split("\n");
    const html = [];
    const text = (value) => inline(value, link);
    let i = 0;

    const listAt = (indent) => {
        const ordered = /^\s*\d+\.\s/.test(lines[i]);
        const items = [];
        while (i < lines.length) {
            const match = /^(\s*)(?:[-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
            if (!match || match[1].length < indent) break;
            if (match[1].length > indent) {
                items[items.length - 1] += listAt(match[1].length);
                continue;
            }
            let content = match[2];
            i++;
            // A line continued under its item.
            while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*(?:[-*]|\d+\.)\s/.test(lines[i])) content += ` ${lines[i++].trim()}`;
            items.push(text(content));
        }
        const tag = ordered ? "ol" : "ul";
        return `<${tag}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`;
    };

    while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) { i++; continue; }
        const heading = /^(#{1,6})\s+(.*)$/.exec(line);
        if (heading) {
            html.push(`<h${heading[1].length}>${text(heading[2])}</h${heading[1].length}>`);
            i++;
        }
        else if (/^\s*---+\s*$/.test(line)) { html.push("<hr />"); i++; }
        else if (/^\s*\|/.test(line)) {
            const rows = [];
            while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
            const [head, , ...body] = rows;
            // The rulebook sheet centres its tables: fine for numbers, tiring to read for sentences.
            const wide = head.map((_, c) => body.some((r) => shown(r[c]).length > LONG_CELL));
            const cell = (tag) => (c, n) => `<${tag}${wide[n] ? ' style="text-align: left"' : ""}>${text(c)}</${tag}>`;
            html.push(`<table><thead><tr>${head.map(cell("th")).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map(cell("td")).join("")}</tr>`).join("")}</tbody></table>`);
        }
        else if (/^\s*(?:[-*]|\d+\.)\s/.test(line)) html.push(listAt(/^\s*/.exec(line)[0].length));
        else if (/^>/.test(line)) {
            const quote = [];
            while (i < lines.length && /^>/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
            html.push(`<blockquote>${markdownToHtml(quote.join("\n"), { link })}</blockquote>`);
        }
        else {
            const paragraph = [];
            while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|\s*\||\s*(?:[-*]|\d+\.)\s|\s*---+\s*$)/.test(lines[i])) paragraph.push(lines[i++].trim());
            html.push(`<p>${text(paragraph.join(" "))}</p>`);
        }
    }
    return html.join("\n");
}

export { markdownToHtml };
