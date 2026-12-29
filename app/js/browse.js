/* Rows with a hero. Only visible rows and cards are in the DOM; movement is transform-only. */
var Browse = (function () {
    "use strict";
    var STEP = 264, SHOWN = 8, el, opts, rows = [], row = 0, cols = {}, hero = "", timer = 0, focused = true;
    function build(items) {
        var groups = {}, order = [], seen = {}, titles = [], shows = {};
        function add(name, it) { if (!groups[name]) { groups[name] = []; order.push(name); } groups[name].push(it); }
        var recent = items.slice().sort(function (a, b) { return (b.date || 0) - (a.date || 0); });
        items.filter(function (it) { var p = Store.getProgress(it.fileKey); return p && !p.done && p.t > 0; })
            .sort(function (a, b) { return Store.getProgress(b.fileKey).at - Store.getProgress(a.fileKey).at; })
            .forEach(function (it) { add(T("继续观看"), it); });
        recent.forEach(function (it) {
            var e = Episodes.of(it), k = e ? Episodes.key(e) : it.key;
            if (e) { (shows[k] = shows[k] || []).push({ it: it, n: e.season * 1000 + e.from, name: e.show }); }
            if (!seen[k]) { seen[k] = true; titles.push(it); }
        });
        titles.forEach(function (it) { add(T("最近添加"), it); });
        titles.forEach(function (it) { var m = Meta.peek(it); if (m) { m.genres.forEach(function (g) { add(g, it); }); } });
        Object.keys(shows).forEach(function (k) {
            if (shows[k].length < 2) { return; }
            shows[k].sort(function (a, b) { return a.n - b.n; }).forEach(function (x) { add(x.name, x.it); });
        });
        return order.map(function (n) { return { name: n, items: groups[n] }; });
    }
    function current() { var r = rows[row]; return r ? r.items[cols[r.name] || 0] : null; }
    function node(tag, cls, text) { var n = document.createElement(tag); n.className = cls; if (text) { n.textContent = text; } return n; }
    function card(it) {
        var m = Meta.peek(it), e = Episodes.of(it), p = Store.getProgress(it.fileKey), c = node("div", "bc");
        var url = (m && m.poster) || opts.thumb(it);
        if (url) { var i = node("img", m && m.poster ? "" : "fit"); i.src = url; c.appendChild(i); }
        if (!(m && m.poster)) { c.appendChild(node("span", "bn", it.title)); }
        if (e) { c.appendChild(node("span", "be", Episodes.label(e))); }
        if (p && !p.done && p.t > 0 && p.d) { var bar = node("b", ""); bar.style.width = Math.min(100, p.t / p.d * 100) + "%"; c.appendChild(bar); }
        return c;
    }
    function drawHero() {
        var it = current(), m = it && Meta.peek(it), e = it && Episodes.of(it);
        var sig = it ? it.key + (m ? m.at : "") : "";
        if (sig === hero) { return; }
        hero = sig;
        el.querySelector(".bh-art").style.backgroundImage = m && m.backdrop ? "url(" + m.backdrop + ")" : "none";
        el.querySelector("h1").textContent = it ? (m && m.title) || it.title : "";
        el.querySelector(".bh-meta").textContent = m ? [m.year, m.rating && "★ " + m.rating, e && Episodes.label(e), m.genres.join(", ")].filter(Boolean).join("   ") : e ? Episodes.label(e) : "";
        el.querySelector("p").textContent = m ? m.overview : "";
        el.querySelector(".bh-cast").textContent = m ? m.cast.join(", ") : "";
    }
    function paint() {
        var box = el.querySelector(".br"), keep = {};
        rows.slice(row, row + 2).forEach(function (r, offset) {
            var sec = box.querySelector("[data-row=\"" + CSS.escape(r.name) + "\"]");
            if (!sec) {
                sec = node("section", "");
                sec.setAttribute("data-row", r.name);
                sec.appendChild(node("h2", "", r.name));
                sec.appendChild(node("div", "bt"));
                sec.nodes = {};
                box.appendChild(sec);
            }
            keep[r.name] = true;
            sec.style.transform = "translate3d(0," + offset * 440 + "px,0)";
            var col = Math.min(cols[r.name] || 0, r.items.length - 1), from = Math.max(0, col - 2), track = sec.lastChild, live = {};
            cols[r.name] = col;
            r.items.slice(from, from + SHOWN + 2).forEach(function (it, i) {
                var n = sec.nodes[it.key];
                if (!n) { n = sec.nodes[it.key] = card(it); track.appendChild(n); }
                n.style.left = (from + i) * STEP + "px";
                n.classList.toggle("on", focused && !offset && from + i === col);
                live[it.key] = true;
                opts.want(it);
                Meta.want(it, refresh);
            });
            Object.keys(sec.nodes).forEach(function (k) { if (!live[k]) { track.removeChild(sec.nodes[k]); delete sec.nodes[k]; } });
            track.style.transform = "translate3d(" + -Math.max(0, col - 1) * STEP + "px,0,0)";
        });
        [].slice.call(box.children).forEach(function (s) { if (!keep[s.getAttribute("data-row")]) { box.removeChild(s); } });
        clearTimeout(timer);
        timer = setTimeout(drawHero, 150);
    }
    function sync(items) {
        var name = rows[row] && rows[row].name, it = current();
        rows = build(items);
        var i = rows.map(function (r) { return r.name; }).indexOf(name);
        row = i >= 0 ? i : Math.max(0, Math.min(row, rows.length - 1));
        var c = it && rows[row] ? rows[row].items.indexOf(it) : -1;
        if (c >= 0) { cols[name] = c; }
        el.querySelector(".br").textContent = "";
        hero = "";
        paint();
    }
    var pending = 0, last = [];
    function refresh() { clearTimeout(pending); pending = setTimeout(function () { sync(last); }, 400); }
    return {
        init: function (root, o) { el = root; opts = o; el.innerHTML = "<div class='bh-art'></div><div class='bh'><h1></h1><div class='bh-meta'></div><p></p><div class='bh-cast'></div></div><div class='br'></div>"; },
        sync: function (items, on) { focused = on; last = items; sync(items); },
        refresh: refresh,
        current: current,
        atEnd: function () { return row >= rows.length - 2; },
        move: function (key) {
            var r = rows[row];
            if (!r) { return key !== 37; }
            var c = cols[r.name] || 0;
            if (key === 37) { if (!c) { return false; } cols[r.name] = c - 1; }
            else if (key === 39) { cols[r.name] = Math.min(r.items.length - 1, c + 1); }
            else { row = Math.max(0, Math.min(rows.length - 1, row + (key === 40 ? 1 : -1))); }
            paint();
            return true;
        }
    };
})();
