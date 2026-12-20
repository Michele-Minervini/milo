/* Training at home (milo-v35, data v8): a gym entry marked `at: "home"`,
   the dumbbell there (settings.homeKg), home sessions with weights kept
   apart from the gym's numbers, the next session at home, and the kilos
   moved. And (milo-v36, data v9) home bests, the weekly goal and the week
   in review's home part. Everything is derived from the log, so the same
   log must give the same answer in any order and any time zone.
   tests/run.sh runs this in Europe/Rome and America/New_York.
   Run with: sh tests/run.sh   (or: node tests/home-test.js) */

const h = require("./harness");
const { check, same, section } = h;

const page = h.load(["data.js", "model.js", "training.js"]);
const T = page.get("TRAINING"), M = page.get("MODEL");
const J = JSON.stringify;
function eq(name, got, want) { check(name, same(got, want), "expected " + J(want) + "\n       got      " + J(got)); }

// December 2026, local time, noon unless given. The 14th is a Monday.
const D = (d, hh = 12, mi = 0) => new Date(2026, 11, d, hh, mi).getTime();
const NOW = D(20, 18);
let n = 0;
// A gym entry at the gym; GH: the same done at home. kg: one number for
// every set, or a list.
function G(ts, exId, sets, kg, extra) {
  n++;
  return Object.assign({ id: "g" + n, ts, kind: "gym", exId, sets, kg: Array.isArray(kg) ? kg : sets.map(() => kg || 0), note: "", mts: ts, warm: null, at: null }, extra || {});
}
const GH = (ts, exId, sets, kg, extra) => G(ts, exId, sets, kg, Object.assign({ at: "home" }, extra || {}));
const W = (ts, kg) => ({ id: "w" + (++n), ts, kind: "body", kg, waist: null, note: "", mts: ts });
const K = sg => sg && [sg.kind, sg.kg, sg.sets, sg.targets, sg.from ? sg.from.id : null, !!sg.fromGym];
const shuffled = list => { const a = list.slice(); let s = 5; for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const k = s % (i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };

section("data v8: where a gym entry was done, and the dumbbell at home");
{
  check("data version 8 or later (v8 brought these)", M.MODEL_VERSION >= 8);
  const base = { id: "a1", ts: D(18), kind: "gym", exId: "curl_db", sets: [12, 12], kg: [10, 10], note: "", mts: D(18), warm: null };
  eq("a gym entry keeps at: \"home\", last of its keys", Object.keys(M.sanitizeLogEntry(Object.assign({}, base, { at: "home" }))),
    ["id", "ts", "kind", "exId", "sets", "kg", "note", "mts", "warm", "at"]);
  eq("…and anything else is the gym (null)", ["home", "gym", "HOME", "", null, undefined, 1, true, {}, ["home"]].map(a => M.sanitizeLogEntry(Object.assign({}, base, { at: a })).at),
    ["home", null, null, null, null, null, null, null, null, null]);
  eq("an entry from before v8 (no at) is the gym's", M.sanitizeLogEntry(base).at, null);
  eq("other kinds don't take it", [M.sanitizeLogEntry({ id: "q", ts: D(18), kind: "quick", groups: { chest: 3 }, note: "", mts: D(18), at: "home" }), M.sanitizeLogEntry({ id: "w", ts: D(18), kind: "body", kg: 72, waist: null, note: "", mts: D(18), at: "home" })].map(e => e && "at" in e), [false, false]);

  eq("the dumbbell at home: 10 kg unless set", [M.defaultSettings().homeKg, M.sanitizeState({ v: 7, areas: {} }).settings.homeKg, M.DEFAULT_HOME_KG], [10, 10, 10]);
  eq("0 (no dumbbell) to 100 kg, to the nearest 0.25; anything else keeps the default", [0, 7.5, "12,5", 10.1, 100, 100.25, -1, "x", null, true, 1e9].map(k => M.sanitizeState({ v: 8, areas: {}, settings: { homeKg: k } }).settings.homeKg),
    [0, 7.5, 12.5, 10, 100, 10, 10, 10, 10, 10, 10]);
  eq("one of your own carries a stamp, like every setting", M.sanitizeState({ v: 8, areas: {}, settings: { homeKg: 7.5 } }).pm.homeKg, 1);
  check("homeKg is a setting that syncs (SETTINGS_FIELDS)", M.SETTINGS_FIELDS.indexOf("homeKg") !== -1);

  const old = M.sanitizeState({ v: 7, areas: {}, routine: { split: "ppl6", mode: "body", sessionIndex: 0, override: null }, pm: { mode: 1797000000000 } });
  eq("the plan's bodyweight mode from before v8 is home mode, its stamp kept", [old.routine.mode, old.pm.mode], ["home", 1797000000000]);
  eq("…gym mode stays gym mode", M.sanitizeState({ v: 7, areas: {}, routine: { split: "ppl6", mode: "gym" }, pm: { mode: 5 } }).routine.mode, "gym");
  eq("…and v8 data is read as it is", M.sanitizeState({ v: 8, areas: {}, routine: { split: "ppl6", mode: "body" }, pm: { mode: 5 } }).routine.mode, "body");
  const st = M.sanitizeState({ v: 7, areas: {}, routine: { mode: "body" }, pm: { mode: 3 }, log: [base] });
  eq("sanitizing twice changes nothing", J(M.sanitizeState(JSON.parse(J(st)))), J(st));

  // Merging: where an entry was done is part of it (the newer edit wins),
  // the dumbbell is a setting like any other (the newer stamp wins).
  const a = M.sanitizeState({ v: 8, areas: {}, log: [Object.assign({}, base, { mts: D(18) })] });
  const b = M.sanitizeState({ v: 8, areas: {}, log: [Object.assign({}, base, { at: "home", mts: D(19) })], settings: { homeKg: 12 }, pm: { homeKg: D(19) } });
  const ab = M.merge(a, b), ba = M.merge(b, a);
  eq("merging: the entry marked at home later wins, either way round", [ab.log[0].at, ba.log[0].at], ["home", "home"]);
  eq("…the newer dumbbell wins, either way round", [ab.settings.homeKg, ba.settings.homeKg], [12, 12]);
  check("…and merging is the same either way round, and again", J(ab) === J(ba) && J(M.merge(ab, b)) === J(ab));
}

section("which exercises a home session is kept apart for");
{
  eq("weights (dumbbells, bars, machines) are; bodyweight work, added weight, holds and the assisted machine aren't",
    ["bench_db", "floor_press_db", "goblet_squat", "pulldown", "pushup_std", "pullup_std", "dips", "bench_dips", "plank", "star_crunch", "pullup_assist", "nobody", null, 7].map(id => T.homeApart(id)),
    [true, true, true, true, false, false, false, false, false, false, false, false, false, false]);
  eq("where an entry was done", [T.placeOf(GH(D(1), "curl_db", [10], 8)), T.placeOf(G(D(1), "curl_db", [10], 8)), T.placeOf({ at: "HOME" }), T.placeOf(null)], ["home", "gym", "gym", "gym"]);
}

section("an exercise's sessions, at the gym and at home");
{
  const log = [G(D(1), "curl_db", [10, 10, 10], 14), G(D(3), "curl_db", [9, 9], 14), GH(D(15), "curl_db", [20, 18], 10), GH(D(17), "curl_db", [22, 20], 10),
    G(D(2), "pullup_std", [6, 6], 0), GH(D(16), "pullup_std", [8, 7], 0)];
  const ids = l => l.map(e => e.id);
  eq("the gym's unless asked: a light dumbbell at home stays out", ids(T.sessionsFor(log, "curl_db")), [log[1].id, log[0].id]);
  eq("at home: only the home ones", ids(T.sessionsFor(log, "curl_db", { at: "home" })), [log[3].id, log[2].id]);
  eq("all of them", ids(T.sessionsFor(log, "curl_db", { at: "all" })), [log[3].id, log[2].id, log[1].id, log[0].id]);
  eq("pull-ups count anywhere: the same three ways", [ids(T.sessionsFor(log, "pullup_std")), ids(T.sessionsFor(log, "pullup_std", { at: "home" })), ids(T.sessionsFor(log, "pullup_std", { at: "all" }))],
    [[log[5].id, log[4].id], [log[5].id, log[4].id], [log[5].id, log[4].id]]);
  eq("the last session and the best go by the gym's unless asked", [T.lastSession(log, "curl_db", {}).id, T.best(log, "curl_db").kg, T.best(log, "curl_db", { at: "home" }).kg],
    [log[1].id, 14, 10]);
  eq("any other place asked for is the gym", ids(T.sessionsFor(log, "curl_db", { at: "x" })), [log[1].id, log[0].id]);
}

section("records, charts and lifts: the gym's numbers stay the gym's");
{
  const gym = [G(D(1), "bench_db", [9, 9, 9], 22.5), G(D(4), "bench_db", [10, 9, 9], 22.5)];
  const home = [GH(D(15), "bench_db", [25, 22], 10), GH(D(17), "bench_db", [27, 24], 12), GH(D(18), "pullup_std", [9, 8], 0)];
  const pull = [G(D(2), "pullup_std", [6, 6, 5], 0)];
  const log = gym.concat(home, pull);
  const idx = T.gymIndex(log), hidx = T.gymIndex(log, "home");
  eq("the gym's index: the bench at the gym, pull-ups from anywhere", [idx.byEx.bench_db.days.map(d => d.day), idx.byEx.pullup_std.days.map(d => d.day)],
    [["2026-12-01", "2026-12-04"], ["2026-12-02", "2026-12-18"]]);
  eq("the home index: only the home sessions with weights", [Object.keys(hidx.byEx), hidx.byEx.bench_db.days.map(d => d.day)], [["bench_db"], ["2026-12-15", "2026-12-17"]]);
  eq("…with records of its own: 12 kg after 10 at home", hidx.records.map(r => [r.exId, r.day, r.kg, r.reps]), [["bench_db", "2026-12-17", 12, 27]]);
  eq("…which aren't the gym's: there, the bench's extra rep at 22.5 kg and the pull-up done at home (more reps than ever)", idx.records.map(r => [r.exId, r.day, r.by]),
    [["bench_db", "2026-12-04", "reps"], ["pullup_std", "2026-12-18", "reps"]]);
  eq("what there is to beat at the gym is still 22.5 kg", T.standing(log, "bench_db").show.kg, 22.5);
  eq("the bench's chart: the gym days only", T.trend(log, "bench_db").points.length, 2);
  eq("the same log without the home sessions: the same bench numbers", J(T.gymIndex(gym.concat(pull)).byEx.bench_db), J(idx.byEx.bench_db));
  eq("an index prints as before (where it is of isn't a key)", Object.keys(idx), ["byEx", "records", "byEntry"]);
  eq("each place's index from the other's, made once", [T.asIndex === undefined, idx.at, hidx.at], [true, "gym", "home"]);
  const fromGym = T.splitState(log, NOW, "ppl6", null, idx, { mode: "home", cap: 10 }), fromLog = T.splitState(log, NOW, "ppl6", null, null, { mode: "home", cap: 10 });
  eq("…so the plan is the same from either", J(fromGym), J(fromLog));
  eq("hard sets count everywhere: this week's chest has the home bench too", T.weekVolume(log, NOW).chest >= 4, true);
}

section("the next session at home: from the gym's, then more reps at the heaviest the dumbbell goes");
{
  const S = (exId, log, cap, now) => T.suggest(exId, log, now || NOW, { at: "home", cap: cap === undefined ? 10 : cap });
  const gBench = G(D(1), "bench_db", [9, 9, 9], 22.5);
  eq("22.5 kg × 9 at the gym, a 10 kg dumbbell at home: 30 reps wouldn't do it — a harder way (light)", K(S("bench_db", [gBench])), ["light", 10, 3, [30, 30, 30], gBench.id, true]);
  const gInc = G(D(2), "incline_db", [9, 9, 12], 13.5);
  eq("13.5 kg × 12 at best: about 26 reps at 10 kg, every set (Epley turned round)", K(S("incline_db", [gInc])), ["capped", 10, 3, [26, 26, 26], gInc.id, true]);
  eq("…with a 12 kg dumbbell, about 17", K(S("incline_db", [gInc], 12)).slice(0, 4), ["capped", 12, 3, [17, 17, 17]]);
  const gLat = G(D(3), "lateral_db", [12, 10, 10], 9);
  eq("9 kg at the gym fits the dumbbell: the gym's progression carries on (same weight, one more rep)", K(S("lateral_db", [gLat])), ["same", 9, 3, [13, 11, 11], gLat.id, true]);
  const gTop = G(D(3), "lateral_db", [15, 15, 15], 9);
  eq("…all at the top of the range: up, to the dumbbell's 10 kg at most (a step of more than 10 %: 2 reps below the range to start)", K(S("lateral_db", [gTop])).slice(0, 4), ["up", 10, 3, [8, 8, 8]]);
  const gCap = G(D(3), "lateral_db", [15, 15, 15], 10);
  eq("…already at 10 kg and topped: more reps at 10", K(S("lateral_db", [gCap])).slice(0, 4), ["more", 10, 3, [16, 16, 16]]);
  eq("nothing at the gym either: first time (pick a weight)", K(S("floor_press_db", [])), ["first", null, 3, [12, 12, 12], null, false]);
  eq("no dumbbell at home (0 kg): whatever weight is used there is a first time, then goes by its home sessions", [K(S("bench_db", [gBench], 0)), K(S("bench_db", [gBench, GH(D(15), "bench_db", [12, 12], 16)], 0)).slice(0, 4)],
    [["first", null, 3, [12, 12, 12], null, false], ["up", 18, 2, [6, 6]]]);

  const h1 = GH(D(15), "incline_db", [24, 20, 18], 10);
  eq("after a home session at 10 kg: one more rep a set", K(S("incline_db", [gInc, h1])), ["more", 10, 3, [25, 21, 19], h1.id, false]);
  const h2 = GH(D(17), "incline_db", [30, 30, 30], 10);
  eq("…every set at 30: a harder way to do it", K(S("incline_db", [gInc, h1, h2])), ["light", 10, 3, [30, 30, 30], h2.id, false]);
  eq("…up to 30 a set, no further", S("incline_db", [gInc, GH(D(17), "incline_db", [30, 29, 25], 10)]).targets, [30, 30, 26]);
  const h8 = GH(D(15), "curl_db", [15, 15, 15], 8);
  eq("under the dumbbell's heaviest, the usual double progression: 8 kg × 15 → up to 10", K(S("curl_db", [h8])).slice(0, 4), ["up", 10, 3, [8, 8, 8]]);
  eq("…and 9 kg topped goes to 10, not 11", S("curl_db", [GH(D(15), "curl_db", [15, 15, 15], 9)]).kg, 10);
  eq("a home session 60 days ago: back in lighter, as anywhere (90 % of 10, to the 2 kg step)", K(S("incline_db", [GH(D(20) - 60 * 86400000, "incline_db", [20, 20], 10)])).slice(0, 2), ["return", 8]);
  eq("a lighter dumbbell than last time: as many reps as the heavier one says (10 kg × 12 → about 22 at 8)", K(S("incline_db", [GH(D(15), "incline_db", [12, 12], 10)], 8)).slice(0, 4), ["capped", 8, 2, [22, 22]]);

  eq("at the gym the home sessions don't count: 22.5 kg as before", K(T.suggest("bench_db", [gBench, GH(D(15), "bench_db", [30, 30, 30], 10)], NOW, {})).slice(0, 4),
    K(T.suggest("bench_db", [gBench], NOW, {})).slice(0, 4));
  eq("pull-ups and push-ups go by every session, at home too", [K(S("pullup_std", [G(D(1), "pullup_std", [6, 6], 0), GH(D(15), "pullup_std", [8, 7], 0)])), K(T.suggest("pullup_std", [G(D(1), "pullup_std", [6, 6], 0), GH(D(15), "pullup_std", [8, 7], 0)], NOW, {}))].map(k => k.slice(0, 4)),
    [["reps", 0, 2, [9, 8]], ["reps", 0, 2, [9, 8]]]);
  eq("timed and set-time exercises are as anywhere", [S("plank", [GH(D(15), "plank", [40, 40], 0)]).kind, S("star_crunch", []).kind], ["reps", "fixed"]);
  eq("today's own entries and the one being edited are left out, as anywhere", K(S("incline_db", [gInc, h1, GH(NOW - 3600000, "incline_db", [25], 10)])), K(S("incline_db", [gInc, h1])));
  eq("a dumbbell that isn't a number from 0 up is the default one (10 kg)", ["x", -3, null, true].map(c => K(S("incline_db", [gInc], c))[1]), [10, 10, 10, 10]);

  // The rows the sheet opens with.
  eq("the first time at home copies no rows (the sheet opens with the plain sets)", T.planRows("incline_db", [gInc], NOW, { at: "home", cap: 10 }), null);
  eq("after a home session, a copy of it with the new targets", T.planRows("incline_db", [gInc, h1], NOW, { at: "home", cap: 10 }),
    [{ kg: 10, warm: false, reps: 25 }, { kg: 10, warm: false, reps: 21 }, { kg: 10, warm: false, reps: 19 }]);
  const all = [gBench, gInc, gLat, h1, h2, h8];
  check("the same from the same log in any order", J(["bench_db", "incline_db", "lateral_db", "curl_db"].map(id => S(id, shuffled(all)))) === J(["bench_db", "incline_db", "lateral_db", "curl_db"].map(id => S(id, all))));
}

section("kilos moved: reps × kg, with body weight for pull-ups, dips and push-ups");
{
  const m = (e, body) => { const r = T.entryMoved(e, body); return r && [r.kg, r.sets, r.body]; };
  eq("dumbbells, kg per hand: 2 × 10 reps × 10 kg × 2 hands", m(GH(D(18), "curl_db", [10, 10], 10), 72), [400, 2, false]);
  eq("one dumbbell held in both hands (goblet squat): 20 × 10", m(GH(D(18), "goblet_squat", [20], 10), 72), [200, 1, false]);
  eq("a warm-up doesn't count, nor a set of 0", m(GH(D(18), "curl_db", [15, 10, 0], [4, 10, 10], { warm: [1, 0, 0] }), 72), [200, 1, false]);
  eq("pull-ups: the whole body each rep (72 kg × 16)", m(GH(D(18), "pullup_std", [8, 8], 0), 72), [1152, 2, false]);
  eq("…with 5 kg on: (72 + 5) × 8", m(G(D(18), "pullup_std", [8], 5), 72), [616, 1, false]);
  eq("push-ups: 0.64 of it (72 kg × 0.64 × 20, to the kilo)", m(GH(D(18), "pushup_std", [20], 0), 72), [922, 1, false]);
  eq("…feet raised: 0.70 (72 × 0.7 × 12)", m(GH(D(18), "pushup_decline", [12], 0), 72), [605, 1, false]);
  eq("no weigh-in: push-ups move nothing yet, and say so", m(GH(D(18), "pushup_std", [20], 0), null), [0, 1, true]);
  eq("…dumbbells don't need one", m(GH(D(18), "curl_db", [10], 10), null), [200, 1, false]);
  eq("moves with no share known count their added kg only (bench dips with 10 kg: 100)", [m(G(D(18), "bench_dips", [10], 10), 72), m(G(D(18), "bench_dips", [15, 15], 0), 72)], [[100, 1, false], [0, 2, false]]);
  eq("holds, set times, walking lunges and the assisted machine move nothing, their sets still count",
    ["plank", "star_crunch", "lunge_bw", "pullup_assist"].map(id => m(G(D(18), id, [40, 40], id === "pullup_assist" ? 20 : 0), 72)), [[0, 2, false], [0, 2, false], [0, 2, false], [0, 2, false]]);
  eq("not a gym entry of an exercise anybody knows: null", [T.entryMoved(null, 72), T.entryMoved({ kind: "quick" }, 72), T.entryMoved(G(D(18), "nobody", [5], 5), 72), T.entryMoved(W(D(18), 72), 72)], [null, null, null, null]);
  eq("the share of body weight a push-up moves, and nothing for others", ["pushup_std", "pushup_close", "pushup_wide", "pushup_decline", "pushup_pike", "pullup_std", "curl_db", "plank", "nobody"].map(id => T.bwShare(id)),
    [0.64, 0.64, 0.64, 0.7, 0, 0, 0, 0, 0]);

  const log = [W(D(1), 74), W(D(16, 8), 72),
    G(D(14), "curl_db", [10], 14), GH(D(15), "pushup_std", [20], 0), GH(D(16), "pushup_std", [20], 0), GH(D(16, 13), "curl_db", [20, 20], 10),
    GH(D(8), "pullup_std", [5], 0), G(D(9), "bench_db", [10], 20)];
  const week = M.addDays(M.startOfDay(D(14)), 0).getTime(), next = M.addDays(M.startOfDay(D(14)), 7).getTime();
  const mv = (from, to, at) => { const r = T.moved(log, from, to, at); return [r.kg, r.sets, r.entries, r.body]; };
  eq("this week at home: push-ups at that day's body weight (74 kg on the 15th, 72 from the 16th) and the curls", mv(week, next, "home"),
    [Math.round(0.64 * 74 * 20) + Math.round(0.64 * 72 * 20) + 800, 4, 3, false]);
  eq("…at the gym: the curls of Monday", mv(week, next, "gym"), [280, 1, 1, false]);
  eq("…everywhere: both", mv(week, next, "all")[0], mv(week, next, "home")[0] + 280);
  eq("a day before the first weigh-in goes by the first one", T.moved([W(D(10), 70), GH(D(5), "pullup_std", [10], 0)], D(1), D(20), "home").kg, 700);
  eq("no weigh-in at all: bodyweight work moves nothing, and it says so", (r => [r.kg, r.body])(T.moved([GH(D(15), "pushup_std", [20], 0), GH(D(15), "curl_db", [10], 10)], D(1), D(20), "home")), [200, true]);
  const weeks = T.movedWeeks(log, NOW, 3, "home");
  eq("week by week, oldest first, each from its Monday", weeks.map(w => [M.dateStr(w.ts), w.kg, w.sets]),
    [["2026-11-30", 0, 0], ["2026-12-07", 370, 1], ["2026-12-14", mv(week, next, "home")[0], 4]]);
  eq("8 weeks unless 1 to 52 are asked for", [T.movedWeeks(log, NOW).length, T.movedWeeks(log, NOW, 0).length, T.movedWeeks(log, NOW, 52).length, T.movedWeeks(log, NOW, 1.5).length, T.movedWeeks(log, "x").length], [8, 8, 52, 8, 0]);
  eq("the same log in any order: the same kilos", J(T.movedWeeks(shuffled(log), NOW, 4, "all")), J(T.movedWeeks(log, NOW, 4, "all")));
  // Across the change to summer time (Italy and the US switch on different
  // March Sundays): every week still starts on a Monday at midnight.
  const spring = T.movedWeeks([], new Date(2027, 3, 5, 12).getTime(), 6, "home").map(w => new Date(w.ts));
  check("weeks start on a Monday at midnight across the clock change", spring.every(d => d.getDay() === 1 && d.getHours() === 0 && d.getMinutes() === 0), spring.join(" | "));
  const threw = [];
  [null, "x", 7, [null, 7, "x", {}, { kind: "gym" }, { kind: "gym", exId: "curl_db", sets: "x" }, { kind: "gym", exId: "__proto__", sets: [5], ts: D(15), at: "home" }]].forEach(lg => {
    try { T.moved(lg, D(1), D(20), "home"); T.movedWeeks(lg, NOW, 4, "x"); T.entryMoved(lg, "x"); } catch (e) { threw.push(e.message); }
  });
  check("nothing throws, for odd logs and places", !threw.length, threw.join(" | "));
}

section("home bests: heavier, or more reps at the heaviest weight done at home");
{
  const hb = log => T.gymIndex(log, "home").records.map(r => [r.day, r.kg, r.reps, r.by]);
  const curls = [GH(D(14), "curl_db", [20, 20, 18], 10), GH(D(16), "curl_db", [21, 20, 20], 10), GH(D(18), "curl_db", [21, 21, 21], 10),
    GH(D(19), "curl_db", [25, 22], 8), GH(D(19, 14), "curl_db", [5], 14), GH(D(20, 9), "curl_db", [12, 12], 12)];
  eq("the first session sets the mark; more reps at 10 kg is a home best, the same reps isn't, more at a lighter weight isn't, a heavier one under the floor isn't, a heavier one is",
    hb(curls), [["2026-12-16", 10, 21, "reps"], ["2026-12-20", 12, 12, "kg"]]);
  eq("…in any order", hb(shuffled(curls)), hb(curls));
  eq("what there is to beat at home: the heaviest, with the most reps done at it", (w => [w.kg, w.reps])(T.standing(T.gymIndex(curls, "home"), "curl_db").w), [12, 12]);
  eq("home bests are the home index's alone: none of them is the gym's", T.gymIndex(curls).records, []);
  eq("one rule at the gym too (since milo-v37): more reps at the same weight is a record there as well", T.gymIndex([G(D(1), "curl_db", [10, 10, 10], 12), G(D(4), "curl_db", [12, 11, 10], 12)]).records.map(r => [r.exId, r.day, r.kg, r.reps, r.by]),
    [["curl_db", "2026-12-04", 12, 12, "reps"]]);
  const mixed = curls.concat([GH(D(15), "pullup_std", [8], 0), GH(D(17), "pullup_std", [9], 0)]);
  eq("bodyweight work done at home makes the gym's records, as everywhere", [T.gymIndex(mixed).records.map(r => [r.exId, r.day]), Object.keys(T.gymIndex(mixed, "home").byEx)],
    [[["pullup_std", "2026-12-17"]], ["curl_db"]]);
}

section("a weekly goal: training days, reps of one exercise, kilos moved at home");
{
  const SKL = (ts, areaId, step, sets, variant) => ({ id: "s" + (++n), ts, date: M.dateStr(ts), areaId, step, sets, note: "", mts: ts, variant: variant || "" });
  const Q = (ts, groups) => ({ id: "q" + (++n), ts, kind: "quick", groups, note: "", mts: ts });
  const log = [W(D(1), 72),
    G(D(13), "pullup_std", [10, 10], 0),                       // the Sunday before: not this week
    GH(D(14), "pullup_std", [8, 7, 6], 0), GH(D(14, 13), "curl_db", [20, 20], 10),
    G(D(15), "pullup_std", [6, 6], 0, { warm: [1, 0] }),       // at the gym, the first set a warm-up
    SKL(D(16), "pullup", 5, [10, 9]), SKL(D(16, 13), "pullup", 5, [5, 5], "Negatives"), SKL(D(17), "pushup", 9, [10, 10]),
    Q(D(18), { chest: 3 }),
    GH(D(21), "pullup_std", [12], 0)];                         // next Monday
  const gw = (g, at) => { const r = T.goalWeek(g, log, at || NOW, NOW); return r && [r.done, r.met, r.left]; };
  eq("days: every day that counts as training (home, gym, skills, a quick log), this week up to now", gw({ k: "days", n: 5 }), [5, true, 0]);
  eq("…one short", gw({ k: "days", n: 6 }), [5, false, 1]);
  eq("reps: the week's pull-ups wherever done, warm-ups out, with the Full Pullups step's sets (not an easier variation's)", gw({ k: "reps", n: 60, ex: "pullup_std" }), [21 + 6 + 19, false, 14]);
  eq("…a timed exercise or one nobody knows counts nothing", [gw({ k: "reps", n: 10, ex: "plank" }), gw({ k: "reps", n: 10, ex: "x_nobody" })], [[0, false, 10], [0, false, 10]]);
  eq("kilos: moved at home only (the home pull-ups at 72 kg, the curls at 10 kg a hand)", gw({ k: "kg", n: 2000 }), [21 * 72 + 800, true, 0]);
  eq("a past week: the whole of it", gw({ k: "days", n: 1 }, D(10)), [1, true, 0]);
  eq("what it says: kind, target, exercise", (r => [r.k, r.n, r.ex])(T.goalWeek({ k: "reps", n: 60, ex: "pullup_std" }, log, NOW, NOW)), ["reps", 60, "pullup_std"]);
  eq("no goal, a kind nobody knows, a target under 1, or a time that isn't one: null",
    [T.goalWeek(null, log, NOW, NOW), T.goalWeek({ k: "laps", n: 3 }, log, NOW, NOW), T.goalWeek({ k: "days", n: 0 }, log, NOW, NOW), T.goalWeek({ k: "days", n: 3 }, log, "x", NOW), T.goalWeek({ k: "days", n: 3 }, log, NOW, NaN)],
    [null, null, null, null, null]);
  eq("the same log in any order: the same count", J(T.goalWeek({ k: "reps", n: 60, ex: "pullup_std" }, shuffled(log), NOW, NOW)), J(T.goalWeek({ k: "reps", n: 60, ex: "pullup_std" }, log, NOW, NOW)));
  const threw = [];
  [null, "x", 7, [null, 7, "x", {}, { kind: "gym" }, { kind: "gym", exId: "pullup_std", sets: "x", ts: D(15) }, { areaId: "__proto__", step: 5, sets: [5], ts: D(15) }]].forEach(lg => {
    ["days", "reps", "kg"].forEach(k => { try { T.goalWeek({ k, n: 5, ex: "pullup_std" }, lg, NOW, NOW); } catch (e) { threw.push(k + ": " + e.message); } });
  });
  check("nothing throws, for odd logs", !threw.length, threw.join(" | "));
}

section("the week in review: a week at home");
{
  const log = [W(D(1), 72),
    G(D(1), "curl_db", [10, 10, 9], 13.5), G(D(4), "curl_db", [10, 10, 10], 13.5), G(D(2), "pullup_std", [6, 6], 0),
    GH(D(8), "curl_db", [20, 20], 10),
    GH(D(14), "curl_db", [21, 20], 10), GH(D(14, 13), "pullup_std", [9, 8], 0), GH(D(16), "curl_db", [22, 21], 10)];
  const r = T.weekReport(log, NOW, [10, 20], NOW, null, { k: "days", n: 3 });
  eq("days and sets at home, kilos moved there, and the week before's", [r.home.days, r.home.sets, r.home.kg, r.home.prevKg], [2, 6, 820 + 17 * 72 + 860, 800]);
  eq("what was set there, oldest first: home bests, and a record of bodyweight work done at home", r.home.bests.map(b => [b.exId, M.dateStr(b.ts), b.kg, b.reps, b.home]),
    [["curl_db", "2026-12-14", 10, 21, true], ["pullup_std", "2026-12-14", 0, 9, false], ["curl_db", "2026-12-16", 10, 22, true]]);
  eq("…and the goal, for that week", (g => [g.done, g.met, g.left])(r.home.goal), [2, false, 1]);
  eq("the gym's records of the week: the pull-up, not the home curls", r.records.map(x => x.exId), ["pullup_std"]);
  eq("the light home curls are no drop in the gym's progress", (p => p.up + p.same + p.down)(r.progress.arms), 0);
  eq("a week with nothing at home has no home part", T.weekReport(log, D(3), [10, 20], NOW, null, { k: "days", n: 3 }).home, null);
  eq("the first week at home: no week before it, no bests (the first session sets the mark), and no goal unless one is given",
    (hm => [hm.kg, hm.prevKg, hm.bests.length, hm.goal])(T.weekReport(log, D(8), [10, 20], NOW).home), [800, null, 0, null]);
  eq("the same log in any order: the same home part", J(T.weekReport(shuffled(log), NOW, [10, 20], NOW, null, { k: "days", n: 3 }).home), J(r.home));
}

section("one rule for a training day: a set that counts (milo-v37)");
{
  const SK = (ts, sets) => ({ id: "s" + (++n), ts, date: M.dateStr(ts), areaId: "pushup", step: 5, sets, note: "", mts: ts, variant: "" });
  const Q = (ts, groups) => ({ id: "q" + (++n), ts, kind: "quick", groups, note: "", mts: ts });
  const warm = GH(D(15), "curl_db", [12, 12], 10, { warm: [1, 1] });
  const log = [W(D(1), 72), GH(D(14), "curl_db", [20, 20], 10), warm, SK(D(16), [0, 0]), Q(D(17), { chest: 0 }), SK(D(18), [8]), Q(D(19), { legs: 3 })];
  eq("which entries train: counted sets yes; warm-ups only, failed sets only, an empty quick log and a weigh-in no",
    log.map(e => T.trains(e)), [false, true, false, false, false, true, true]);
  eq("workouts this week: the 14th, 18th and 19th", T.workoutsInWeek(log, NOW), 3);
  eq("the week strip marks the same days", T.weekStrip(log, NOW).filter(d => d.trained).map(d => d.key), ["2026-12-14", "2026-12-18", "2026-12-19"]);
  eq("…and so does the weekly goal", T.goalWeek({ k: "days", n: 4 }, log, NOW, NOW).done, 3);
  eq("the review's home part agrees: one day at home (the warm-ups don't make one)", T.weekReport(log, NOW, [10, 20], NOW).home.days, 1);
}

h.done(__filename);
