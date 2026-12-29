/* Title page: poster, synopsis, cast, seasons and episodes. ES5 for old TVs. */
var Detail = (function () {
    "use strict";
    var o, el, it = null, season = 1, zone = 0, idx = 0, eps = null, pages = 0;
    function h(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
    function show(x) { var e = Episodes.of(x); return e ? Episodes.key(e) : null; }
    function isMovie() { return !Episodes.of(it); }
    function all() {
        var k = Meta.key(it);
        return o.items().filter(function (x) { return Meta.key(x) === k; })
            .map(function (x) { return { it: x, e: Episodes.of(x) }; })
            .sort(function (a, b) { return a.e ? a.e.season - b.e.season || a.e.from - b.e.from : (b.it.size || 0) - (a.it.size || 0); });
    }
    function seasons() { var s = []; all().forEach(function (x) { if (x.e && s.indexOf(x.e.season) < 0) { s.push(x.e.season); } }); return s; }
    function list() { return all().filter(function (x) { return !x.e || x.e.season === season; }); }
    function tag(x) { return x.e ? Episodes.label(x.e) : ""; }
    function info(x) {
        if (!x.e) { return { name: x.it.fileName || x.it.title, text: x.it.size ? (x.it.size / 1073741824).toFixed(2) + " GB" : "", still: o.thumb(x.it) || "" }; }
        var found = [], n;
        for (n = x.e.from; eps && n <= x.e.to; n++) { if (eps[n]) { found.push(eps[n]); } }
        return {
            name: found.map(function (f) { return f.name; }).join(" / ") || x.it.title,
            text: found.length ? found[0].overview : "",
            still: (found.length && found[0].still) || o.thumb(x.it) || ""
        };
    }
    function resume(l) {
        var x = l.length ? l[Math.min(idx, l.length - 1)].it : it, p = Store.getProgress(x.fileKey);
        return p && !p.done && p.t > 0 ? "Resume" : "Play";
    }
    function draw() {
        if (!it) { return; }
        var m = Meta.peek(it), l = list(), art = m && m.backdrop;
        var out = "<div class='dt-art' style=\"background-image:" + (art ? "url(" + h(art) + ")" : "none") + "\"></div><div class='dt-in'>" +
            (m && m.poster ? "<img class='dt-poster' src='" + h(m.poster) + "'>" : "") +
            "<div class='dt-head'><h1>" + h((m && m.title) || (Episodes.of(it) || {}).show || Meta.name(it)) + "</h1><div class='dt-sub'>" +
            h(m ? [m.year, m.rating && "★ " + m.rating, m.type === "movie" && m.runtime && Math.floor(m.runtime / 60) + "h " + m.runtime % 60 + "m", m.genres.join(", ")].filter(Boolean).join("   ") : "") +
            "</div><p>" + h(m ? m.overview : "") + "</p><div class='dt-sub'>" + h(m && m.cast.length ? "Cast: " + m.cast.join(", ") : "") + (m && m.type === "movie" && m.director ? "<br>Director: " + h(m.director) : "") +
            "</div><span class='dt-btn" + (zone === 0 ? " on" : "") + "'>▶ " + resume(l) + (l.length && !isMovie() ? " " + h(tag(l[Math.min(idx, l.length - 1)])) : "") + "</span></div>";
        if (l.length && (!isMovie() || l.length > 1)) {
            out += "<div class='dt-tabs'>" + seasons().map(function (s) {
                return "<span class='dt-tab" + (s === season ? " cur" : "") + (zone === 1 && s === season ? " on" : "") + "'>Season " + s + "</span>";
            }).join("") + "</div><div class='dt-list'>";
            l.slice(Math.max(0, idx - 1), idx + 3).forEach(function (x) {
                var d = info(x);
                out += "<div class='dt-ep" + (zone === 2 && l[idx] === undefined ? "" : zone === 2 && l[idx].it === x.it ? " on" : "") + "'>" +
                    (d.still ? "<img src='" + h(d.still) + "'>" : "<i></i>") + "<b>" + h((tag(x) + "  " + d.name).trim()) + "</b><p>" + h(d.text) + "</p></div>";
            });
            out += "</div>";
        }
        el.innerHTML = out + "</div>";
    }
    function load() {
        var m = Meta.peek(it), x = it, s = season;
        eps = null;
        list().forEach(function (y) { o.want(y.it); });
        if (m && m.type === "tv") { Meta.season(m.id, s, function (r) { if (it === x && season === s) { eps = r; draw(); } }); }
    }
    function more() {
        var x = it;
        if (!show(x) || pages >= 5 || !o.hasMore()) { return; }
        pages++;
        o.more().then(function () { if (it === x) { load(); draw(); more(); } });
    }
    function open(x) {
        var e = Episodes.of(x);
        it = x; season = e ? e.season : 1; zone = 0; pages = 0;
        idx = Math.max(0, list().map(function (y) { return y.it; }).indexOf(x));
        el.className = "";
        Meta.want(x, function () { if (it === x) { load(); draw(); } });
        load(); draw(); more();
    }
    function close() { it = null; el.className = "hide"; }
    function key(k) {
        var l = list(), s = seasons(), i;
        if (k === 10009) { close(); return; }
        if (k === 13 || k === 415) { if (zone !== 1) { o.play(l.length ? l[idx].it : it); } return; }
        if (!l.length || (isMovie() && l.length < 2)) { return; }
        if (isMovie() && k === 40 && zone === 0) { zone = 2; }
        else if (isMovie() && k === 38 && zone === 2 && idx === 0) { zone = 0; }
        else if (k === 40) { if (zone < 2) { zone++; } else { idx = Math.min(l.length - 1, idx + 1); } }
        else if (k === 38) { if (zone === 2 && idx > 0) { idx--; } else if (zone > 0) { zone--; } }
        else if (zone === 1 && (k === 37 || k === 39)) {
            i = s.indexOf(season) + (k === 39 ? 1 : -1);
            if (s[i] === undefined) { return; }
            season = s[i]; idx = 0; load();
        } else { return; }
        draw();
    }
    return {
        init: function (root, opts) { el = root; o = opts; },
        open: open, close: close, key: key, isOpen: function () { return !!it; }, redraw: draw
    };
})();
