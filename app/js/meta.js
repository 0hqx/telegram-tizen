/* TMDB metadata. Needs `var TMDB_KEY = "<v3 key>";` in js/sites.local.js; without it nothing is requested. */
var Meta = (function () {
    "use strict";
    var API = "https://api.themoviedb.org/3/", IMG = "https://image.tmdb.org/t/p/", KEY = "tg.tmdb.v4", MAX = 200, WEEK = 6048e5;
    var cache = {}, waiting = {}, queue = [], busy = 0;
    try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    function query(it) {
        var e = Episodes.of(it);
        if (e) { return { type: "tv", q: e.show, year: e.year }; }
        var t = String(it.title), f = String(it.fileName || "");
        if (!/\b(19|20)\d\d\b/.test(t) && /\b(19|20)\d\d\b/.test(f)) { t = f; }
        t = t.split("\n")[0].replace(/\.(mkv|mp4|m4v|webm|mov|avi|ts)$/i, "").replace(/@\w+/g, " ").replace(/[._]+/g, " ");
        var y = /^(.+)[\s\[(]((?:19|20)\d\d)\b/.exec(t);
        if (y) { t = y[1]; }
        var cut = t.replace(/[\[(]?\b(480p|720p|1080p|2160p|4k|web-?dl|webrip|bluray|hdrip|x26[45]|hevc)\b.*$/i, "").replace(/[\s\[(\-]+$/, "").trim();
        return { type: "movie", q: cut || t.trim(), year: (it.info && it.info.year) || (y ? y[2] : "") };
    }
    function id(q) { return q.type + "|" + q.q.toLowerCase() + "|" + q.year + "|" + I18n.lang; }
    function get(path, params) {
        var url = API + path + "?api_key=" + TMDB_KEY + "&language=" + ({ zh: "zh-CN", pt: "pt-BR", es: "es-MX" }[I18n.lang] || "en-US") + params;
        return fetch(url).then(function (r) { if (!r.ok) { throw new Error("TMDB " + r.status); } return r.json(); });
    }
    function norm(s) { return String(s || "").toLowerCase().replace(/&/g, "and").replace(/[\s!-\/:-@\[-`{-~]+/g, " ").trim(); }
    /* Only the same title, or most of its words with the same year: a wrong poster is worse than none. */
    function pick(list, q) {
        var want = norm(q.q), words = want.split(" ");
        function year(r) { return String(r.release_date || r.first_air_date || "").slice(0, 4); }
        function exact(r) { return norm(r.title || r.name) === want || norm(r.original_title || r.original_name) === want; }
        function close(r) {
            var have = norm(r.title || r.name).split(" ");
            return q.year && year(r) === String(q.year) && words.filter(function (w) { return have.indexOf(w) >= 0; }).length >= Math.max(words.length, have.length) * 0.6;
        }
        return list.filter(function (r) { return exact(r) && year(r) === String(q.year); })[0] || list.filter(exact)[0] || list.filter(close)[0];
    }
    function search(q, year) {
        return get("search/" + q.type, "&query=" + encodeURIComponent(q.q) + (year ? (q.type === "tv" ? "&first_air_date_year=" : "&year=") + year : "")).then(function (s) {
            var hit = pick(s.results || [], q);
            return hit || !year ? hit : search(q, "");
        });
    }
    function load(q) {
        return search(q, q.year).then(function (hit) {
            if (!hit) { return { none: true }; }
            return get(q.type + "/" + hit.id, "&append_to_response=credits").then(function (d) {
                return {
                    id: d.id, type: q.type, runtime: d.runtime || 0,
                    director: (((d.credits && d.credits.crew) || []).filter(function (c) { return c.job === "Director"; })[0] || {}).name || "",
                    title: d.title || d.name, year: String(d.release_date || d.first_air_date || "").slice(0, 4),
                    overview: String(d.overview || "").slice(0, 600), rating: d.vote_count ? d.vote_average.toFixed(1) : "",
                    genres: (d.genres || []).slice(0, 3).map(function (g) { return g.name; }),
                    cast: ((d.credits && d.credits.cast) || []).slice(0, 8).map(function (c) { return c.name; }),
                    poster: d.poster_path ? IMG + "w342" + d.poster_path : "",
                    backdrop: d.backdrop_path ? IMG + "w1280" + d.backdrop_path : ""
                };
            });
        });
    }
    function save() {
        var keys = Object.keys(cache).sort(function (a, b) { return cache[a].at - cache[b].at; });
        keys.slice(0, Math.max(0, keys.length - MAX)).forEach(function (k) { delete cache[k]; });
        try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {}
    }
    function pump() {
        while (busy < 2 && queue.length) {
            (function (q) {
                var k = id(q);
                busy++;
                load(q).then(function (m) {
                    m.at = Date.now(); cache[k] = m; save();
                    waiting[k].forEach(function (f) { f(); });
                }).catch(function (e) { Log.report("meta", String(e.message).slice(0, 40)); }).then(function () { delete waiting[k]; busy--; pump(); });
            })(queue.shift());
        }
    }
    var seasons = {};
    return {
        season: function (tv, n, done) {
            var k = tv + "|" + n + "|" + I18n.lang;
            if (seasons[k]) { done(seasons[k]); return; }
            get("tv/" + tv + "/season/" + n, "").then(function (d) {
                var out = {};
                (d.episodes || []).forEach(function (e) {
                    out[e.episode_number] = { name: e.name, overview: e.overview, still: e.still_path ? IMG + "w300" + e.still_path : "" };
                });
                seasons[k] = out; done(out);
            }).catch(function (e) { Log.report("meta", String(e.message).slice(0, 40)); });
        },
        key: function (it) { var q = query(it); return q.type + "|" + q.q.toLowerCase() + "|" + (q.type === "movie" ? q.year : ""); },
        name: function (it) { return query(it).q; },
        peek: function (it) { var m = cache[id(query(it))]; return m && !m.none ? m : null; },
        want: function (it, done) {
            if (typeof TMDB_KEY === "undefined" || !TMDB_KEY) { return; }
            var q = query(it), k = id(q), m = cache[k];
            if (m && !(m.none && Date.now() - m.at > WEEK)) { return; }
            if (waiting[k]) { return; }
            waiting[k] = [done]; queue.push(q); pump();
        }
    };
})();
