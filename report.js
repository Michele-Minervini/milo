/* ============================================================
   Milo — the week in review, as HTML.

   TRAINING.weekReport (training.js) works out every number of a week;
   this file writes them out: the tiles, the part done at home, the notes
   for next week, volume against the targets, the last weeks group by
   group, progress and strength, habits and when you train, and body
   weight. app.js puts the sheet's head above it (REPORT.bodyHTML) and
   wires the week buttons.

   It keeps no state: what a review needs besides weekReport's result
   (the log, the weekly targets, the gym index, now) is handed in, so
   tests/ui-test.js renders a week in Node.
   ============================================================ */

var REPORT = (function () {
  "use strict";

  var BUILD = "milo-v38";

  // Dates come from model.js, words from ui.js, charts from charts.js.
  var dayDelta = MODEL.dayDelta;
  var esc = UI.esc, tileHTML = UI.tileHTML, TROPHY = UI.TROPHY, fmtKg = UI.fmtKg, fmtInt = UI.fmtInt, fmtSets = UI.fmtSets,
      setsWord = UI.setsWord, pctText = UI.pctText, trendAmount = UI.trendAmount, shortDay = UI.shortDay,
      dayMon = UI.dayMon, groupColorVar = UI.groupColorVar, groupName = UI.groupName, exName = UI.exName,
      CHART_NAME = UI.CHART_NAME, oneSet = UI.oneSet, bandText = UI.bandText, isWeighIn = UI.isWeighIn,
      MEDAL = UI.MEDAL;
  var fromFirst = CHARTS.fromFirst, sparkSVG = CHARTS.sparkSVG, lineChartSVG = CHARTS.lineChartSVG,
      reportDaysSVG = CHARTS.reportDaysSVG;

  // A number against the weeks before: "+1.5 on your average", "same as…".
  function vsAvg(v, avg, unit) {
    if (avg === null) return "your first weeks";
    var d = Math.round((v - avg) * 10) / 10;
    if (d === 0) return "as your average";
    return (d > 0 ? "+" : "−") + Math.abs(d) + (unit ? " " + unit : "") + " on your average";
  }

  // The notes, in words.
  function reportNoteHTML(n) {
    var g = n.group ? "<b>" + esc(groupName(n.group)) + ":</b> " : "", text = "", icon = "&#8226;";
    switch (n.kind) {
      case "low":
        icon = "&#65291;";
        text = g + fmtSets(n.sets) + " of " + n.lo + "&#8211;" + n.hi + " hard sets" + (n.twice ? ", under target two weeks running" : "") +
          ". About " + fmtSets(Math.ceil(n.lo - n.sets)) + " more next week: one more exercise, or a set more on a few.";
        break;
      case "stall":
        var ex = TRAINING.exercise(n.exId);
        icon = "&#8635;";
        text = "<b>" + esc(exName(n.exId)) + ":</b> no step up in its last " + TRAINING.STALL_SESSIONS + " sessions (" + esc(bandText(ex, n.kg, n.reps)) + "). " +
          "Next time one more rep where you can; still stuck, go about 10% lighter for a week and build back up.";
        break;
      case "high":
        icon = "&#8722;";
        text = g + fmtSets(n.sets) + " hard sets, past the top of " + n.hi + ". Fine if you recover well; if it drags, a set or two fewer.";
        break;
      case "gap": text = g + "not trained for " + n.days + " days."; break;
      case "weigh": text = "No weigh-in for " + n.days + " days: <b>&#65291; Log &#8594; Weigh-in</b> keeps the body weight line going."; break;
      case "empty": text = "No training logged this week."; break;
      case "good": icon = "&#10003;"; text = "Every muscle group on target. Keep it going."; break;
      default: return "";
    }
    return '<li class="rv-note ' + n.kind + '"' + (n.group ? ' style="--area:' + groupColorVar(n.group) + '"' : "") + '><span class="rv-ni" aria-hidden="true">' + icon + "</span><span>" + text + "</span></li>";
  }

  // Volume: a row per group, the week's sets against the target band.
  function reportBarsHTML(r) {
    return '<div class="rv-bars">' + r.groups.map(function (x) {
      var max = Math.max(x.hi * 1.25, x.sets, 1);
      var pc = function (v) { return Math.min(100, v / max * 100).toFixed(1) + "%"; };
      var d = x.sets - x.prev;
      return '<div class="rv-row" style="--area:' + groupColorVar(x.group) + '">' +
        '<span class="rv-gname">' + esc(groupName(x.group)) + "</span>" +
        '<span class="rv-track" aria-hidden="true"><span class="rv-band" style="left:' + pc(x.lo) + ";width:calc(" + pc(x.hi) + " - " + pc(x.lo) + ')"></span>' +
        '<span class="rv-fill" style="width:' + pc(x.sets) + '"></span></span>' +
        '<span class="rv-num"><b>' + esc(fmtSets(x.sets)) + "</b>/" + x.lo + "&#8211;" + x.hi + "</span>" +
        '<span class="rv-meta">' + (x.days === 1 ? "1 day" : x.days + " days") + " &middot; " +
        (d === 0 ? "same as the week before" : (d > 0 ? "+" : "−") + esc(fmtSets(Math.abs(d))) + " on the week before") + "</span></div>";
    }).join("") + "</div>";
  }

  // The last weeks, group by group: each cell a week, filled by how far
  // its sets got towards the target (one hue per row: the group's).
  var ZONE_WORD = { none: "none", low: "under half the target", building: "under the target", on: "on target", above: "past the top" };

  function reportGridHTML(r, vol) {
    var weeks = r.history, last = weeks.length - 1;
    var head = '<div class="rv-grow rv-ghead"><span class="rv-gname"></span>' + weeks.map(function (w, i) {
      var d = new Date(w.start);
      return '<span class="rv-cell">' + (i === last ? (r.current ? "now" : "&#9679;") : (i % 3 === 0 ? d.getDate() + "/" + (d.getMonth() + 1) : "")) + "</span>";
    }).join("") + "</div>";
    var tg = TRAINING.targets(vol);
    var rows = MODEL.GROUPS.map(function (g) {
      return '<div class="rv-grow" style="--area:' + groupColorVar(g) + '"><span class="rv-gname">' + esc(groupName(g)) + "</span>" + weeks.map(function (w) {
        var z = w.zones[g];
        return '<span class="rv-cell z-' + z + '" title="' + esc(groupName(g) + ", week of " + shortDay(w.start) + ": " + setsWord(w.sets[g]) + " (" + ZONE_WORD[z] + ")") + '"></span>';
      }).join("") + "</div>";
    }).join("");
    var table = '<table class="visually-hidden"><caption>Hard sets per muscle group, last ' + weeks.length + " weeks</caption><tr><th>Week of</th>" +
      MODEL.GROUPS.map(function (g) { return "<th>" + esc(groupName(g)) + " (" + tg[g][0] + "&#8211;" + tg[g][1] + ")</th>"; }).join("") + "</tr>" +
      weeks.map(function (w) { return "<tr><td>" + esc(shortDay(w.start)) + "</td>" + MODEL.GROUPS.map(function (g) { return "<td>" + esc(fmtSets(w.sets[g])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>";
    return '<div class="rv-grid" aria-hidden="true">' + head + rows + "</div>" + table +
      '<div class="legend lc-legend rv-legend" aria-hidden="true"><span><i class="rv-key z-low"></i>Under half</span><span><i class="rv-key z-building"></i>Under target</span>' +
      '<span><i class="rv-key z-on"></i>On target</span><span><i class="rv-key z-above"></i>Past the top</span><span><i class="rv-key z-none"></i>None</span></div>';
  }

  // Strength, group by group: an index from 100 over the review's weeks.
  function reportStrengthHTML(r) {
    var cards = MODEL.GROUPS.map(function (g) {
      var weeks = fromFirst(r.strength[g], function (w) { return w.n > 0; });
      var vals = [100].concat(weeks.map(function (w) { return w.index; }));
      var total = weeks.length ? weeks[weeks.length - 1].index - 100 : 0;
      var enough = weeks.filter(function (w) { return w.n > 0; }).length >= 2;
      return '<div class="rv-spark" style="--area:' + groupColorVar(g) + '"><span class="rv-sname">' + esc(groupName(g)) + "</span>" +
        (enough ? '<span class="rv-spct">' + esc(pctText(total)) + "</span>" + sparkSVG(vals, "Strength for " + groupName(g) + ": " + pctText(total) + " over " + weeks.length + " weeks")
          : '<span class="rv-sempty">Not enough to compare yet</span>') + "</div>";
    }).join("");
    return '<div class="rv-sparks">' + cards + "</div>" +
      '<p class="lc-cap">Each group from 100: the exercises you repeated, each against its own last session (estimated 1-rep max for weights, reps for the rest), over the last ' + TRAINING.REVIEW_WEEKS + " weeks.</p>";
  }

  // A main lift's chart, up to the end of the week.
  function reportLiftHTML(r, l, src) {
    var ex = TRAINING.exercise(l.exId);
    if (!ex) return "";
    var tr = TRAINING.trend(src.index, l.exId, 52, src.log), pts = tr.points.filter(function (p) { return p.ts < r.end; }).slice(-26);
    if (pts.length < 2) return "";
    var est = tr.kind === "e1rm" || tr.kind === "body", weight = tr.kind !== "reps" && tr.kind !== "secs";
    var num = function (v) { return est ? Math.round(v * 2) / 2 : v; };
    var amount = function (v) { return trendAmount(tr.kind, num(v)); };
    var lo = Infinity, hi = -Infinity;
    var points = pts.map(function (p, i) {
      lo = Math.min(lo, p.value); hi = Math.max(hi, p.value);
      return { x: i / (pts.length - 1), v: p.value, big: p.record, tip: shortDay(p.ts) + ": " + amount(p.value) };
    });
    var a = pts[0], b = pts[pts.length - 1];
    var title = tr.kind === "kg" ? (ex.load === "added" ? "top added weight" : "top weight") : (CHART_NAME[tr.kind] || "").toLowerCase();
    return '<p class="rv-lift"><b>' + esc(ex.name) + "</b> &middot; " + esc(title) + "</p>" +
      '<div class="lc" style="--area:' + groupColorVar(l.group) + '">' + lineChartSVG(points, {
        scale: TRAINING.chartScale(lo, hi, weight ? Math.max(4, 0.15 * hi) : 4),
        left: dayMon(a.ts), right: dayMon(b.ts), end: weight ? fmtKg(num(b.value)) : String(b.value), h: 124,
        aria: ex.name + ", " + title + ", last " + pts.length + " sessions: from " + amount(a.value) + " to " + amount(b.value) + "."
      }) + "</div>";
  }

  // Parts of the day and weekdays, Monday first, as TRAINING.weekReport counts them.
  var DAY_PART_NAMES = ["Morning", "Afternoon", "Evening", "Night"];
  var WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  // When sessions began: weekdays down, parts of the day across, a dot as
  // big as how often.
  function reportWhenHTML(r) {
    var max = 0, best = null;
    r.when.forEach(function (row, d) { row.forEach(function (n, p) { if (n > max) { max = n; best = [d, p]; } }); });
    if (!max) return '<p class="empty-line">Sessions logged afterwards for an earlier day don&#8217;t say when they were done, so there is nothing to show yet.</p>';
    var head = '<div class="rv-wrow rv-whead"><span></span>' + DAY_PART_NAMES.map(function (n) { return "<span>" + n + "</span>"; }).join("") + "</div>";
    var rows = r.when.map(function (row, d) {
      return '<div class="rv-wrow"><span class="rv-wday">' + WEEKDAY_SHORT[d] + "</span>" + row.map(function (n, p) {
        var size = n ? Math.round(8 + 18 * Math.sqrt(n / max)) : 4;
        return '<span class="rv-wcell"><i class="' + (n ? "on" : "") + '" style="width:' + size + "px;height:" + size + 'px" title="' +
          esc(WEEKDAY_SHORT[d] + " " + DAY_PART_NAMES[p].toLowerCase() + ": " + n + (n === 1 ? " session" : " sessions")) + '"></i></span>';
      }).join("") + "</div>";
    }).join("");
    var long = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    return '<div class="rv-when" role="img" aria-label="' + esc("When your sessions began over the last " + TRAINING.REVIEW_WEEKS + " weeks. Most often " + long[best[0]] + " " + DAY_PART_NAMES[best[1]].toLowerCase() + ".") + '">' +
      head + rows + "</div>" +
      '<p class="lc-cap">Most often: ' + long[best[0]] + " " + DAY_PART_NAMES[best[1]].toLowerCase() + ", over the last " + TRAINING.REVIEW_WEEKS + " weeks. Morning is from 5, afternoon from 12, evening from 17, night from 22.</p>";
  }

  // The latest weigh-in, and the body weight's line over the review's weeks.
  function reportBodyHTML(r, log) {
    if (!r.body) return '<p class="empty-line">No weigh-ins yet. <b>&#65291; Log &#8594; Weigh-in</b>, once a week.</p>';
    var from = TRAINING.addWeeks(r.start, -(TRAINING.REVIEW_WEEKS - 1));
    var ws = log.filter(function (e) { return isWeighIn(e) && e.ts >= from && e.ts < r.end; }).sort(function (a, b) { return a.ts - b.ts; });
    var line = "";
    if (ws.length >= 2) {
      var span = Math.max(1, dayDelta(from, r.end - 1)), lo = Infinity, hi = -Infinity;
      var pts = ws.map(function (e) { lo = Math.min(lo, e.kg); hi = Math.max(hi, e.kg); return { x: dayDelta(from, e.ts) / span, v: e.kg, tip: shortDay(e.ts) + ": " + fmtKg(e.kg) + " kg" }; });
      line = '<div class="lc" style="--area:var(--accent)">' + lineChartSVG(pts, {
        scale: TRAINING.chartScale(lo, hi, 4), left: dayMon(from), right: dayMon(r.end - 1), h: 124,
        aria: "Body weight over the last " + TRAINING.REVIEW_WEEKS + " weeks: from " + fmtKg(ws[0].kg) + " kg to " + fmtKg(ws[ws.length - 1].kg) + " kg."
      }) + "</div>";
    }
    return '<p class="rv-bodyline"><b>' + esc(fmtKg(r.body.kg)) + " kg</b> on " + esc(shortDay(r.body.ts)) +
      (r.body.change !== null ? " &middot; " + (r.body.change === 0 ? "same as the weigh-in before" : (r.body.change > 0 ? "+" : "−") + esc(fmtKg(Math.abs(r.body.change))) + " kg on the one before") : "") + "</p>" + line;
  }

  // The review's part for a week with something done at home in it: days,
  // kilos moved (against the week before, home weeks only), what was set
  // there and the weekly goal.
  function reportHomeHTML(r) {
    var hm = r.home;
    if (!hm) return "";
    var kgSub = hm.prevKg === null ? "the first week at home"
      : (hm.prevKg > 0 ? (function () {
          var ch = Math.round((hm.kg - hm.prevKg) / hm.prevKg * 100);
          return (ch > 0 ? "+" : (ch < 0 ? "&#8722;" : "")) + Math.abs(ch) + "% on the week before";
        })() : "0 kg the week before");
    var nHome = hm.bests.filter(function (b) { return b.home; }).length, nRec = hm.bests.length - nHome;
    var bestSub = !hm.bests.length ? "none this week" : [nHome ? nHome + (nHome === 1 ? " home best" : " home bests") : "",
      nRec ? nRec + (nRec === 1 ? " record" : " records") : ""].filter(Boolean).join(", ");
    var bests = hm.bests.map(function (b) {
      var ex = TRAINING.exercise(b.exId);
      return '<li><span class="rv-ni" aria-hidden="true">' + (b.home ? MEDAL : TROPHY) + "</span><span><b>" + esc(exName(b.exId)) + "</b> &middot; " +
        esc(oneSet(ex, b.kg, b.reps)) + (b.home ? " &middot; home best" : " &middot; record") + " &middot; " + esc(shortDay(b.ts)) + "</span></li>";
    }).join("");
    var g = hm.goal, gTile = "";
    if (g) {
      var unit = g.k === "days" ? (g.n === 1 ? " day" : " days") : (g.k === "reps" ? " reps" : " kg");
      gTile = tileHTML(esc(fmtInt(g.done)), "of " + esc(fmtInt(g.n)) + unit,
        (g.met ? "&#10003; weekly goal met" : (r.current ? "weekly goal, so far" : "weekly goal")) + (g.k === "reps" ? " &middot; " + esc(exName(g.ex)) : ""));
    }
    return "<h4>&#127968; At home</h4>" +
      '<div class="rv-tiles">' +
      tileHTML(String(hm.days), hm.days === 1 ? "day at home" : "days at home", esc(fmtInt(hm.sets)) + (hm.sets === 1 ? " set" : " sets")) +
      tileHTML(esc(fmtInt(hm.kg)), "kg moved at home", kgSub) +
      tileHTML(String(hm.bests.length), hm.bests.length === 1 ? "best set at home" : "bests set at home", bestSub) +
      gTile + "</div>" +
      (bests ? '<ul class="rv-notes rv-recs">' + bests + "</ul>" : "") +
      '<p class="lc-cap">Kilos moved: reps &#215; kg of home sessions, push-ups, pull-ups and dips with your body weight, set against home weeks only. ' +
      "Dumbbell work done at home stays out of the gym numbers below; a home best (" + MEDAL + ") is a set with weights heavier than any before at home, or with more reps at the heaviest.</p>";
  }

  // The review under the sheet's head, for r = TRAINING.weekReport(…).
  // src: what r was worked out from — { log, vol (the weekly targets),
  // index (TRAINING.gymIndex of the log), now }.
  function bodyHTML(r, src) {
    var now = src.now;
    var thisWeek = r.current, canNext = !thisWeek;
    var recs = r.records.map(function (x) {
      var ex = TRAINING.exercise(x.exId);
      return '<li><span class="rv-ni" aria-hidden="true">' + TROPHY + "</span><span><b>" + esc(exName(x.exId)) + "</b> &middot; " + esc(oneSet(ex, x.kg, x.reps)) + " &middot; " + esc(shortDay(x.ts)) + "</span></li>";
    }).join("");
    var prog = MODEL.GROUPS.map(function (g) {
      var p = r.progress[g], n = p.up + p.same + p.down;
      if (!n) return "";
      var bits = [];
      if (p.up) bits.push(p.up + " up");
      if (p.same) bits.push(p.same + " the same");
      if (p.down) bits.push(p.down + " down");
      return '<div class="rv-prow" style="--area:' + groupColorVar(g) + '"><span class="rv-gname">' + esc(groupName(g)) + "</span><span>" + bits.join(" &middot; ") + "</span></div>";
    }).join("");
    var lifts = r.lifts.map(function (l) { return reportLiftHTML(r, l, src); }).join("");
    var avgDays = r.perWeek.filter(function (w) { return w.n > 0; }).length;
    return '<div class="sheet-body volinfo report">' +
      '<div class="rv-nav"><button type="button" class="btn" id="rvPrev">&#8249; Week before</button>' +
      (canNext ? '<button type="button" class="btn" id="rvNext">' + (r.end > TRAINING.addWeeks(now, -1) ? "This week" : "Week after") + " &#8250;</button>" : "") + "</div>" +
      '<div class="rv-tiles">' +
      // A week under way isn't set against whole weeks.
      tileHTML(String(r.workouts), r.workouts === 1 ? "training day" : "training days", thisWeek ? "so far this week" : esc(vsAvg(r.workouts, r.workoutsAvg, ""))) +
      tileHTML(esc(fmtSets(r.sets)), "hard sets", thisWeek ? "so far this week" : esc(vsAvg(r.sets, r.setsAvg, ""))) +
      tileHTML(String(r.records.length), r.records.length === 1 ? "record" : "records", r.streak ? "streak: " + r.streak + (r.streak === 1 ? " week" : " weeks") : "no streak yet") +
      tileHTML(r.body ? esc(fmtKg(r.body.kg)) : "&#8212;", "kg body weight", r.body ? (r.body.change !== null ? (r.body.change > 0 ? "+" : (r.body.change < 0 ? "−" : "")) + esc(fmtKg(Math.abs(r.body.change))) + " kg on the one before" : "latest weigh-in") : "no weigh-in") +
      "</div>" +
      reportHomeHTML(r) +
      (r.notes.length ? "<h4>" + (thisWeek ? "Worth a look" : "For next week") + '</h4><ul class="rv-notes">' + r.notes.map(reportNoteHTML).join("") + "</ul>" : "") +
      "<h4>Volume</h4>" + reportBarsHTML(r) +
      '<p class="lc-cap">Hard sets against your target (the shaded band); days with a hard set for the group, and the change on the week before.</p>' +
      "<h4>The last " + r.history.length + " weeks</h4>" + reportGridHTML(r, src.vol) +
      "<h4>Progress</h4>" +
      (recs ? '<ul class="rv-notes rv-recs">' + recs + "</ul>" : "") +
      (prog ? '<div class="rv-prog">' + prog + "</div>" + '<p class="lc-cap">Gym exercises against their last session before this week: a heavier top weight, or more reps at the same.</p>' : "") +
      reportStrengthHTML(r) + lifts +
      "<h4>Habits</h4>" + reportDaysSVG(r) +
      '<p class="lc-cap">Training days a week' + (avgDays ? ", " + (Math.round(r.perWeek.reduce(function (s2, w) { return s2 + w.n; }, 0) / avgDays * 10) / 10) + " on average in the weeks you trained" : "") +
      ". Streak: " + r.streak + (r.streak === 1 ? " week" : " weeks") + " in a row with " + TRAINING.STREAK_WORKOUTS + " or more.</p>" +
      "<h5>When you train</h5>" + reportWhenHTML(r) +
      "<h4>Body weight</h4>" + reportBodyHTML(r, src.log) +
      "</div>";
  }
  return {
    BUILD: BUILD,
    vsAvg: vsAvg,
    reportNoteHTML: reportNoteHTML,
    reportBarsHTML: reportBarsHTML,
    ZONE_WORD: ZONE_WORD,
    reportGridHTML: reportGridHTML,
    reportStrengthHTML: reportStrengthHTML,
    reportLiftHTML: reportLiftHTML,
    DAY_PART_NAMES: DAY_PART_NAMES,
    WEEKDAY_SHORT: WEEKDAY_SHORT,
    reportWhenHTML: reportWhenHTML,
    reportBodyHTML: reportBodyHTML,
    reportHomeHTML: reportHomeHTML,
    bodyHTML: bodyHTML
  };
})();
