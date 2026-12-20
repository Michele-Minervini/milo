/* ============================================================
   Milo — the shared pieces the screens are written with.

   Plain functions with no state: escaping, numbers, days and dates
   ("Sun 20 Dec"), the names and colours of muscle groups and exercises,
   sets in words ("8, 8, 7 × 60 kg"), the picker's search keys, and a few
   small pieces of HTML (the target bar, the day dots, the note button,
   the day chips, the seconds stepper, a picker row).

   app.js uses them under the same names (the aliases at its top), and so
   do charts.js and report.js. Nothing here touches the page or storage,
   so tests/ui-test.js runs it in Node. Dates are local time, as
   everywhere in Milo.
   ============================================================ */

var UI = (function () {
  "use strict";

  var BUILD = "milo-v38";

  // Dates and limits come from model.js.
  var nowMs = MODEL.nowMs, pad2 = MODEL.pad2, dateStr = MODEL.dateStr, dateFromKey = MODEL.dateFromKey,
      startOfDay = MODEL.startOfDay, addDays = MODEL.addDays, dayDelta = MODEL.dayDelta;
  var LIM = MODEL.LIMITS;

  /* ---------- Escaping, icons and the record mark ---------- */

  // Safe for both text and attribute contexts (escapes quotes too).
  function esc(s) {
    return String(s)
      .replace(/&(?!#?\w+;)/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function ico(html) { return '<span class="ico" aria-hidden="true">' + html + "</span>"; }
  // A record is one mark everywhere: the trophy, with words for a screen reader.
  var TROPHY = "&#127942;", SCALES = "&#9878;&#65039;", MEDAL = "&#127941;", GOAL = "&#127919;";
  // (Not ico(): its right margin would open a gap before a comma after it.)
  function recMark() { return '<span aria-hidden="true">' + TROPHY + '</span><span class="visually-hidden">, a record</span>'; }

  /* ---------- Numbers ---------- */

  // "62.5", "43.25": kilos to the hundredth, without trailing zeros.
  function fmtKg(x) { return String(Math.round(x * 100) / 100); }
  // "4,320": a whole number with thousands apart.
  function fmtInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function fmtSets(n) { return TRAINING.fmtSets(n); }
  function setsWord(n) { return fmtSets(n) + (n === 1 ? " set" : " sets"); }

  // "+4%", "−1.5%", "0%": a change in per cent — one decimal under 10.
  function pctText(x) {
    var a = Math.abs(x) < 9.95 ? Math.round(x * 10) / 10 : Math.round(x);
    return a === 0 ? "0%" : (a < 0 ? "−" : "+") + Math.abs(a) + "%";
  }

  // "+0.4 kg", "−0.4 kg" (a real minus sign). No arrows and no colours for a
  // body measure: neither direction is good or bad by itself.
  function signed(x, unit) { return (x < 0 ? "\u2212" : "+") + fmtKg(Math.abs(x)) + " " + unit; }

  // A trend's value in words: "62.5 kg", "45 sec", "1 rep", "12 reps".
  function trendAmount(kind, v) {
    if (kind === "secs") return v + " sec";
    if (kind === "reps") return v + (v === 1 ? " rep" : " reps");
    return fmtKg(v) + " kg";
  }

  // "1:05": a clock's minutes and seconds.
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return Math.floor(sec / 60) + ":" + pad2(sec % 60);
  }

  // Clock format reads badly mid-sentence ("hold 0:30"), so prose gets this.
  function fmtDuration(sec) {
    sec = Math.max(0, Math.round(sec));
    if (sec < 60) return sec + " seconds";
    var m = Math.floor(sec / 60), s = sec % 60;
    var mins = m + (m === 1 ? " minute" : " minutes");
    return s ? mins + " " + s + "s" : mins;
  }

  // −/＋ on a stepper: to the next multiple of step up or down (from 23, ＋5
  // is 25 and −5 is 20). The margin keeps 2.5 / 0.5 = 4.999… on 5.
  function snapStep(cur, step, dir) {
    return dir > 0 ? Math.floor(cur / step + 1e-9) * step + step : Math.ceil(cur / step - 1e-9) * step - step;
  }

  // A typed number of sets, kept within what can be stored.
  function clampSets(v, fallback) {
    if (v === "" || v == null) return fallback;
    var n = Math.round(Number(v));
    return isFinite(n) ? Math.min(LIM.quickSets[1], Math.max(LIM.quickSets[0], n)) : fallback;
  }

  // A typed weight ("62,5" works too) as kilos, 0 for nothing or nonsense;
  // kgTypedBad: something was typed, and it isn't a number.
  function parseKgInput(v) {
    var n = MODEL.parseKg(String(v == null ? "" : v));
    return isFinite(n) && n > 0 ? MODEL.roundKg(n) : 0;
  }

  function kgTypedBad(v) { return String(v).trim() !== "" && !isFinite(MODEL.parseKg(String(v))); }

  /* ---------- Days and dates ---------- */

  var DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MON_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MON_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // One date style everywhere, whatever the device's language: "20 Dec",
  // "Sun 20 Dec", "Sunday 20 December", with the year once it isn't this one
  // (dayMon, dayYear, dayHead).
  function dayMonth(ts) { var d = new Date(ts); return d.getDate() + " " + MON_SHORT[d.getMonth()]; }

  function shortDay(ts) { return DOW_SHORT[new Date(ts).getDay()] + " " + dayMonth(ts); }
  function longDay(ts) { var d = new Date(ts); return DOW_LONG[d.getDay()] + " " + d.getDate() + " " + MON_LONG[d.getMonth()]; }

  // "Today", "Yesterday", else "Tue 22 Sep".
  function dayLabel(ts) {
    var k = dateStr(ts), t0 = startOfDay(nowMs());
    if (k === dateStr(t0.getTime())) return "Today";
    if (k === dateStr(addDays(t0, -1).getTime())) return "Yesterday";
    return shortDay(ts);
  }

  function agoPhrase(ts) {
    var d = dayDelta(ts, nowMs());
    return d <= 0 ? "today" : (d === 1 ? "yesterday" : d + " days ago");
  }

  // A date that may be far back: "Mon 3 Aug", with the year once it isn't this one.
  function dayYear(ts) {
    var y = new Date(ts).getFullYear();
    return shortDay(ts) + (y === new Date(nowMs()).getFullYear() ? "" : " " + y);
  }

  // "3 Aug", with the year once it isn't this one.
  function dayMon(ts) {
    var y = new Date(ts).getFullYear();
    return dayMonth(ts) + (y === new Date(nowMs()).getFullYear() ? "" : " " + y);
  }

  // "Today", "Yesterday", else the day — with its year once that isn't this one.
  function dayHead(ts) {
    var l = dayLabel(ts);
    return l === shortDay(ts) ? dayYear(ts) : l;
  }

  // "−0.4 kg since Mon 28 Sep", "Same as Mon 28 Sep" — never "−0 kg".
  function changeSince(change, ts, unit) {
    return change === 0 ? "Same as " + dayYear(ts) : signed(change, unit) + " since " + dayYear(ts);
  }

  // "just now", "5 minutes ago", "2 hours ago", else the date (the last sync).
  function agoText(ts) {
    var mins = Math.floor((nowMs() - ts) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return mins + (mins === 1 ? " minute ago" : " minutes ago");
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? " hour ago" : " hours ago");
    return "on " + dateStr(ts);
  }

  // Today, yesterday and the day before, as date keys.
  function quickDays() {
    var t = startOfDay(nowMs());
    return {
      today: dateStr(t.getTime()),
      yesterday: dateStr(addDays(t, -1).getTime()),
      before: dateStr(addDays(t, -2).getTime())
    };
  }

  // When a quick entry happened: now if it's for today, else midday of that
  // day (clear of midnight and of daylight-saving jumps, which are at night).
  function quickTs(key) {
    if (key === dateStr(nowMs())) return nowMs();
    var d = new Date(dateFromKey(key));
    d.setHours(12, 0, 0, 0);
    return d.getTime();
  }

  // Which day chip a draft's date is, right now.
  function quickMode(d) {
    var k = quickDays();
    return d.pick ? "pick" : (d.date === k.today ? "today" : (d.date === k.yesterday ? "yesterday" : "pick"));
  }

  /* ---------- Names and colours ---------- */

  // Muscle groups: colour tokens in style.css (--g-*), names in data.js.
  function groupColorVar(g) { return "var(--g-" + g + ")"; }
  function groupName(g) { return (GROUP_INFO[g] && GROUP_INFO[g].name) || g; }
  function areaColorVar(a) { return "var(--c-" + a.id + ")"; }
  // A skill area's short name, and a step's standard in words.
  function shortAreaName(a) {
    return a.id === "hspu" ? "Handstands" : a.name;
  }
  function stdLabelFor(area, stepIdx, stdIdx) {
    return area.steps[stepIdx].standards[stdIdx - 1].label;
  }

  // An exercise's name and colour (its muscle group's), by id or as an exercise.
  function exName(exId) {
    var ex = TRAINING.exercise(exId);
    return ex ? ex.name : "Unknown exercise";
  }

  function exColor(ex) { return ex ? groupColorVar(ex.p) : "var(--axis)"; }

  // "Chest · helps arms, shoulders · dumbbells · kg per hand"
  function exSubline(ex) {
    if (!ex) return "";
    var bits = [groupName(ex.p)];
    if (ex.s && ex.s.length) bits.push("helps " + ex.s.map(function (g) { return groupName(g).toLowerCase(); }).join(", "));
    bits.push(EQUIP_NAME[ex.equip] || ex.equip);
    if (ex.perHand) bits.push("kg per hand");
    if (ex.load === "assist") bits.push("kg = assistance");
    if (ex.load === "added") bits.push("kg = added weight");
    return bits.map(esc).join(" &middot; ");
  }

  // Equipment in words, and what each kind of exercise chart plots.
  var EQUIP_NAME = { barbell: "barbell", dumbbell: "dumbbells", machine: "machine", cable: "cable", kettlebell: "kettlebell", bodyweight: "bodyweight", other: "other" };
  var CHART_NAME = { e1rm: "Estimated 1-rep max", body: "Estimated 1-rep max, body weight in", assist: "Help from the machine", reps: "Most reps in a set", secs: "Longest set" };

  /* ---------- Sets in words ---------- */

  // Whether an exercise's sets have weights (no exercise: say yes), and what
  // its sets count.
  function hasKg(ex) { return !ex || ex.load !== "bw"; }
  function repUnit(ex) { return ex && ex.timed ? "sec" : "reps"; }
  // "8–12", or "40" for a range that is one number (a set time).
  function rangeText(ex) { return ex.lo === ex.hi ? String(ex.lo) : ex.lo + "–" + ex.hi; }
  // A timed exercise done for a set time: its range is one number.
  function fixedTime(ex) { return !!ex && !!ex.timed && ex.lo === ex.hi; }

  // "8, 8, 7 × 60 kg" when one weight, else "8 × 60, 8 × 62.5 kg"; bodyweight: "12, 10, 9 reps".
  function setsText(ex, sets, kg) {
    var unit = repUnit(ex);
    if (!hasKg(ex) || kg.every(function (w) { return !w; })) return sets.join(", ") + " " + unit;
    var one = kg.every(function (w) { return w === kg[0]; });
    var suffix = ex && ex.load === "assist" ? " kg assist" : (ex && ex.load === "added" ? " kg added" : " kg");
    if (one) return sets.join(", ") + (ex && ex.timed ? " sec" : "") + " × " + fmtKg(kg[0]) + suffix;
    return sets.map(function (r, i) { return r + " × " + fmtKg(kg[i]); }).join(", ") + suffix;
  }

  // One set, written like every other set here: "5 × 43.25 kg", "6 × 2.5 kg
  // added", "16 reps", "1 rep", "45 sec". For records and a group's exercise.
  function oneSet(ex, kg, reps) {
    if (hasKg(ex) && kg > 0) return setsText(ex, [reps], [kg]);
    return reps + (ex && ex.timed ? " sec" : (reps === 1 ? " rep" : " reps"));
  }

  // A session's top sets as text: "9, 8, 8 × 20 kg", "15, 12 reps", "45, 40 sec".
  function bandText(ex, kg, reps) { return setsText(ex, reps, reps.map(function () { return kg; })); }

  // The counted sets of a gym entry, and how many warm-ups it has besides.
  // only: every set is a warm-up (marked by hand) — then `sets` lists them.
  function countedSets(e) {
    var work = TRAINING.workingSets(e), kgs = Array.isArray(e.kg) ? e.kg : [];
    var ws = [], wk = [], warm = 0;
    e.sets.forEach(function (r, i) { if (work[i]) { ws.push(r); wk.push(kgs[i] || 0); } else if (r > 0) warm++; });
    if (ws.length) return { sets: ws, kg: wk, warm: warm, only: false };
    return { sets: e.sets.slice(), kg: e.sets.map(function (r, i) { return kgs[i] || 0; }), warm: 0, only: warm > 0 && Array.isArray(e.warm) };
  }

  function warmNote(n) { return n ? " (+" + n + " warm-up" + (n === 1 ? "" : "s") + ")" : ""; }

  // A logged gym entry in one line: "3 sets (+1 warm-up): 8, 8, 7 × 60 kg".
  function gymEntryText(e) {
    var ex = TRAINING.exercise(e.exId), c = countedSets(e), n = c.sets.length;
    if (c.only) return "Warm-ups only: " + setsText(ex, c.sets, c.kg);
    return n + (n === 1 ? " set" : " sets") + warmNote(c.warm) + ": " + setsText(ex, c.sets, c.kg);
  }

  // The same for "Last time" lines: "8, 8, 7 × 60 kg (+1 warm-up)".
  function lastSetsText(ex, e) {
    var c = countedSets(e);
    return (c.only ? "warm-ups only, " : "") + setsText(ex, c.sets, c.kg) + warmNote(c.warm);
  }

  // "76 kg body + 6 × 10 kg added": what an estimate with body weight in
  // was worked out from.
  function bodySetText(ex, p) {
    return fmtKg(p.body) + " kg body" + (p.kg > 0 ? " + " + oneSet(ex, p.kg, p.reps) : ", " + p.reps + (p.reps === 1 ? " rep" : " reps"));
  }

  // A skill session's sets: "12 reps", "3 sets: 10, 9, 8 reps"; and its best set.
  function setsSummary(e, step) {
    var unit = (step && step.timed) ? "sec" : "reps";
    if (e.sets.length === 1) return e.sets[0] + " " + unit;
    return e.sets.length + " sets: " + e.sets.join(", ") + " " + unit;
  }

  function topSet(e) { return e.sets.reduce(function (m, v) { return v > m ? v : m; }, 0); }
  // A weigh-in, and its line: "72.4 kg · waist 80 cm".
  function isWeighIn(e) { return !!e && e.kind === "body"; }
  function weighText(e) { return fmtKg(e.kg) + " kg" + (e.waist ? " · waist " + fmtKg(e.waist) + " cm" : ""); }

  /* ---------- The exercise picker's search ---------- */

  // What the picker's search compares: lowercase, without spaces, hyphens
  // or punctuation, so "pull up", "pull-up" and "pullup" all find "Pull-up".
  function searchKey(text) {
    return String(text).toLowerCase().replace(/[\s\-\u2010-\u2015_.,;:()'\u2019\/]+/g, "");
  }

  // The same, minus one final "s" per word, so "pull ups", "pushups" and
  // "leg lifts" find Pull-up, Push-up and Leg lift.
  function searchStem(text) {
    return String(text).toLowerCase().split(/[\s\-\u2010-\u2015_.,;:()'\u2019\/]+/)
      .map(function (w) { return w.replace(/s$/, ""); }).join("");
  }

  /* ---------- Small pieces of HTML ---------- */

  // A bar against the group's own target: track 1.25 × the top, the target
  // as a tinted band with two ticks, the sets done in the group's colour, and
  // a small ▴ where an even pace would be by today.
  function tbar(sets, lo, hi, pace) {
    var max = hi * 1.25;
    var p = function (x) { return Math.max(0, Math.min(1, x / max)) * 100; };
    return '<span class="tb" aria-hidden="true"><span class="tb-track"></span>' +
      '<span class="tb-band" style="left:' + p(lo).toFixed(1) + "%;right:" + (100 - p(hi)).toFixed(1) + '%"></span>' +
      (sets > 0 ? '<span class="tb-fill" style="width:' + p(sets).toFixed(1) + '%"></span>' : "") +
      '<span class="tb-tick" style="left:' + p(lo).toFixed(1) + '%"></span><span class="tb-tick" style="left:' + p(hi).toFixed(1) + '%"></span>' +
      (pace ? '<span class="tb-pace" style="left:' + p(pace).toFixed(1) + '%"></span>' : "") + "</span>";
  }

  // Six fixed slots, 3 × 2, in the order of the bars: a dot's place says
  // which group it is, not only its colour. Two levels: a solid dot for a
  // group trained directly that day (direct), a ring for one that only got
  // its sets by helping other exercises. Without `direct`, all solid.
  function slots(groups, direct) {
    return '<span class="slots" aria-hidden="true">' + MODEL.GROUPS.map(function (g) {
      if (groups.indexOf(g) === -1) return "<i></i>";
      var helped = !!direct && direct.indexOf(g) === -1;
      return '<i class="on' + (helped ? " helped" : "") + '" style="--area:' + groupColorVar(g) + '"></i>';
    }).join("") + "</span>";
  }

  // The same in words, for a screen reader: "Shoulders; helped: Back, Arms".
  function dotsText(groups, direct) {
    var d = groups.filter(function (g) { return direct.indexOf(g) !== -1; }).map(groupName);
    var h = groups.filter(function (g) { return direct.indexOf(g) === -1; }).map(groupName);
    return d.join(", ") + (h.length ? (d.length ? "; " : "") + "helped: " + h.join(", ") : "");
  }

  // The key under the dots: which slot is which group, solid and ring.
  function slotKeyHTML() {
    var G = MODEL.GROUPS;
    return '<div class="slot-key" aria-hidden="true">' + slots(G) +
      '<span class="sk-rows"><span>' + G.slice(0, 3).map(groupName).join(" &middot; ") + "</span><span>" +
      G.slice(3).map(groupName).join(" &middot; ") + "</span></span></div>" +
      '<p class="slot-lv" aria-hidden="true"><span><i></i>trained directly</span><span><i class="helped"></i>only as a helper</span></p>';
  }

  // A form's note: a "＋ Note" button until it is opened or has text.
  function noteHTML(id, draft, placeholder) {
    if (!(draft && (draft.note || draft.noteOpen))) {
      return '<button type="button" class="linkbtn noteadd" data-note="' + id + '">&#65291; Note</button>';
    }
    return '<h4><label for="' + id + '">Note (optional)</label></h4>' +
      '<textarea id="' + id + '" class="lognote" rows="2" maxlength="280" placeholder="' + placeholder + '">' + esc(draft.note || "") + "</textarea>";
  }

  // A form's day: Today, Yesterday or Pick a day, with the date box under
  // it for a picked day. cls tells the forms' chips apart (qday, wday,
  // gday); id and label are the date box's.
  function dayPickHTML(cls, mode, date, id, label) {
    var chip = function (m, text) {
      return '<button type="button" class="chip ' + cls + (mode === m ? " sel" : "") + '" data-day="' + m + '" aria-pressed="' + (mode === m) + '">' + text + "</button>";
    };
    return '<div class="chips" role="group" aria-label="Day">' + chip("today", "Today") + chip("yesterday", "Yesterday") + chip("pick", "Pick a day") + "</div>" +
      (mode === "pick" ? '<label class="visually-hidden" for="' + id + '">' + label + "</label>" +
        '<input type="date" id="' + id + '" class="qdate" value="' + esc(date) + '" min="2000-01-01" max="' + quickDays().today + '">' : "");
  }

  // The seconds steppers move by this much.
  var SECS_STEP = 5;

  // A row with a − / + stepper for a number of seconds. key: an exercise's
  // id (the time its sets are done for) or "rest" (the circuit's rest).
  function secsRowHTML(key, label, val, max) {
    return '<div class="volrow secsrow"><span class="vlab" id="secs_' + key + 'L">' + label + "</span>" + secsStepperHTML(key, val, max) + "</div>";
  }

  // The stepper alone; its label is the element with id "secs_<key>L".
  function secsStepperHTML(key, val, max) {
    var id = "secs_" + key;
    return '<span class="stepper"><button type="button" class="stepbtn" data-secs="' + esc(key) + '" data-dir="-1" aria-label="' + SECS_STEP + ' seconds less">&#8722;</button>' +
      '<input class="stepval" type="text" inputmode="numeric" id="' + id + '" data-secs-in="' + esc(key) + '" data-max="' + max + '" value="' + val + '" aria-labelledby="' + id + 'L">' +
      '<button type="button" class="stepbtn" data-secs="' + esc(key) + '" data-dir="1" aria-label="' + SECS_STEP + ' seconds more">&#43;</button></span>';
  }

  // A number in a tile, what it counts, and a line under it (the week in
  // review, the kilos moved at home).
  function tileHTML(value, label, sub) {
    return '<div class="rv-tile"><span class="rv-val">' + value + '</span><span class="rv-lab">' + label + '</span><span class="rv-sub">' + sub + "</span></div>";
  }

  // A row in a picker: icon, name, a line under it and a chevron.
  function pickRowHTML(attrs, color, icon, name, sub) {
    return '<button class="librow" type="button" ' + attrs + ' style="--area:' + color + '">' +
      '<span class="libicon" aria-hidden="true">' + icon + '</span><span class="libinfo"><span class="libname">' + name + "</span>" +
      '<span class="libsub">' + sub + '</span></span><span class="chev" aria-hidden="true">&#8250;</span></button>';
  }

  return {
    BUILD: BUILD,
    esc: esc,
    ico: ico,
    TROPHY: TROPHY,
    recMark: recMark,
    fmtKg: fmtKg,
    fmtInt: fmtInt,
    fmtSets: fmtSets,
    setsWord: setsWord,
    pctText: pctText,
    signed: signed,
    trendAmount: trendAmount,
    fmtTime: fmtTime,
    fmtDuration: fmtDuration,
    snapStep: snapStep,
    clampSets: clampSets,
    parseKgInput: parseKgInput,
    kgTypedBad: kgTypedBad,
    DOW_SHORT: DOW_SHORT,
    DOW_LONG: DOW_LONG,
    MON_SHORT: MON_SHORT,
    MON_LONG: MON_LONG,
    dayMonth: dayMonth,
    shortDay: shortDay,
    longDay: longDay,
    dayLabel: dayLabel,
    agoPhrase: agoPhrase,
    dayYear: dayYear,
    dayMon: dayMon,
    dayHead: dayHead,
    changeSince: changeSince,
    agoText: agoText,
    quickDays: quickDays,
    quickTs: quickTs,
    quickMode: quickMode,
    groupColorVar: groupColorVar,
    groupName: groupName,
    areaColorVar: areaColorVar,
    shortAreaName: shortAreaName,
    stdLabelFor: stdLabelFor,
    exName: exName,
    exColor: exColor,
    exSubline: exSubline,
    EQUIP_NAME: EQUIP_NAME,
    CHART_NAME: CHART_NAME,
    hasKg: hasKg,
    repUnit: repUnit,
    rangeText: rangeText,
    fixedTime: fixedTime,
    setsText: setsText,
    oneSet: oneSet,
    bandText: bandText,
    countedSets: countedSets,
    warmNote: warmNote,
    gymEntryText: gymEntryText,
    lastSetsText: lastSetsText,
    bodySetText: bodySetText,
    setsSummary: setsSummary,
    topSet: topSet,
    isWeighIn: isWeighIn,
    weighText: weighText,
    searchKey: searchKey,
    searchStem: searchStem,
    tbar: tbar,
    slots: slots,
    dotsText: dotsText,
    slotKeyHTML: slotKeyHTML,
    noteHTML: noteHTML,
    dayPickHTML: dayPickHTML,
    secsRowHTML: secsRowHTML,
    secsStepperHTML: secsStepperHTML,
    pickRowHTML: pickRowHTML,
    tileHTML: tileHTML,
    SCALES: SCALES,
    MEDAL: MEDAL,
    GOAL: GOAL,
    SECS_STEP: SECS_STEP
  };
})();
