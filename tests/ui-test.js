/* The screens' pieces that need no page: ui.js (dates, numbers, sets in
   words, small bits of HTML), charts.js (bar and line charts) and
   report.js (the week in review). app.js uses them under the same names.
   The clock is frozen on Sunday 20 December 2026, 18:00 local time;
   tests/run.sh runs this in Europe/Rome and America/New_York.
   Run with: sh tests/run.sh   (or: node tests/ui-test.js) */

const h = require("./harness");
const { check, same, section } = h;

const D = (y, m, d, hh = 18, mi = 0) => new Date(y, m - 1, d, hh, mi).getTime();
const NOW = D(2026, 12, 20);
const page = h.load(["data.js", "model.js", "training.js", "ui.js", "charts.js", "report.js"], { now: NOW });
const T = page.get("TRAINING"), M = page.get("MODEL"), U = page.get("UI"), C = page.get("CHARTS"), R = page.get("REPORT");
const J = JSON.stringify;
function eq(name, got, want) { check(name, same(got, want), "expected " + J(want) + "\n       got      " + J(got)); }
const count = (s, part) => s.split(part).length - 1;

section("every file carries the release stamp");
eq("ui.js and model.js agree", U.BUILD, M.BUILD);
eq("charts.js and model.js agree", C.BUILD, M.BUILD);
eq("report.js and model.js agree", R.BUILD, M.BUILD);

section("escaping and numbers");
eq("esc: tags, quotes and a bare &", U.esc('<a href="x">\'&\'</a>'), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
eq("esc keeps an entity that is already written", U.esc("a &middot; b &#8211; c"), "a &middot; b &#8211; c");
eq("fmtKg: to the hundredth, no trailing zeros", [62.5, 60, 43.25, 0.333, 100.001].map(U.fmtKg), ["62.5", "60", "43.25", "0.33", "100"]);
eq("fmtInt: thousands apart, rounded", [4320, 1234567, 999, 12.6, 0].map(U.fmtInt), ["4,320", "1,234,567", "999", "13", "0"]);
eq("fmtSets: quarters", [0.25, 0.5, 1, 2.5, 3].map(U.fmtSets), ["¼", "½", "1", "2½", "3"]);
eq("setsWord", [1, 3, 0.5].map(U.setsWord), ["1 set", "3 sets", "½ sets"]);
eq("pctText: one decimal under 10, a real minus", [4, -1.54, 0.04, 12.6, -10].map(U.pctText), ["+4%", "−1.5%", "0%", "+13%", "−10%"]);
eq("signed: a real minus sign", [U.signed(-0.4, "kg"), U.signed(0.4, "kg"), U.signed(0, "cm")], ["\u22120.4 kg", "+0.4 kg", "+0 cm"]);
eq("trendAmount", [U.trendAmount("secs", 45), U.trendAmount("reps", 1), U.trendAmount("reps", 12), U.trendAmount("kg", 62.5), U.trendAmount("e1rm", 80)],
  ["45 sec", "1 rep", "12 reps", "62.5 kg", "80 kg"]);
eq("fmtTime", [65, 5, 600, -3, 59.6].map(U.fmtTime), ["1:05", "0:05", "10:00", "0:00", "1:00"]);
eq("fmtDuration", [30, 60, 90, 125, 1].map(U.fmtDuration), ["30 seconds", "1 minute", "1 minute 30s", "2 minutes 5s", "1 seconds"]);
eq("snapStep: to the next multiple", [U.snapStep(23, 5, 1), U.snapStep(23, 5, -1), U.snapStep(25, 5, 1), U.snapStep(25, 5, -1)], [25, 20, 30, 20]);
eq("snapStep: halves land on halves", [U.snapStep(2.5, 0.5, 1), U.snapStep(10, 0.5, -1), U.snapStep(10.25, 0.5, 1)], [3, 9.5, 10.5]);
eq("clampSets: typed sets within what can be stored", [U.clampSets("", 3), U.clampSets("7.6", 3), U.clampSets(999, 3), U.clampSets(0, 3), U.clampSets("abc", 3)],
  [3, 8, M.LIMITS.quickSets[1], M.LIMITS.quickSets[0], 3]);
eq("parseKgInput: a comma works, to the quarter kilo", ["62,5", "62.3", "", "abc", "-5", " 40 "].map(U.parseKgInput), [62.5, 62.25, 0, 0, 0, 40]);
eq("kgTypedBad: only something that isn't a number", ["abc", "", "62.5", "62,5", "  "].map(U.kgTypedBad), [true, false, false, false, false]);

section("days and dates (local time, the clock on Sun 20 Dec 2026)");
const today = D(2026, 12, 20, 9), yesterday = D(2026, 12, 19, 23, 30), friday = D(2026, 12, 18, 7);
eq("dayMonth, shortDay, longDay", [U.dayMonth(today), U.shortDay(today), U.longDay(today)], ["20 Dec", "Sun 20 Dec", "Sunday 20 December"]);
eq("dayLabel: Today, Yesterday, else the day", [today, yesterday, friday].map(U.dayLabel), ["Today", "Yesterday", "Fri 18 Dec"]);
eq("agoPhrase", [today, yesterday, D(2026, 12, 15, 12)].map(U.agoPhrase), ["today", "yesterday", "5 days ago"]);
eq("dayYear: the year once it isn't this one", [U.dayYear(D(2026, 8, 3)), U.dayYear(D(2025, 11, 3))], ["Mon 3 Aug", "Mon 3 Nov 2025"]);
eq("dayMon: the same without the weekday", [U.dayMon(D(2026, 8, 3)), U.dayMon(D(2025, 11, 3))], ["3 Aug", "3 Nov 2025"]);
eq("dayHead: Today, Yesterday, else the day with its year", [today, yesterday, friday, D(2025, 11, 3)].map(U.dayHead),
  ["Today", "Yesterday", "Fri 18 Dec", "Mon 3 Nov 2025"]);
eq("changeSince: never −0", [U.changeSince(0, friday, "kg"), U.changeSince(-0.4, friday, "kg"), U.changeSince(1.25, D(2025, 11, 3), "cm")],
  ["Same as Fri 18 Dec", "\u22120.4 kg since Fri 18 Dec", "+1.25 cm since Mon 3 Nov 2025"]);
eq("agoText: the last sync", [NOW - 30000, NOW - 60000, NOW - 5 * 60000, NOW - 2 * 3600000, NOW - 2 * 86400000].map(U.agoText),
  ["just now", "1 minute ago", "5 minutes ago", "2 hours ago", "on 2026-12-18"]);
eq("quickDays: today and the two days before", U.quickDays(), { today: "2026-12-20", yesterday: "2026-12-19", before: "2026-12-18" });
eq("quickTs: now for today, midday for another day", [U.quickTs("2026-12-20"), U.quickTs("2026-12-18")], [NOW, D(2026, 12, 18, 12)]);
eq("quickMode: which day chip", [{ date: "2026-12-20" }, { date: "2026-12-19" }, { date: "2026-12-10" }, { date: "2026-12-20", pick: true }].map(U.quickMode),
  ["today", "yesterday", "pick", "pick"]);

section("names and colours");
const bench = T.exercise("bench_bb"), close = T.exercise("pushup_close"), dips = T.exercise("dips");
const bike = T.exercise("bicycle"), benchDb = T.exercise("bench_db");
check("the test's exercises exist", !!(bench && close && dips && bike && benchDb));
eq("groupName, from data.js, and an unknown id as it is", [U.groupName("chest"), U.groupName("nope")], [page.get("GROUP_INFO").chest.name, "nope"]);
eq("groupColorVar and exColor", [U.groupColorVar("legs"), U.exColor(bench), U.exColor(null)], ["var(--g-legs)", "var(--g-chest)", "var(--axis)"]);
eq("exName: by id, and an id that isn't there", [U.exName("bench_bb"), U.exName("no_such_exercise")], [bench.name, "Unknown exercise"]);
eq("exSubline", [U.exSubline(bench), U.exSubline(benchDb), U.exSubline(dips), U.exSubline(null)], [
  "Chest &middot; helps shoulders, arms &middot; barbell",
  "Chest &middot; helps shoulders, arms &middot; dumbbells &middot; kg per hand",
  "Chest &middot; helps shoulders, arms &middot; bodyweight &middot; kg = added weight", ""]);
eq("CHART_NAME has every trend kind but kg", Object.keys(U.CHART_NAME).sort(), ["assist", "body", "e1rm", "reps", "secs"]);

section("sets in words");
eq("setsText: one weight", U.setsText(bench, [8, 8, 7], [60, 60, 60]), "8, 8, 7 × 60 kg");
eq("setsText: weights that differ", U.setsText(bench, [8, 8], [60, 62.5]), "8 × 60, 8 × 62.5 kg");
eq("setsText: bodyweight", U.setsText(close, [12, 10, 9], [0, 0, 0]), "12, 10, 9 reps");
eq("setsText: added weight, and none", [U.setsText(dips, [6], [2.5]), U.setsText(dips, [10, 8], [0, 0])], ["6 × 2.5 kg added", "10, 8 reps"]);
eq("setsText: assistance", U.setsText({ load: "assist" }, [8], [20]), "8 × 20 kg assist");
eq("setsText: timed", U.setsText(bike, [40, 35], [0, 0]), "40, 35 sec");
eq("oneSet", [U.oneSet(bench, 43.25, 5), U.oneSet(close, 0, 1), U.oneSet(close, 0, 16), U.oneSet(bike, 0, 45), U.oneSet(dips, 0, 9)],
  ["5 × 43.25 kg", "1 rep", "16 reps", "45 sec", "9 reps"]);
eq("bandText", U.bandText(bench, 60, [9, 8, 8]), "9, 8, 8 × 60 kg");
eq("hasKg and repUnit", [U.hasKg(undefined), U.hasKg(close), U.hasKg(bench), U.repUnit(bike), U.repUnit(bench)], [true, false, true, "sec", "reps"]);
eq("rangeText and fixedTime", [U.rangeText(bench), U.rangeText(bike), U.fixedTime(bike), U.fixedTime(bench), U.fixedTime(null)], ["6–10", "40", true, false, false]);
const G = (sets, kg, warm) => ({ id: "x", ts: NOW, kind: "gym", exId: "bench_bb", sets, kg, warm: warm || null, note: "", mts: NOW });
eq("gymEntryText: warm-ups counted apart", U.gymEntryText(G([5, 8, 8], [40, 60, 60], [1, 0, 0])), "2 sets (+1 warm-up): 8, 8 × 60 kg");
eq("gymEntryText: warm-ups only", U.gymEntryText(G([5, 5], [40, 40], [1, 1])), "Warm-ups only: 5, 5 × 40 kg");
eq("gymEntryText: one set", U.gymEntryText(G([10], [50], [0])), "1 set: 10 × 50 kg");
eq("lastSetsText", [U.lastSetsText(bench, G([5, 8, 8], [40, 60, 60], [1, 0, 0])), U.lastSetsText(bench, G([5, 5], [40, 40], [1, 1]))],
  ["8, 8 × 60 kg (+1 warm-up)", "warm-ups only, 5, 5 × 40 kg"]);
eq("bodySetText", [U.bodySetText(dips, { body: 72, kg: 10, reps: 6 }), U.bodySetText(dips, { body: 72.5, kg: 0, reps: 1 })],
  ["72 kg body + 6 × 10 kg added", "72.5 kg body, 1 rep"]);
eq("setsSummary and topSet", [U.setsSummary({ sets: [12] }, null), U.setsSummary({ sets: [10, 9, 8] }, { timed: true }), U.topSet({ sets: [3, 9, 4] })],
  ["12 reps", "3 sets: 10, 9, 8 sec", 9]);
eq("isWeighIn and weighText", [U.isWeighIn({ kind: "body" }), U.isWeighIn({ kind: "gym" }), U.isWeighIn(null), U.weighText({ kg: 72.4, waist: 80 }), U.weighText({ kg: 72, waist: null })],
  [true, false, false, "72.4 kg · waist 80 cm", "72 kg"]);

section("the picker's search");
const keys = ["Pull-up", "pull up", "pullup", "PULL_UP"].map(U.searchKey);
check("searchKey: spaces, hyphens and case don't matter", keys.every(k => k === keys[0]), J(keys));
eq("searchStem: one final s per word goes", ["pull ups", "Pull-up", "pushups", "leg lifts"].map(U.searchStem), ["pullup", "pullup", "pushup", "leglift"]);

section("small pieces of HTML");
const tb = U.tbar(5, 10, 20, 8);
check("tbar: the fill at sets / (1.25 × top)", tb.indexOf('class="tb-fill" style="width:20.0%"') !== -1, tb);
check("tbar: the band from lo to hi, and the pace mark", tb.indexOf('left:40.0%;right:20.0%') !== -1 && tb.indexOf('class="tb-pace" style="left:32.0%"') !== -1, tb);
check("tbar: no fill for 0 sets", U.tbar(0, 10, 20).indexOf("tb-fill") === -1);
const sl = U.slots(["chest", "legs"], ["legs"]);
eq("slots: six places, a ring for a group that only helped", [count(sl, "<i"), count(sl, 'class="on helped"'), count(sl, 'class="on"')], [6, 1, 1]);
eq("slots without direct: all solid", count(U.slots(["chest", "legs"]), 'class="on"'), 2);
eq("dotsText", [U.dotsText(["chest", "back"], ["chest"]), U.dotsText(["chest"], ["chest"]), U.dotsText(["back"], [])],
  [U.groupName("chest") + "; helped: " + U.groupName("back"), U.groupName("chest"), "helped: " + U.groupName("back")]);
check("noteHTML: a button until opened", U.noteHTML("n1", { note: "" }, "p").indexOf('data-note="n1"') !== -1);
const nt = U.noteHTML("n1", { note: "<b>tired</b>" }, "Anything");
check("noteHTML: the box once there is text, escaped", nt.indexOf("<textarea") !== -1 && nt.indexOf("&lt;b&gt;tired&lt;/b&gt;") !== -1, nt);
const dp = U.dayPickHTML("gday", "pick", "2026-12-18", "gymDate", "Day of the session");
check("dayPickHTML: three chips, the picked one pressed", count(dp, 'class="chip gday') === 3 && dp.indexOf('class="chip gday sel" data-day="pick" aria-pressed="true"') !== -1, dp);
check("dayPickHTML: the date box goes up to today", dp.indexOf('value="2026-12-18"') !== -1 && dp.indexOf('max="2026-12-20"') !== -1, dp);
check("dayPickHTML: no date box for Today", U.dayPickHTML("qday", "today", "2026-12-20", "q", "Day").indexOf("<input") === -1);
const st = U.secsStepperHTML("rest", 30, 300);
check("secsStepperHTML: steps of SECS_STEP, labelled by its row", U.SECS_STEP === 5 && st.indexOf('aria-label="5 seconds less"') !== -1 &&
  st.indexOf('aria-labelledby="secs_restL"') !== -1 && st.indexOf('data-max="300"') !== -1, st);
check("secsRowHTML: the label the stepper points at", U.secsRowHTML("rest", "Rest", 30, 300).indexOf('id="secs_restL"') !== -1);
eq("tileHTML", U.tileHTML("3", "days", "so far"), '<div class="rv-tile"><span class="rv-val">3</span><span class="rv-lab">days</span><span class="rv-sub">so far</span></div>');
check("recMark: the trophy, with words for a screen reader", U.recMark().indexOf(U.TROPHY) !== -1 && U.recMark().indexOf(", a record") !== -1);

section("charts: bars");
eq("barPath: rounded top corners", C.barPath("bar", 10, 20, 50, 100, 4, "t"),
  '<path class="bar" d="M10.0,100 V54.0 Q10.0,50.0 14.0,50.0 H26.0 Q30.0,50.0 30.0,54.0 V100 Z"><title>t</title></path>');
check("barPath: a bar lower than its radius keeps a flat base", C.barPath("bar", 0, 10, 98, 100, 4, "").indexOf("V100.0 Q0.0,98.0 2.0,98.0") !== -1);
eq("fromFirst: from the first week with something", J(C.fromFirst([{ n: 0 }, { n: 0 }, { n: 2 }, { n: 0 }], w => w.n > 0)), J([{ n: 2 }, { n: 0 }]));
eq("fromFirst: nothing at all", C.fromFirst([{ n: 0 }], w => w.n > 0).length, 0);
const wk = (i, extra) => Object.assign({ ts: D(2026, 11, 2 + 7 * i), start: D(2026, 11, 2 + 7 * i, 0) }, extra);
const moved = C.movedBarsSVG([wk(0, { kg: 0 }), wk(1, { kg: 1200 }), wk(2, { kg: 15400 }), wk(3, { kg: 800 })]);
eq("movedBarsSVG: a bar per week with kilos, this week marked", [count(moved, '<path class="bar'), count(moved, 'class="bar now"')], [3, 1]);
check("movedBarsSVG: tonnes past 10,000 kg", moved.indexOf(">15.4t<") !== -1 && moved.indexOf(">1,200<") !== -1, moved);
check("movedBarsSVG: the whole series for a screen reader", moved.indexOf("Kilos moved at home, week by week: Mon 2 Nov 0 kg, Mon 9 Nov 1,200 kg") !== -1);
const eight = C.eightWeeksSVG("chest", [wk(0, { sets: { chest: 4 } }), wk(1, { sets: {} }), wk(2, { sets: { chest: 12 } }), wk(3, { sets: { chest: 6.5 } })], 10, 20);
eq("eightWeeksSVG: the band and a bar per week with sets", [count(eight, 'class="band"'), count(eight, '<path class="bar')], [1, 3]);
check("eightWeeksSVG: this week's sets written over its bar", eight.indexOf(">6½</text>") !== -1, eight);
const days = C.reportDaysSVG({ perWeek: [wk(0, { n: 0 }), wk(1, { n: 3 }), wk(2, { n: 5 })], current: true });
eq("reportDaysSVG: a bar per week with training", [count(days, '<path class="bar'), count(days, 'class="bar now this"')], [2, 1]);
check("reportDaysSVG: counts for a screen reader", days.indexOf("Training days in each of the last 3 weeks: 0, 3, 5") !== -1);

section("charts: lines");
eq("sparkSVG: nothing for one value", C.sparkSVG([5], "x"), "");
const sp = C.sparkSVG([100, 104, 103], "Strength");
check("sparkSVG: a line through every value, a dot at the end", count(sp, ",") === 3 && count(sp, "<circle") === 1 && sp.indexOf('aria-label="Strength"') !== -1, sp);
eq("sparklineSVG: nothing for one session", C.sparklineSVG([{ sets: [5] }]), "");
const sk = C.sparklineSVG([{ sets: [9, 8] }, { sets: [7] }, { sets: [5, 6] }]);
check("sparklineSVG: a dot a session, the ends labelled oldest to newest", count(sk, "<circle") === 3 && sk.indexOf(">6</text>") < sk.indexOf(">9</text>"), sk);
const sc = T.chartScale(60, 70, 4);
eq("lineChartSVG: nothing for one point", C.lineChartSVG([{ x: 0, v: 60 }], { scale: sc }), "");
const ln = C.lineChartSVG([{ x: 0, v: 60, tip: "a" }, { x: 0.5, v: 65, big: true }, { x: 1, v: 70, gap: true, tip: "c" }], { scale: sc, left: "1 Dec", right: "20 Dec", end: "70", aria: "Bench" });
eq("lineChartSVG: a line, a dotted gap, a big dot for a record", [count(ln, 'class="line"'), count(ln, 'class="line gap"'), count(ln, 'class="dot big"'), count(ln, 'class="dot"')], [1, 1, 1, 2]);
eq("lineChartSVG: tips, ends and the last value", [count(ln, 'class="hit"'), ln.indexOf(">1 Dec<") !== -1, ln.indexOf(">20 Dec<") !== -1, ln.indexOf('class="vlbl"') !== -1], [2, true, true, true]);
const avg = C.lineChartSVG([{ x: 0, v: 60, line: 61 }, { x: 1, v: 70, line: 68 }], { scale: sc });
check("lineChartSVG: an average line over quiet dots", count(avg, 'class="dot raw"') === 2, avg);

section("the week in review");
let n = 0;
const GY = (ts, exId, sets, kg, extra) => Object.assign({ id: "g" + (++n), ts, kind: "gym", exId, sets, kg: sets.map(() => kg), note: "", mts: ts, warm: null }, extra);
const WI = (ts, kg) => ({ id: "w" + (++n), ts, kind: "body", kg, waist: null, note: "", mts: ts });
const log = [];
[[2026, 11, 23], [2026, 11, 30], [2026, 12, 7], [2026, 12, 14]].forEach(([y, m, d], i) => {
  log.push(GY(D(y, m, d, 18), "bench_bb", [8, 8, 7], 60 + 2.5 * i));
  log.push(GY(D(y, m, d, 18, 30), "row_bb", [10, 9, 9], 50 + 2.5 * i));
  log.push(GY(D(y, m, d + 2, 19), "pushup_close", [12 + i, 11, 10], 0));
  log.push(GY(D(y, m, d + 2, 19, 20), "dips", [8, 8], 5 * i));
});
log.push(GY(D(2026, 12, 9, 10), "bench_db", [12, 12, 10], 10, { at: "home" }));
log.push(WI(D(2026, 11, 29, 8), 72.6), WI(D(2026, 12, 12, 8), 72.1));
log.sort((a, b) => a.ts - b.ts);
const VOL = [10, 20], idx = T.gymIndex(log);
const past = T.weekReport(log, D(2026, 12, 7, 12), VOL, NOW, idx, null);
const html = R.bodyHTML(past, { log, vol: VOL, index: idx, now: NOW });
check("no undefined, NaN or [object …] anywhere", !/undefined|NaN|\[object/.test(html), html.match(/.{60}(undefined|NaN|\[object).{20}/));
["<h4>Volume</h4>", "<h4>The last ", "<h4>Progress</h4>", "<h4>Habits</h4>", "<h5>When you train</h5>", "<h4>Body weight</h4>", "<h4>&#127968; At home</h4>"].forEach(s => {
  check("has " + s.replace(/<[^>]+>/g, ""), html.indexOf(s) !== -1);
});
eq("a past week: Week before, and This week (the next one is this week)", [html.indexOf('id="rvPrev"') !== -1, /id="rvNext">This week/.test(html)], [true, true]);
eq("tiles: four for the week, three for home", count(html, 'class="rv-tile"'), 7);
check("the week's training days, against the weeks before", html.indexOf('<span class="rv-val">2</span><span class="rv-lab">training days</span>') !== -1, html.slice(0, 900));
check("the body weight tile: the latest weigh-in, against the one before", html.indexOf('<span class="rv-val">72.1</span><span class="rv-lab">kg body weight</span><span class="rv-sub">−0.5 kg on the one before</span>') !== -1);
check("a chart for a main lift, and the body weight line", count(html, '<div class="lc"') >= 2, count(html, '<div class="lc"'));
check("the home part names the home session's bench press", html.indexOf(U.esc(benchDb.name)) !== -1 || html.indexOf("days at home") !== -1 || html.indexOf("day at home") !== -1);
eq("the grid: a row per muscle group", count(html, 'class="rv-grow" style'), M.GROUPS.length);
const cur = T.weekReport(log, D(2026, 12, 16, 12), VOL, NOW, idx, null);
const curHtml = R.bodyHTML(cur, { log, vol: VOL, index: idx, now: NOW });
eq("this week: so far, no week after", [count(curHtml, "so far this week"), curHtml.indexOf('id="rvNext"') !== -1], [2, false]);
check("this week has no home part (nothing at home in it)", curHtml.indexOf("At home") === -1);
const empty = T.weekReport([], D(2026, 12, 7, 12), VOL, NOW, T.gymIndex([]), null);
const emptyHtml = R.bodyHTML(empty, { log: [], vol: VOL, index: T.gymIndex([]), now: NOW });
check("an empty log still makes a whole review", !/undefined|NaN/.test(emptyHtml) && emptyHtml.indexOf("No weigh-ins yet") !== -1, emptyHtml.slice(0, 400));
eq("vsAvg", [R.vsAvg(3, null, ""), R.vsAvg(3, 3, ""), R.vsAvg(4.5, 3, "sets"), R.vsAvg(2, 3.3, "")],
  ["your first weeks", "as your average", "+1.5 sets on your average", "−1.3 on your average"]);

h.done(__filename);
