/* The ladders read the gym log (milo-v37): a skill step that is the same
   movement as an exercise of the catalogue (data.js, SKILL_TWINS) takes
   that exercise's sets as its sessions — for the standards, the step's
   history and when you last practised. Everything is derived from the log.
   tests/run.sh runs this in Europe/Rome and America/New_York.
   Run with: sh tests/run.sh   (or: node tests/skills-test.js) */

const h = require("./harness");
const { check, same, section } = h;

const page = h.load(["data.js", "model.js", "training.js"]);
const T = page.get("TRAINING");
const J = JSON.stringify;
function eq(name, got, want) { check(name, same(got, want), "expected " + J(want) + "\n       got      " + J(got)); }

// December 2026, local time, noon unless given.
const D = (d, hh = 12, mi = 0) => new Date(2026, 11, d, hh, mi).getTime();
let n = 0;
function G(ts, exId, sets, kg, extra) {
  n++;
  return Object.assign({ id: "g" + n, ts, kind: "gym", exId, sets, kg: Array.isArray(kg) ? kg : sets.map(() => kg || 0), note: "", mts: ts, warm: null, at: null }, extra || {});
}
const SK = (ts, areaId, step, sets) => ({ id: "s" + (++n), ts, date: "", areaId, step, sets, note: "", mts: ts, variant: "" });

section("reading a step's standards");
{
  eq("\"2 sets of 10\"", T.parseStandard("2 sets of 10"), { kind: "reps", sets: 2, reps: 10 });
  eq("\"1 set of 5\"", T.parseStandard("1 set of 5"), { kind: "reps", sets: 1, reps: 5 });
  eq("\"hold 1 minute\" and \"hold 30 seconds\"", [T.parseStandard("hold 1 minute"), T.parseStandard("hold 30 seconds")], [{ kind: "time", seconds: 60 }, { kind: "time", seconds: 30 }]);
  eq("words it can't read", T.parseStandard("work on it").kind, "unknown");
  const step5 = page.get("AREAS").find(a => a.id === "pullup").steps[4];
  eq("(step 5 of the pull-ups is Full Pullups: 1 × 5, 2 × 8, 2 × 10)", [step5.name].concat(step5.standards.map(s => s.target)), ["Full Pullups", "1 set of 5", "2 sets of 8", "2 sets of 10"]);
  eq("the highest standard a day meets", [[4], [9, 6], [8, 8], [12, 10], [10, 9, 10]].map(s => T.stepStandard(step5, s)), [0, 1, 2, 3, 3]);
  eq("no step, no standard", T.stepStandard(null, [50]), 0);
}

section("the twins of a ladder");
{
  eq("push-ups: steps 5 and 6; pull-ups: step 5; the others none", ["pushup", "pullup", "legraise", "nobody"].map(T.twinIds), [["pushup_std", "pushup_close"], ["pullup_std"], [], []]);
}

section("the gym's sessions of a twin step");
{
  const log = [
    G(D(1), "pullup_std", [6, 3, 3], 0),
    G(D(3), "pullup_std", [12, 9, 6], [0, 0, 0], { warm: [1, 0, 0] }),
    G(D(5, 9), "pullup_std", [5], 0), G(D(5, 19), "pullup_std", [8], 5),
    G(D(6), "pulldown", [12, 12], 50),
    SK(D(7), "pullup", 5, [10, 10])
  ];
  eq("one a day, oldest first; warm-ups out; two entries on one day are one session; weight added counts",
    T.twinDays(log, "pullup", 5).map(d => [d.day.slice(5), d.sets]), [["12-01", [6, 3, 3]], ["12-03", [9, 6]], ["12-05", [5, 8]]]);
  eq("…its time is the day's latest entry's", T.twinDays(log, "pullup", 5)[2].ts, D(5, 19));
  eq("a step without a twin has none, nor do skill sessions count here (they are their own)", [T.twinDays(log, "pullup", 6), T.twinDays(log, "legraise", 5)], [[], []]);
  eq("since: only entries saved after it", T.twinDays(log, "pullup", 5, D(2)).map(d => d.day.slice(5)), ["12-03", "12-05"]);
  const edited = [G(D(1), "pullup_std", [9, 8], 0, { mts: D(10) })];
  eq("…an entry edited after it counts again", T.twinDays(edited, "pullup", 5, D(2)).length, 1);
  eq("a day of warm-ups only isn't a session", T.twinDays([G(D(1), "pullup_std", [5, 5], 0, { warm: [1, 1] })], "pullup", 5), []);
  eq("push-ups at home count as at the gym (bodyweight work counts wherever it was done)",
    T.twinDays([G(D(2), "pushup_std", [20, 15], 0, { at: "home" })], "pushup", 5).map(d => d.sets), [[20, 15]]);
}

section("the standard the gym's sets meet");
{
  const log = [G(D(1), "pullup_std", [9, 6], 0), G(D(3), "pullup_std", [8, 8, 7], 0), G(D(8), "pullup_std", [9, 8], 0)];
  eq("the highest, from the first day that reached it", T.twinStandard(log, "pullup", 5), { met: 2, ts: D(3), sets: [8, 8, 7] });
  eq("since: only what came after", T.twinStandard(log, "pullup", 5, D(4)), { met: 2, ts: D(8), sets: [9, 8] });
  eq("nothing met, or no twin: null", [T.twinStandard([G(D(1), "pullup_std", [4], 0)], "pullup", 5), T.twinStandard(log, "pullup", 6)], [null, null]);
  eq("2 × 10 at the gym tops step 5", T.twinStandard([G(D(9), "pullup_std", [10, 10, 8], 0)], "pullup", 5).met, 3);
}

section("one kilos rule: a weight logged per hand is two (milo-v37)");
{
  T.useExercises([{ id: "x_vest", name: "Weighted step-up", group: "legs", sec: [], equip: "dumbbell", load: "added", timed: false, perHand: true, inc: 2, lo: 8, hi: 12, note: "", del: false, mts: 1 }]);
  const e = G(D(2), "x_vest", [10, 10], 8);
  const day = T.gymIndex([e]).byEx.x_vest.days[0];
  eq("the day's kg and the kilos moved agree: 2 × 10 × 8 kg × 2 hands = 320", [day.load, T.entryMoved(e, null).kg], [320, 320]);
  T.useExercises([]);
}

h.done(__filename);
