/* Rows with a hero. Only visible rows and cards are in the DOM; movement is transform-only. */
var Browse = (function () {
    "use strict";
    var STEP = 264, SHOWN = 8, COLS = 6, el, opts, rows = [], row = 0, cols = {}, focused = true;
    /* One poster per movie or show; a show is opened on its earliest loaded episode. */
    function build(items) {
        var reps = {}, order = [], going = [], seen = {}, out = [], i;
        function rank(it) { var e = Episodes.of(it); return e ? e.season * 1000 + e.from : 0; }
        items.forEach(function (it) {
            var k = Meta.key(it);
            if (!reps[k]) { reps[k] = it; order.push(k); } else if (rank(it) < rank(reps[k])) { reps[k] = it; }
        });
        items.filter(function (it) { var p = Store.getProgress(it.fileKey); return p && !p.done && p.t > 0; })
            .sort(function (a, b) { return Store.getProgress(b.fileKey).at - Store.getProgress(a.fileKey).at; })
            .forEach(function (it) { var k = Meta.key(it); if (!seen[k]) { seen[k] = true; going.push(it); } });
        if (going.length) { out.push({ name: "going", title: T("继续观看"), items: going }); }
        var all = order.map(function (k) { return reps[k]; });
        for (i = 0; i < all.length; i += COLS) { out.push({ name: "all" + i, title: i ? "" : "Movies & Series", grid: true, items: all.slice(i, i + COLS) }); }
        return out;
    }
    function current() { var r = rows[row]; return r ? r.items[cols[r.name] || 0] : null; }
    function node(tag, cls, text) { var n = document.createElement(tag); n.className = cls; if (text) { n.textContent = text; } return n; }
    function card(it) {
        var m = Meta.peek(it), e = Episodes.of(it), p = Store.getProgress(it.fileKey), c = node("div", "bc");
        var url = (m && m.poster) || opts.thumb(it);
        if (url) { var i = node("img", m && m.poster ? "" : "fit"); i.src = url; c.appendChild(i); }
        var info = node("div", "bi");
        info.appendChild(node("div", "bn", (m && m.title) || (e ? e.show : Meta.name(it))));
        if (m && m.rating) { info.appendChild(node("div", "br8", "★ " + m.rating)); }
        c.appendChild(info);
        if (p && !p.done && p.t > 0 && p.d) { var bar = node("b", ""); bar.style.width = Math.min(100, p.t / p.d * 100) + "%"; c.appendChild(bar); }
        return c;
    }
    function paint() {
        var box = el.querySelector(".br"), keep = {};
        rows.slice(row, row + 2).forEach(function (r, offset) {
            var sec = box.querySelector("[data-row=\"" + CSS.escape(r.name) + "\"]");
            if (!sec) {
                sec = node("section", "");
                sec.setAttribute("data-row", r.name);
                sec.appendChild(node("h2", "", r.title));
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
            track.style.transform = "translate3d(" + -(r.grid ? 0 : Math.max(0, col - 1)) * STEP + "px,0,0)";
        });
        [].slice.call(box.children).forEach(function (s) { if (!keep[s.getAttribute("data-row")]) { box.removeChild(s); } });
        el.querySelector("h1").textContent = opts.title();
    }
    function sync(items) {
        var name = rows[row] && rows[row].name, it = current();
        rows = build(items);
        var i = rows.map(function (r) { return r.name; }).indexOf(name);
        row = i >= 0 ? i : Math.max(0, Math.min(row, rows.length - 1));
        var c = it && rows[row] ? rows[row].items.indexOf(it) : -1;
        if (c >= 0) { cols[name] = c; }
        el.querySelector(".br").textContent = "";
        paint();
    }
    var pending = 0, last = [];
    function refresh() { clearTimeout(pending); pending = setTimeout(function () { sync(last); }, 400); }
    return {
        init: function (root, o) { el = root; opts = o; el.innerHTML = "<h1 class='bsrc'></h1><div class='br'></div>"; },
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
            else {
                row = Math.max(0, Math.min(rows.length - 1, row + (key === 40 ? 1 : -1)));
                if (r.grid && rows[row].grid) { cols[rows[row].name] = Math.min(c, rows[row].items.length - 1); }
            }
            paint();
            return true;
        }
    };
})();
