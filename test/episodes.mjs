import assert from "node:assert";
import { createRequire } from "node:module";
const E = createRequire(import.meta.url)("../app/js/episodes.js");
for (const [name, want] of [
    ["Dark.S01E01.1080p.mkv", [1, 1, 1]], ["Dark S1E01", [1, 1, 1]], ["Dark S1E2", [1, 2, 2]],
    ["Dark S01 [E07 12]", [1, 7, 12]], ["Dark E01 04", [1, 1, 4]], ["Dark.S03.E01.04.mkv", [3, 1, 4]],
    ["Dark S02E01-E03", [2, 1, 3]], ["Dark.S01E01.5.1.mkv", [1, 1, 1]], ["Dark S01E02 720p", [1, 2, 2]], ["Dark S01E02 10 bit", [1, 2, 2]], ["Dark 1x02", [1, 2, 2]], ["Dark Season 2 Episode 5", [2, 5, 5]], ["Dark - 05 [1080p]", [1, 5, 5]], ["@chan Dark_S01E03_WEB-DL", [1, 3, 3]], ["Dark (2017) S01E01E02", [1, 1, 2]], ["Dark [S01E04]", [1, 4, 4]]
]) {
    const e = E.parse(name);
    assert.deepStrictEqual([e.season, e.from, e.to], want, name);
    assert.strictEqual(e.show, "Dark", name);
}
assert.strictEqual(E.parse("The Movie 2001 1080p"), null);
console.log("ok");
for (const [n, ...want] of [["The Frog (2024) S01E01 1080p 10Bit NF WEBRip x265 HEVC [.mkv", "The Frog", 1, 1, 1], ["Black Knight (2023) S01 EP01-03 1080p 10bit x265 NF WEB-.mkv", "Black Knight", 1, 1, 3], ["Sweet.Home.2024.S03.E01.04.COMBINED.NF.WEBRip.1080p.10bit.HEVC.x265.mkv", "Sweet Home", 3, 1, 4], ["Sweet.Home.S01E01.1080p.10bit.NF.WEBRip.Hindi.English.AAC.5..mkv", "Sweet Home", 1, 1, 1], ["Taxi.Driver.S03E16.1080p.VIU.WEB.DL.AAC2.0.H.264.DaddyCooL.mkv", "Taxi Driver", 3, 16, 16]]) {
    const e = E.parse(n);
    assert.deepStrictEqual([e.show, e.season, e.from, e.to], want, n);
}
console.log("file names ok");
