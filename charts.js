/* ============================================================
   Milo — bar and line charts, as SVG text.

   The kilos moved at home (movedBarsSVG), a muscle group's last weeks
   against its target (eightWeeksSVG), training days a week in the week
   in review (reportDaysSVG), an exercise's or the body weight's sessions
   (lineChartSVG), and two small lines without axes (sparkSVG,
   sparklineSVG). The radar charts have their own file, radar.js.

   Each function takes numbers and returns markup that style.css colours
   (bar, now, band, grid, tick, line, dot…). No state and no page, so
   tests/ui-test.js draws them in Node.
   ============================================================ */

var CHARTS = (function () {
  "use strict";

  var BUILD = "milo-v37";

  // Words, dates and numbers come from ui.js.
  var esc = UI.esc, fmtInt = UI.fmtInt, fmtSets = UI.fmtSets, setsWord = UI.setsWord, dayMonth = UI.dayMonth,
      shortDay = UI.shortDay, groupName = UI.groupName, topSet = UI.topSet;

  // A chart bar with rounded top corners, from the baseline B up to top, as
  // an SVG path with its hover text (already escaped).
  function barPath(cls, x, bw, top, B, radius, title) {
    var rr = Math.min(radius, B - top);
    return '<path class="' + cls + '" d="M' + x.toFixed(1) + "," + B + " V" + (top + rr).toFixed(1) +
      " Q" + x.toFixed(1) + "," + top.toFixed(1) + " " + (x + rr).toFixed(1) + "," + top.toFixed(1) +
      " H" + (x + bw - rr).toFixed(1) + " Q" + (x + bw).toFixed(1) + "," + top.toFixed(1) + " " + (x + bw).toFixed(1) + "," + (top + rr).toFixed(1) +
      " V" + B + ' Z"><title>' + title + "</title></path>";
  }

  // A chart's weeks from the first one with something in it (has: the test).
  function fromFirst(weeks, has) {
    for (var i = 0; i < weeks.length; i++) if (has(weeks[i])) return weeks.slice(i);
    return [];
  }

  // A small line: a strength index or a week's count, no axes.
  function sparkSVG(vals, label) {
    if (vals.length < 2) return "";
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (hi - lo < 2) { lo -= 1; hi += 1; }
    var W = 120, H = 36, P = 3;
    var pts = vals.map(function (v, i) {
      return (P + (W - 2 * P) * i / (vals.length - 1)).toFixed(1) + "," + (H - P - (H - 2 * P) * (v - lo) / (hi - lo)).toFixed(1);
    });
    var lastPt = pts[pts.length - 1].split(",");
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(label) + '"><polyline class="sp-line" points="' + pts.join(" ") + '"/>' +
      '<circle class="sp-end" cx="' + lastPt[0] + '" cy="' + lastPt[1] + '" r="3"/></svg>';
  }

  // A skill exercise's top set over its sessions, newest last, with the
  // first and last values written at the ends.
  function sparklineSVG(entries) {
    var arr = entries.slice().reverse().map(topSet); // oldest -> newest
    if (arr.length < 2) return "";
    var w = 240, h = 46, pad = 5;
    var max = Math.max.apply(null, arr), min = Math.min.apply(null, arr);
    var flat = (max === min);
    var range = flat ? 1 : (max - min);
    var pts = arr.map(function (v, i) {
      var x = pad + (w - 2 * pad) * (i / (arr.length - 1));
      // An all-equal series sits on the mid-line rather than flat on the floor.
      var frac = flat ? 0.5 : ((v - min) / range);
      var y = h - pad - (h - 2 * pad) * frac;
      return { x: x, y: y, v: v };
    });
    var line = pts.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
    var dots = pts.map(function (p, i) {
      // Keep the label inside the box so it can't collide with the heading above.
      var ly = Math.max(p.y - 6, 9);
      var lbl = (i === 0 || i === pts.length - 1) ? '<text class="spark-lbl" x="' + p.x.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (i === 0 ? "start" : "end") + '">' + p.v + "</text>" : "";
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="2.6"/>' + lbl;
    }).join("");
    // No preserveAspectRatio="none": that stretched the dots and labels into ovals.
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" width="100%" height="' + h + '" role="img" aria-label="Top set over time"><polyline points="' + line + '"/>' + dots + "</svg>";
  }

  // points: oldest first, each { x (0–1, the caller's), v, line (the line's
  // value when it isn't the dot's: an average), big (a record day), gap (the
  // stretch arriving here is dotted: a long break), tip (hover text) }.
  // opts: { scale (TRAINING.chartScale), aria, left, right (words under the
  // two ends), end (the last value as text, written to the right of the last
  // point so it can never sit on the line), h }.
  // No width/height attributes and no preserveAspectRatio: the box scales as
  // a whole (style.css, .lc svg), so dots stay round and the type matches
  // the 8-week chart. The axis does not start at zero, so there is no filled
  // area and no base line. "" for fewer than 2 usable points.
  function lineChartSVG(points, opts) {
    var o = opts || {}, sc = o.scale;
    var pts = (Array.isArray(points) ? points : []).filter(function (p) { return p && isFinite(p.v) && isFinite(p.x); });
    if (pts.length < 2 || !sc || !(sc.hi > sc.lo)) return "";
    var W = 300, H = o.h || 146, T = 18, B = H - 22, L = 32;
    var R = W - (o.end ? 44 : 10), PL = L + 8;
    var f = function (n) { return n.toFixed(1); };
    var X = function (p) { return PL + (R - PL) * Math.min(1, Math.max(0, p.x)); };
    var Y = function (v) { return B - (B - T) * (Math.min(sc.hi, Math.max(sc.lo, v)) - sc.lo) / (sc.hi - sc.lo); };
    var split = pts.some(function (p) { return isFinite(p.line); });   // the line is an average, not the dots
    var lv = function (p) { return split && isFinite(p.line) ? p.line : p.v; };
    var s = "";
    sc.ticks.forEach(function (t) {
      s += '<line class="grid" x1="' + L + '" x2="' + (R + 6) + '" y1="' + f(Y(t)) + '" y2="' + f(Y(t)) + '"/>' +
        '<text class="tick" x="' + (L - 5) + '" y="' + f(Y(t) + 4) + '" text-anchor="end">' + esc(t) + "</text>";
    });
    var dot = function (p) {
      return '<circle class="dot' + (split ? " raw" : (p.big ? " big" : "")) + '" cx="' + f(X(p)) + '" cy="' + f(Y(p.v)) +
        '" r="' + (split ? 2 : (p.big ? 4 : 2.75)) + '"/>';
    };
    // Filled dots last, so a hollow neighbour never covers one.
    var dots = pts.filter(function (p) { return !p.big; }).map(dot).join("") + pts.filter(function (p) { return p.big; }).map(dot).join("");
    if (split) s += dots;                 // quiet dots UNDER an average line
    var run = [];
    var flush = function () { if (run.length > 1) s += '<polyline class="line" points="' + run.join(" ") + '"/>'; run = []; };
    pts.forEach(function (p, i) {
      if (i && p.gap) {
        var q = pts[i - 1];
        flush();
        s += '<line class="line gap" x1="' + f(X(q)) + '" y1="' + f(Y(lv(q))) + '" x2="' + f(X(p)) + '" y2="' + f(Y(lv(p))) + '"/>';
      }
      run.push(f(X(p)) + "," + f(Y(lv(p))));
    });
    flush();
    if (!split) s += dots;                // markers ON the line
    if (o.left) s += '<text class="tick" x="' + L + '" y="' + (B + 16) + '" text-anchor="start">' + esc(o.left) + "</text>";
    if (o.right) s += '<text class="tick" x="' + (R + 6) + '" y="' + (B + 16) + '" text-anchor="end">' + esc(o.right) + "</text>";
    var last = pts[pts.length - 1];
    if (o.end) s += '<text class="vlbl" x="' + f(X(last) + 8) + '" y="' + f(Y(lv(last)) + 4) + '" text-anchor="start">' + esc(o.end) + "</text>";
    pts.forEach(function (p) {
      if (p.tip) s += '<circle class="hit" cx="' + f(X(p)) + '" cy="' + f(Y(p.v)) + '" r="6"><title>' + esc(p.tip) + "</title></circle>";
    });
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.aria || "") + '">' + s + "</svg>";
  }

  // The kilos moved at home each week, as bars (this week lighter while it
  // is under way).
  function movedBarsSVG(weeks) {
    var max = Math.max(1, Math.max.apply(null, weeks.map(function (w) { return w.kg; })));
    var W = 300, L = 4, B = 84, TOPY = 18, slot = (W - L) / Math.max(weeks.length, 4), bw = Math.min(44, Math.max(6, slot - 8));
    var y = function (v) { return B - (B - TOPY) * v / max; };
    var s = "";
    weeks.forEach(function (w, i) {
      var x = L + slot * i + (slot - bw) / 2, now = i === weeks.length - 1, d = new Date(w.ts);
      if (w.kg > 0) {
        var top = y(w.kg);
        s += barPath("bar" + (now ? " now" : ""), x, bw, top, B, 3, "Week of " + esc(shortDay(w.ts)) + ": " + fmtInt(w.kg) + " kg") +
          '<text class="vlbl" x="' + (x + bw / 2).toFixed(1) + '" y="' + (top - 5).toFixed(1) + '" text-anchor="middle">' + (w.kg >= 10000 ? (Math.round(w.kg / 100) / 10) + "t" : fmtInt(w.kg)) + "</text>";
      }
      s += '<text class="tick' + (now ? " nowlbl" : "") + '" x="' + (x + bw / 2).toFixed(1) + '" y="' + (B + 16) + '" text-anchor="middle">' + (now ? "now" : dayMonth(d)) + "</text>";
    });
    s += '<line class="base" x1="' + L + '" y1="' + B + '" x2="' + W + '" y2="' + B + '"/>';
    return '<div class="wk8 homebars" style="--area:var(--accent)"><svg viewBox="0 0 ' + W + ' 106" role="img" aria-label="' +
      esc("Kilos moved at home, week by week: " + weeks.map(function (w) { return shortDay(w.ts) + " " + fmtInt(w.kg) + " kg"; }).join(", ")) + '">' + s + "</svg></div>";
  }

  // A muscle group's hard sets in each of the last weeks, against its
  // target band (the group's sheet).
  function eightWeeksSVG(g, weeks, lo, hi) {
    var vals = weeks.map(function (w) { return w.sets[g] || 0; });
    var max = Math.max(hi * 1.25, Math.max.apply(null, vals));
    var W = 300, L = 24, B = 124, TOPY = 18, slot = (W - L) / weeks.length, bw = 20;
    var y = function (v) { return B - (B - TOPY) * v / max; };
    var s = '<rect class="band" x="' + L + '" y="' + y(hi).toFixed(1) + '" width="' + (W - L) + '" height="' + (y(lo) - y(hi)).toFixed(1) + '"/>' +
      '<line class="band-edge" x1="' + L + '" x2="' + W + '" y1="' + y(hi).toFixed(1) + '" y2="' + y(hi).toFixed(1) + '"/>' +
      '<line class="band-edge" x1="' + L + '" x2="' + W + '" y1="' + y(lo).toFixed(1) + '" y2="' + y(lo).toFixed(1) + '"/>' +
      '<text class="tick" x="' + (L - 5) + '" y="' + (y(hi) + 4).toFixed(1) + '" text-anchor="end">' + hi + "</text>" +
      '<text class="tick" x="' + (L - 5) + '" y="' + (y(lo) + 4).toFixed(1) + '" text-anchor="end">' + lo + "</text>";
    weeks.forEach(function (w, i) {
      var x = L + slot * i + (slot - bw) / 2, v = vals[i], now = i === weeks.length - 1;
      if (v > 0) {
        var top = y(v);
        s += barPath("bar" + (now ? " now" : ""), x, bw, top, B, 4, "Week of " + esc(shortDay(w.start)) + ": " + esc(setsWord(v)));
      }
      if (now) s += '<text class="vlbl" x="' + (x + bw / 2).toFixed(1) + '" y="' + (y(v) - 5).toFixed(1) + '" text-anchor="middle">' + esc(fmtSets(v)) + "</text>";
      var d = new Date(w.start);
      var lbl = now ? "now" : (i % 2 === 0 ? dayMonth(d) : "");
      if (lbl) s += '<text class="tick' + (now ? " nowlbl" : "") + '" x="' + (x + bw / 2).toFixed(1) + '" y="' + (B + 16) + '" text-anchor="middle">' + lbl + "</text>";
    });
    s += '<line class="base" x1="' + L + '" y1="' + B + '" x2="' + W + '" y2="' + B + '"/>';
    var aria = "Hard sets for " + groupName(g) + " in each of the last " + weeks.length + " weeks: " + weeks.map(function (w, i) {
      return (i === weeks.length - 1 ? "this week so far " : "week of " + shortDay(w.start) + " ") + fmtSets(vals[i]);
    }).join(", ");
    return '<svg viewBox="0 0 ' + W + ' 146" role="img" aria-label="' + esc(aria) + '">' + s + "</svg>";
  }

  // Training days a week: one bar a week.
  function reportDaysSVG(r) {
    var weeks = r.perWeek, max = Math.max(4, Math.max.apply(null, weeks.map(function (w) { return w.n; })));
    var W = 300, L = 20, B = 96, TOPY = 12, slot = (W - L) / weeks.length, bw = Math.max(4, slot - 3);
    var y = function (v) { return B - (B - TOPY) * v / max; };
    var s = "";
    for (var t = 0; t <= max; t += 2) {
      s += '<line class="grid" x1="' + L + '" x2="' + W + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '"/>' +
        '<text class="tick" x="' + (L - 5) + '" y="' + (y(t) + 4).toFixed(1) + '" text-anchor="end">' + t + "</text>";
    }
    weeks.forEach(function (w, i) {
      var x = L + slot * i + (slot - bw) / 2, now = i === weeks.length - 1;
      if (w.n > 0) {
        var top = y(w.n);
        s += barPath("bar" + (now && r.current ? " now" : "") + (now ? " this" : ""), x, bw, top, B, 3, "Week of " + esc(shortDay(w.start)) + ": " + w.n + (w.n === 1 ? " training day" : " training days"));
      }
    });
    var d0 = new Date(weeks[0].start);
    s += '<line class="base" x1="' + L + '" y1="' + B + '" x2="' + W + '" y2="' + B + '"/>' +
      '<text class="tick" x="' + L + '" y="' + (B + 16) + '" text-anchor="start">' + dayMonth(d0) + "</text>" +
      '<text class="tick" x="' + W + '" y="' + (B + 16) + '" text-anchor="end">' + (r.current ? "this week" : "that week") + "</text>";
    return '<div class="wk8 rv-days" style="--area:var(--accent)"><svg viewBox="0 0 ' + W + ' 118" role="img" aria-label="' +
      esc("Training days in each of the last " + weeks.length + " weeks: " + weeks.map(function (w) { return w.n; }).join(", ")) + '">' + s + "</svg></div>";
  }

  return {
    BUILD: BUILD,
    barPath: barPath,
    fromFirst: fromFirst,
    sparkSVG: sparkSVG,
    sparklineSVG: sparklineSVG,
    lineChartSVG: lineChartSVG,
    movedBarsSVG: movedBarsSVG,
    eightWeeksSVG: eightWeeksSVG,
    reportDaysSVG: reportDaysSVG
  };
})();
