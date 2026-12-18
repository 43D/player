import { recommend } from "../src/services/recommendations.ts";
import { evictionPlan, MiB, summarizeDownloads } from "../src/services/database/downloadPolicy.ts";
import { matchAnime } from "../src/services/infra/Jikan/match.ts";
import { storageKey } from "../src/services/database/storageErrors.ts";
import { matches } from "../src/services/filters.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { catalog, getMessages, seasonText, setLanguage, songTypeText } from "../src/i18n/index.ts";
import { coverUrl, importPlan, serializeBackup, parseBackup } from "../src/services/database/backup.ts";
import { fileName, mediaSources, offlineAudioURL, secondToTimer } from "../src/services/mediaSources.ts";
import UniqueNumberList from "../src/services/queue/UniqueNumberList.ts";
import { recapCSV, previousDates, countPlays, entityRanking, formatTime, localDay, recapGroups, recapRange, recapRows, sortRecap, topTen } from "../src/services/recap.ts";
import { filters, languages, readConfig } from "../src/services/settings.ts";

test("the automatic download limit defaults to 500 MiB and persists positive whole MiB", () => {
    for (const automaticLimitMiB of [null, 0, -5, 1.5, "10", Number.MAX_SAFE_INTEGER]) {
        assert.equal(readConfig(JSON.stringify({ automaticLimitMiB }), null).automaticLimitMiB, 500);
    }
    assert.equal(readConfig('{"automaticLimitMiB":2048}', null).automaticLimitMiB, 2048);
});

test("automatic limits never count protected downloads and evict oldest audio first", () => {
    const usage = summarizeDownloads([[900 * MiB, 1], [200 * MiB, 2], [140 * MiB, 3], [80 * MiB, 4]], [4, 2, 3]);
    assert.equal(usage.manualBytes, 900 * MiB);
    assert.equal(usage.automaticBytes, 420 * MiB);
    assert.deepEqual(evictionPlan(usage, 500 * MiB, 80 * MiB), []);
    assert.deepEqual(evictionPlan(usage, 500 * MiB, 160 * MiB), [4]);
    assert.deepEqual(evictionPlan(usage, 500 * MiB, 161 * MiB), [4, 2]);
    assert.deepEqual(evictionPlan(usage, 140 * MiB), [4, 2]);
    assert.deepEqual(evictionPlan(usage, Infinity, 0, 100 * MiB), [4, 2]);
    assert.throws(() => evictionPlan(usage, Infinity, 0, 421 * MiB), { name: "QuotaExceededError" });
});

test("migrate the three legacy servers and qualities, preserving zero volume", () => {
    for (const [server, streaming, host, quality] of [
        ["NA1", 0, "ANW", "AQ"], ["NA2", "480", "ANE", "MQ"], ["EU1", 720, "EU1", "HQ"],
    ]) {
        const config = readConfig(null, JSON.stringify({ server, streaming, volume: 0, theme: "light", loop: true }));
        assert.equal(config.server, host);
        assert.equal(config.stremingQuality, quality);
        assert.equal(config.volume, 0);
        assert.equal(config.theme, "light");
        assert.equal(config.loop, true);
    }
});

test("current preferences override legacy values and damaged JSON falls back safely", () => {
    const old = JSON.stringify({ volume: 0.32, theme: "light", loop: true, server: "NA1" });
    const current = { volume: 0, theme: "system", loop: false, server: "EU1", autoplay: true };
    const config = readConfig(JSON.stringify(current), old);
    for (const [key, value] of Object.entries(current)) assert.equal(config[key], value);
    assert.equal(readConfig("{", old).volume, 32);
    assert.deepEqual(readConfig("[]", "bad JSON"), readConfig(null, null));
    assert.equal(readConfig('{"volume":200}', null).volume, 100);
});

test("missing 480p tries 720p on each server before audio, ignoring the original host", () => {
    const sources = mediaSources({ audio: "old/path/a.mp3", MQ: null, HQ: "https://old.test/v.webm?t=3" }, "MQ", "EU1", "localhost");
    assert.deepEqual(sources.map(s => s.quality), ["HQ", "HQ", "HQ", "AQ", "AQ", "AQ"]);
    assert.deepEqual(sources.slice(0, 3).map(s => s.server), ["EU1", "ANE", "ANW"]);
    assert.equal(sources[0].url, "https://eudist.animemusicquiz.com/v.webm");
    assert.equal(sources[0].video, true);
    assert.equal(sources[3].video, false);
});

test("reject unavailable media and deduplicate identical URLs on Discord", () => {
    for (const value of [null, undefined, 1, "", "null", "/undefined", "invalid_asp", "file.js"]) {
        assert.equal(fileName(value), undefined);
    }
    const sources = mediaSources({ audio: null, MQ: "v.webm", HQ: "v.webm" }, "AQ", "ANW", "asp.discordsays.com");
    assert.deepEqual(sources.map(s => s.url), ["american", "american2", "europe"].map(host =>
        "https://asp.discordsays.com/" + host + "/v.webm"));
    assert.deepEqual(mediaSources({ audio: null, MQ: null, HQ: null }, "HQ", "ANE", "localhost"), []);
});

test("offline downloads require a separate audio file and never fall back to video", () => {
    const track = { MQ: "video.webm", HQ: "video.mp4" };
    for (const audio of [null, "", "broken", "video.webm", "video.mp4"]) {
        assert.equal(offlineAudioURL({ ...track, audio }, "EU1", "localhost"), undefined);
    }
    const song = { ...track, audio: "old/path/music.mp3?a=1" };
    assert.equal(offlineAudioURL(song, "EU1", "localhost"), "https://eudist.animemusicquiz.com/music.mp3");
    assert.equal(offlineAudioURL(song, "ANW", "asp.discordsays.com"), "https://asp.discordsays.com/american/music.mp3");
});

test("the playback clock handles missing durations, fractions and negative time", () => {
    for (const seconds of [0, NaN, Infinity, -3]) assert.equal(secondToTimer(seconds), "00:00");
    assert.equal(secondToTimer(65.9), "01:05");
});

test("restoring and playing next retain order and remove duplicates", () => {
    const queue = new UniqueNumberList();
    queue.restore([26, 25, 27, 26, 0, -1, NaN], 25);
    assert.deepEqual(queue.list, [26, 25, 27]);
    const saved = queue.list;
    queue.add(26, true);
    queue.add(25, true);
    queue.add(27);
    queue.add(-2);
    assert.deepEqual(queue.list, [25, 26, 27]);
    assert.deepEqual(saved, [26, 25, 27]);
    assert.equal(queue.current, 25);
});

test("queue boundaries respect loop, removal and clearing", () => {
    const queue = new UniqueNumberList();
    queue.restore([26, 25, 27], 90);
    assert.equal(queue.step(-1, false), false);
    assert.equal(queue.current, 26);
    assert.equal(queue.step(-1, true), true);
    assert.equal(queue.current, 27);
    assert.equal(queue.step(1, false), false);
    queue.remove(27);
    assert.equal(queue.current, 25);
    queue.remove(25);
    assert.equal(queue.step(1, true), true);
    assert.equal(queue.current, 26);
    queue.remove(26);
    assert.equal(queue.current, undefined);
    queue.add(10);
    queue.restore([]);
    assert.equal(queue.step(1, true), false);
    assert.equal(queue.current, undefined);
});

test("shuffle retains the current track, including the first two positions", () => {
    const queue = new UniqueNumberList();
    for (const id of [1, 2, 3]) {
        queue.restore([1, 2, 3], id);
        const saved = queue.list;
        queue.shuffle();
        assert.equal(queue.current, id);
        assert.deepEqual(queue.list.toSorted(), [1, 2, 3]);
        assert.deepEqual(saved, [1, 2, 3]);
    }
});

const track = { annId: 13, annSongId: 25, songName: "Tank!", audio: "https://old.test/music/track.mp3" };
const playlist = { title: "Mix", songsCollections: [26, 25, 26], id: 99 };
const tracks = [track, { ...track, annSongId: 26 }];

test("legacy backups may omit a cover, duration and external IDs", () => {
    const data = parseBackup("\uFEFF" + JSON.stringify({ playlist, songs: tracks }));
    assert.deepEqual(data.playlist, { title: "Mix", songsCollections: [26, 25], thumbnail: "" });
    assert.deepEqual(data.songs.map(song => song.annSongId), [26, 25]);
    assert.equal(data.songs[0].audio, "track.mp3");
    assert.equal(data.songs[0].linked_ids.myanimelist, null);
    assert.equal(data.songs[0].songLength, 0);
});

test("new backups retain optional credits, member names and metadata", () => {
    const details = {
        amqSongId: 1, songDifficulty: 0, isRebroadcast: false, songComposer: "Yoko Kanno",
        songArranger: "Arranger", animeCategory: "TV", songCategory: "Standard",
        artists: [{ id: 2, names: ["Group"], members: [{ id: 3, names: ["Member"], members: [] }] }],
    };
    const data = parseBackup(JSON.stringify({ playlist: { title: "Mix" }, songs: [{ ...track, ...details }] }));
    for (const [key, value] of Object.entries(details)) assert.deepEqual(data.songs[0][key], value);
});

test("malformed or incomplete backups are rejected before import", () => {
    assert.throws(() => parseBackup("{"));
    assert.throws(() => parseBackup(JSON.stringify({ playlist, songs: [track] })));
    for (const invalid of [{ annSongId: 0 }, { songName: " " }, { audio: "invalid_asp" }]) {
        assert.throws(() => parseBackup(JSON.stringify({ playlist: { title: "Mix" }, songs: [{ ...track, ...invalid }] })));
    }
    assert.throws(() => coverUrl("javascript:alert(1)"));
    assert.equal(coverUrl("  https://example.org/art.png "), "https://example.org/art.png");
});

test("conflicts create a distinct playlist, merge in order or replace the selected list", () => {
    const backup = { ...playlist, thumbnail: "https://example.org/new.png", songsCollections: [26, 25] };
    const local = { title: "mix ", thumbnail: "", id: 1, songsCollections: [27, 26] };
    const existing = [local, { ...local, id: 2, title: "Mix (2)" }];
    const created = importPlan(backup, existing, "create");
    assert.equal(created.title, "Mix (3)");
    assert.equal(created.id, undefined);
    assert.deepEqual(importPlan(backup, existing, "merge", 1), { ...local, songsCollections: [27, 26, 25] });
    assert.deepEqual(importPlan(backup, existing, "replace", 1), { ...backup, id: 1 });
    assert.throws(() => importPlan(backup, existing, "replace", 2));
    assert.deepEqual(local.songsCollections, [27, 26]);
});

test("settings restore the original page filters and validate each saved choice", () => {
    const defaults = readConfig(null, null);
    assert.equal(defaults.accent, "Green");
    assert.deepEqual(defaults.filters, {
        anime: "Type", season: "Anime Name", artist: "All", role: "All",
        search: "All", playlist: "All", recap: "Most played",
    });
    const filters = { anime: "Anime Name", artist: "Song Name", role: "Arranger", season: "All", recap: "Duration" };
    const saved = readConfig(JSON.stringify({ accent: "Violet", filters }), null);
    assert.equal(saved.accent, "Violet");
    assert.deepEqual(saved.filters, { ...defaults.filters, ...filters, anime: "Type" });
    assert.equal(readConfig('{"accent":"bad"}', null).accent, "Green");
});

test("the four local seasons partition the selected calendar year", () => {
    const year = recapRange("Year", 2025);
    assert.equal(year.label, "2025");
    let start = year.start;
    for (const [i, season] of ["Winter", "Spring", "Summer", "Fall"].entries()) {
        const range = recapRange(season, 2025);
        assert.equal(range.start, start);
        assert.equal(range.start, new Date(2025, 3 * i, 1).toISOString());
        assert.equal(range.label, season + " 2025");
        start = range.until;
    }
    assert.equal(start, year.until);
    assert.equal(localDay(new Date(start)), "2026-01-01");
});

test("a custom range includes the whole last local day and rejects invalid dates", () => {
    const range = recapRange("Custom", 0, "2024-02-29", "2024-02-29");
    assert.equal(range.start, new Date(2024, 1, 29).toISOString());
    assert.equal(range.until, new Date(2024, 2, 1).toISOString());
    assert.equal(recapRange("Custom", 0, "2025-02-29", "2025-03-02"), undefined);
    assert.equal(recapRange("Custom", 0, "2026-03-02", "2026-03-01"), undefined);
    assert.equal(recapRange("Custom", 2025, "", "2026-03-01"), undefined);
    assert.equal(recapRange("Year", 2), undefined);
});

test("recap counts plays by song and orders each playlist without repeating songs", () => {
    const events = [2, 1, 2, 2, 3, 1].map((id_rel, i) => ({ id_rel, date: new Date(2026, 0, i + 1).toISOString() }));
    const totals = countPlays(events.reverse());
    const songs = [
        { annSongId: 1, songName: "Bravo", animeENName: "Zulu", songLength: 60 },
        { annSongId: 2, songName: "Charlie", animeENName: "Alpha", songLength: 30 },
        { annSongId: 3, songName: "Alpha", animeJPName: "Delta", songLength: 100 },
    ];
    const rows = recapRows(songs, totals);
    assert.deepEqual(rows.map(row => row.count), [2, 3, 1]);
    assert.deepEqual(rows.map(row => row.seconds), [120, 90, 100]);
    for (const [order, expected] of [
        ["Most played", [2, 1, 3]], ["Anime", [2, 3, 1]], ["Song name", [3, 1, 2]],
        ["Listening time", [1, 3, 2]], ["Duration", [3, 1, 2]], ["Last played", [1, 3, 2]],
    ]) {
        const ids = sortRecap(rows, order).map(row => row.song.annSongId);
        const planned = importPlan({ title: "Recap", thumbnail: "", songsCollections: ids }, [], "create");
        assert.deepEqual(planned.songsCollections, expected);
        assert.deepEqual(sortRecap(rows, order, true).map(row => row.song.annSongId), expected.toReversed());
    }
    assert.deepEqual(rows.map(row => row.song.annSongId), [1, 2, 3]);
});

test("recap allows missing durations and breaks ties by song name", () => {
    const events = [1, 2].map(id_rel => ({ id_rel, date: "2025-02-10T00:00:00.000Z" }));
    const rows = recapRows([{ annSongId: 1, songName: "B" }, { annSongId: 2, songName: "A" }], countPlays(events));
    assert.deepEqual(sortRecap(rows, "Most played").map(row => row.song.annSongId), [2, 1]);
    assert.equal(rows[0].seconds, 0);
    assert.equal(formatTime(3660), "1h 1m");
    assert.deepEqual(sortRecap([], "Duration"), []);
});

test("the homepage shows at most ten available tracks in annual play order", () => {
    const songs = Array.from({ length: 12 }, (_, index) =>
        ({ annSongId: index + 1, songName: "Song " + (index + 1) }));
    const events = songs.flatMap(song => Array.from({ length: song.annSongId }, () =>
        ({ id_rel: song.annSongId, date: "2026-03-01T01:00:00.000Z" })));
    const rows = recapRows(songs, countPlays(events));
    const ids = list => topTen(list).map(row => row.song.annSongId);
    assert.deepEqual(ids(rows), [12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    assert.deepEqual(ids(rows.slice(0, 2)), [2, 1]);
    assert.deepEqual(ids([]), []);
    assert.equal(rows.length, 12);
    assert.equal(rows[0].song.annSongId, 1);
});

test("first visit detects a supported language and a saved preference takes priority", () => {
    assert.equal(readConfig(null, null, ["de-DE", "PT-br", "en-US"]).language, "pt");
    assert.equal(readConfig('{"language":"other"}', null, ["es-MX"]).language, "es");
    assert.equal(readConfig(null, null, ["ja"]).language, "en");
    const previous = readConfig('{"language":"es","filters":{"recap":"Composer"}}', null, ["pt-PT"]);
    assert.equal(previous.language, "es");
    assert.equal(previous.filters.recap, "Composer");
    assert.equal(readConfig('{"filters":{"recap":"Artist"}}', null).filters.recap, "Artist");
});

test("all languages cover the same controls and keep saved filter keys independent", () => {
    for (const language of languages) {
        const t = catalog[language];
        assert.deepEqual(Object.keys(t).sort(), Object.keys(catalog.en).sort());
        for (const key of Object.values(filters).flat()) assert.ok(t[key].trim());
        assert.notEqual(t.songCount(1).slice(2), t.songCount(2).slice(2));
        assert.notEqual(t.playCount(1).slice(2), t.playCount(2).slice(2));
    }
    assert.equal(seasonText("spring 2024", catalog.pt), "Primavera 2024");
    assert.equal(songTypeText("Opening 2", catalog.es), "Apertura 2");
    assert.equal(songTypeText("Special", catalog.pt), "Special");
});

test("service validation uses the selected language", () => {
    try {
        for (const language of languages) {
            setLanguage(language);
            assert.equal(getMessages(), catalog[language]);
            assert.throws(() => coverUrl("http://example.com"), { message: catalog[language].invalidCover });
        }
    } finally {
        setLanguage("en");
    }
});

test("recap groups shared credits once, numbers across lists and keeps unknown credits visible", () => {
    const a = { id: 22, names: ["Ana"] }, b = { id: 33, names: ["Bia"] };
    const totals = countPlays([1, 2, 3, 4].map(id_rel => ({ id_rel, date: "2025-01-01" })));
    const rows = recapRows([
        { annSongId: 1, songName: "Zulu", artists: [b], composers: [a, b] },
        { annSongId: 2, songName: "Beta", songArtist: "Aria", songComposer: "Leo" },
        { annSongId: 3, songName: "Alpha", artists: [b], composers: [b, a] },
        { annSongId: 4, songName: "Delta", songArtist: "Aria" },
    ], totals);
    const artists = recapGroups(rows, "Artist");
    assert.deepEqual(artists.map(group => group.label), ["Aria", "Bia"]);
    assert.equal(artists[1].url, "/artist/33");
    const composers = recapGroups(rows, "Composer");
    assert.deepEqual(composers.map(group => group.label), ["Ana, Bia", "Leo", ""]);
    assert.deepEqual(composers.map(group => group.offset), [0, 2, 3]);
    assert.equal(composers[0].url, undefined);
    assert.deepEqual(sortRecap(rows, "Composer").map(r => r.song.annSongId), [3, 1, 2, 4]);
    assert.deepEqual(sortRecap(rows, "Composer", true).map(r => r.song.annSongId), [2, 3, 1, 4]);
    assert.deepEqual(sortRecap(rows, "Artist").map(r => r.song.annSongId), [2, 4, 3, 1]);
});

test("recap separates anime with identical names by ID and preserves a single list for other sorts", () => {
    const totals = countPlays([1, 2, 3].map(id_rel => ({ id_rel, date: "2025-01-01" })));
    const rows = recapRows([8, 5, 8].map((annId, i) => ({
        annSongId: i + 1, annId, songName: "Track " + i, animeENName: "Same title",
    })), totals);
    const groups = recapGroups(rows, "Anime");
    assert.deepEqual(groups.map(group => group.url), ["/anime/5", "/anime/8"]);
    assert.deepEqual(groups.map(group => group.rows.length), [1, 2]);
    assert.equal(recapGroups(rows, "Song name").length, 1);
});

test("playlist exports can be read back in order and reject incompatible media before download", () => {
    const saved = { ...playlist, songsCollections: [26, 25], thumbnail: "" };
    const restored = parseBackup(serializeBackup(saved, tracks));
    assert.deepEqual(restored.songs.map(song => song.annSongId), [26, 25]);
    assert.throws(() => serializeBackup(saved, [{ ...track, audio: null }, tracks[1]]), /Tank!/);
    assert.throws(() => serializeBackup(saved, [track]));
});

test("manual moves preserve the selected track in either direction", () => {
    const list = new UniqueNumberList();
    list.restore([3, 5, 9], 5);
    list.move(5, 9);
    assert.deepEqual(list.list, [3, 9, 5]);
    list.move(5, 3);
    assert.deepEqual(list.list, [5, 3, 9]);
    assert.equal(list.current, 5);
});

test("combined search filters use credits, alternative titles, season, format and song type", () => {
    const song = { songName: "Day", animeJPName: "Mirai", songType: "Opening 2", animeVintage: "Fall 2024",
        animeType: "TV", artists: [], songArtist: "Yui", composers: [{ names: ["André"] }] };
    const criteria = { Anime: "mir", Artist: "yui", Composer: "andre", "Song name": "day", season: "Fall",
        Year: "2024", songKind: "Opening", animeFormat: "TV" };
    assert.ok(matches(song, criteria));
    for (const key of Object.keys(criteria)) assert.equal(matches(song, { ...criteria, [key]: "other" }), false);
});

test("recorded time and older estimates are kept separate even for zero seconds", () => {
    const totals = countPlays([undefined, 3.25, 0].map(seconds => ({ id_rel: 25, seconds, date: "2026-01-02" })));
    const [row] = recapRows([{ ...track, songLength: 90 }], totals);
    assert.equal(row.seconds, 93.25);
    assert.equal(row.estimated, 1);
    assert.equal(row.count, 3);
});

test("Jikan fallback requires a unique title or synonym and matching year", () => {
    const anime = { malId: 1, title: "Original", synonyms: ["Alt"], startDate: "2024-03-12" };
    assert.equal(matchAnime([anime], ["ALT"], "2024"), 1);
    assert.equal(matchAnime([anime], ["Original"], "2023"), undefined);
    assert.equal(matchAnime([anime, { ...anime, malId: 2 }], ["Original"], "2024"), undefined);
});

test("storage guidance distinguishes quota and access errors", () => {
    assert.equal(storageKey(new DOMException("full", "QuotaExceededError")), "storageFull");
    assert.equal(storageKey(new DOMException("blocked", "SecurityError")), "storageBlocked");
});

test("recap weeks start on Monday, including across calendar years", () => {
    const week = recapRange("Week", 0, "2026-01-01");
    assert.equal(localDay(new Date(week.start)), "2025-12-29");
    assert.equal(localDay(new Date(week.until)), "2026-01-05");
    assert.equal(localDay(new Date(recapRange("Month", 0, "2024-02").until)), "2024-03-01");
    assert.ok(recapRange("Lifetime", 0));
});

test("artist rankings credit each collaborator once per song", () => {
    const songs = tracks.map((s, index) => ({ ...s, artists: [{ id: 1, names: ["A"] }, { id: 2-index, names: [index ? "A" : "B"] }] }));
    const events = [25, 26, 26].map(id_rel => ({ id_rel, date: "2025-01-01" }));
    assert.deepEqual(entityRanking(recapRows(songs, countPlays(events)), "Artist"), [{ name: "A", count: 3 }, { name: "B", count: 1 }]);
});

test("anime visibility follows screen size until the user overrides it", () => {
    assert.equal(readConfig(null, null).playerAnime, "auto");
    assert.equal(readConfig('{"playerAnime":"unexpected"}', null).playerAnime, "auto");
    for (const playerAnime of ["auto", "always", "never"]) {
        const config = readConfig(JSON.stringify({ playerAnime }), null);
        assert.equal(config.playerAnime, playerAnime);
    }
});

test("compare calendar periods, leap years and custom inclusive ranges", () => {
    for (const [period, anchor, from, to] of [
        ["Year", "", "2023-01-01", "2023-12-31"],
        ["Winter", "", "2023-10-01", "2023-12-31"],
        ["Month", "2024-03", "2024-02-01", "2024-02-29"],
        ["Week", "2024-01-01", "2023-12-25", "2023-12-31"],
        ["Custom", "2024-03-01", "2024-02-28", "2024-02-29"],
    ]) {
        const range = recapRange(period, 2024, anchor, "2024-03-02");
        assert.deepEqual(previousDates(range.start, range.until, period), { from, to });
    }
});

test("CSV preserves order, times, quoting and formula protection", () => {
    const csv = recapCSV([2, 1].map(id => ({ song: { annSongId: id, songName: '=a,"b"', songArtist: "+c" },
        anime: "A", count: 3, seconds: 15, estimated: 1, last: "2025" })));
    assert.deepEqual(csv.split("\r\n").slice(1), [2, 1].map(id => id + `,"'=a,""b""","'+c","A",3,15.00,1,"2025"`));
});

test("local recommendations use shared credits, respect filters and hide played songs", () => {
    const tracks = [1, 2, 3, 4].map(annSongId => ({
        annSongId, annId: annSongId === 4 ? 2 : annSongId, songType: "Opening 1",
        artists: [{ id: annSongId }], composers: annSongId === 3 ? [{ id: 2 }] : [], animeType: "TV", animeVintage: "Spring 2026",
    }));
    const results = recommend(tracks, [{ song: tracks[1], count: 9 }], true, true);
    assert.deepEqual(results.map(song => song.annSongId), [3, 4, 1]);
    assert.equal(matches(results[0], { season: "Spring", animeFormat: "TV", songKind: "Opening" }), true);
    assert.equal(matches(results[0], { season: "Fall" }), false);
});

test("restored playlist metadata preserves organization and validates artwork URLs", () => {
    const backup = { title: "Mix", thumbnail: "", songsCollections: [], pinned: true, category: "Road", order: 0,
        artwork: ["https://example.org/art.jpg", "javascript:alert(0)"] };
    const parsed = parseBackup(serializeBackup(backup, [])).playlist;
    assert.deepEqual(parsed, { ...backup, artwork: backup.artwork.slice(0, 1) });
});
