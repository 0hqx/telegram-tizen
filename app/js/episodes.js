/* File name / caption -> show, season, episode range. */
var Episodes = (function () {
    "use strict";
    var NOISE = /\b(\d{3,4}[pi]|4k|(8|10|12)[ -]?bit|[257]\.[01]|[hx][ .]?26[45]|hevc|avc|aac[ .]?\d?\.?\d?|ddp?[ .]?\+?\d?\.?\d?|web[ .-]?(dl|rip)|blu[ .-]?ray|b[rd]rip|hdrip|hdtv|amzn|nf|esubs?|dual[ .-]audio|multi[ .-]audio|hindi|english)\b/ig;
    var END = "(?=[\\s.\\-]*(?:\\]|\\)|$|combined\\b|complete\\b))";
    /* a range: -E04, E04, or (only before the end or a bracket) " 04" / ".04" */
    var TAIL = "(?:(?:-e?|\\s?-\\s?e|\\s?e)(\\d{1,3})(?![a-z0-9])|[ .](?:e)?(\\d{2,3})" + END + ")?";
    var NUM = "(\\d{1,3})(?![0-9a-df-z])";
    var RULES = [
        { re: new RegExp("\\bs(\\d{1,2})[ ._-]*[\\[(]?\\s*e(?:p(?:isode)?)?[ .]?" + NUM + TAIL, "i"), s: 1, a: 2 },
        { re: new RegExp("\\bseason[ .]?(\\d{1,2})\\W{0,4}(?:episode|ep|e)[ .]?" + NUM + TAIL, "i"), s: 1, a: 2 },
        { re: new RegExp("\\b(\\d{1,2})x(\\d{2,3})(?![a-z0-9])" + TAIL, "i"), s: 1, a: 2 },
        { re: new RegExp("\\b(?:episode|ep|e)[ .]?" + NUM + TAIL, "i"), a: 1 },
        { re: new RegExp("\\s-\\s(\\d{2,3})(?:v\\d)?(?=\\s*(?:\\[|\\(|$))"), a: 1, anime: true }
    ];
    function tidy(s) {
        return String(s || "").replace(/\.(mkv|mp4|m4v|webm|mov|avi|ts|m2ts)$/i, "").replace(/@\w+|(https?:\/\/|www\.)\S+/ig, " ")
            .replace(/_+/g, " ").replace(NOISE, " ").replace(/[\[(]\s*[\])]/g, " ").replace(/\s+/g, " ").trim();
    }
    function clean(s) {
        return s.replace(/\[[^\]]*\]|【[^】]*】/g, " ").replace(/\./g, " ").replace(/\bseason ?\d{1,2}\b/ig, " ")
            .replace(/[\s\-–:|(\[]+$/, "").replace(/^[\s\-–|:\])]+/, "").replace(/\s+/g, " ").trim();
    }
    function split(show) {
        var y = /^(.+?)\s*\(?\b((?:19|20)\d\d)\)?$/.exec(show);
        return y ? { show: y[1].trim(), year: y[2] } : { show: show, year: "" };
    }
    function parse(name) {
        var s = tidy(name), i, r, m, a, b, se, n;
        for (i = 0; i < RULES.length; i++) {
            r = RULES[i]; m = r.re.exec(s);
            if (!m) { continue; }
            se = /\bseason[ .]?(\d{1,2})\b/i.exec(s);
            a = +m[r.a]; b = +(m[r.a + 1] || m[r.a + 2] || 0);
            n = split(clean(s.slice(0, m.index)));
            return { show: n.show, year: n.year, season: r.s ? +m[r.s] : se ? +se[1] : 1, from: a, to: b > a && b - a <= 30 ? b : a };
        }
        return null;
    }
    function of(it) {
        var a = parse(it.fileName), b = parse(it.title), e = a || b, se, n;
        if (!e) { return null; }
        if (!e.show && b && b.show) { e.show = b.show; e.year = b.year; }
        if (!e.show && !b) {      /* the file is just "E05", the caption names the show */
            se = /\bseason[ .]?(\d{1,2})\b/i.exec(it.title);
            n = split(clean(tidy(String(it.title).split("\n")[0])));
            e.show = n.show; e.year = n.year;
            if (se) { e.season = +se[1]; }
        }
        return e.show ? e : null;
    }
    function key(e) { return e.show.toLowerCase().replace(/&/g, "and").replace(/['’]/g, "").replace(/[\s!-\/:-@\[-`{-~]+/g, " ").trim(); }
    function label(e) { return "S" + e.season + " E" + e.from + (e.to > e.from ? "–" + e.to : ""); }
    return { parse: parse, of: of, key: key, label: label };
})();
if (typeof module !== "undefined") { module.exports = Episodes; }
