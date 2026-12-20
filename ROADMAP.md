# Milo (formerly Big Six Tracker) — Roadmap & Decisions

A running record of where the app is, what's next, and the reasoning behind
the choices — so the context survives across work sessions.

**Live app:** https://michele-minervini.github.io/milo/ (moved from
`…/calisthenics-tracker/` — see README, "Moving from the old address").

---

## Where we are

All tiers are built, tested, and deployed. Settings → More shows the build a device runs.

| Tier | Shipped | What it added |
|------|---------|---------------|
| **Tier 0** | base | Six-axis radar ("star") chart, 10 rings each; step browser with per-exercise instructions, rep goals, and demo-video links; progress saved in the browser; backup via a shareable link. |
| **Tier 1** | v5 | Log a session (sets/reps or hold time); auto-detection of the Beginner/Intermediate/Progression standard with a move-up prompt; global rest timer; training-history list; downloadable full backup file. |
| **Tier 2** | v7–v8 | Weekly routine + "Today's session" card; smart nudge; ghost radar (past vs now); GitHub-style training heatmap; streaks; milestone timeline; per-exercise sparkline; edit a logged session; QR code for the backup link. |
| **Tier 3** | v9–v10 | Day detail (tap a heatmap square for that day's sessions); **optional cloud sync** across devices, paired by QR. |
| **app.js in four files** | milo-v38 | Idea 16 of the review, kept apart from v37 so the tested changes shipped first. **No data bump, nothing on screen changes.** Every sheet is one entry in a `VIEWS` table (title, html, wire, `ok`, `short`), read by `viewTitle`, `renderSheet` and `wireSheet`; the per-view blocks are named functions (`wireStep`, `wireLog`, `wireSettings`…). What needs no app state moved out, in the radar.js pattern (an object per file, a build stamp, loaded before app.js, runnable in Node): **ui.js** (`UI`: escaping, numbers, days and dates, group and exercise names, sets in words, the picker's search, small HTML: target bar, day dots, note button, day chips, seconds stepper, `tileHTML`), **charts.js** (`CHARTS`: `barPath`, `fromFirst`, `sparkSVG`, `sparklineSVG`, `lineChartSVG`, `movedBarsSVG`, `eightWeeksSVG`, `reportDaysSVG`) and **report.js** (`REPORT.bodyHTML(r, { log, vol, index, now })`: the week in review under its head). app.js keeps state, storage, sync, navigation and every screen, with local aliases for the moved names (assigned after the build check, which stops before them). Each new file is in index.html, the service worker's `ASSETS` and `STAMPED`, `tools/set-build.sh`, the build check and tests/static-test.js; tests/ui-test.js covers the three. Checked: v37 and v38 open on a copy of Michele's data, 51 screens and sheets (four review weeks among them) compared, the same HTML in all 51 apart from the page's own address; saves, steppers, the countdown and the update screen (a stale ui.js) tried. app.js 7,906 → 7,180 lines. |
| **Review ideas** | milo-v37 | Michele asked for a whole-app review and then for 14 of its 16 ideas ("build 1, 2, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16"; not one weekly view, not shorter plan days). **No data bump.** **Skills read the gym log**: `SKILL_TWINS` in training.js (Pushups 5 = `pushup_std`, 6 = `pushup_close`; Pullups 5 = `pullup_std`); `twinStandard` lets that exercise's gym sets (warm-ups and helped assist sets out, a day's entries combined) meet the step's standards, only from entries newer than the area's last change (`mts`), and never lowers one (`applyTwinStandards`: after a gym save, a tick, leaving the sheet, boot and a sync merge); the step's history, sparkline, "trained today" and the nudge count them; the cards show `Last:`; logging the step opens the gym sheet. **Back to the gym**: in Home mode a machine, cable or barbell exercise (`GYM_ONLY`) is logged at the gym with a Switch to Gym offer (`placeNow`, `goGym`). **Weigh-in check**: from 14 days, Today's "Still 72 kg?" card logs the same weight (`weighSame`, `MODEL.weighInWrite`), ✕ hides it 7 days (`milo.weighAsk`, per device). **＋ Log** has no quick gym log (old ones still open and edit); a group sheet's footer opens the picker with that group first. **＋ Note** (`noteHTML`, a draft's `noteOpen`). **Skills options** sheet (`skillopts`) from the Skills tab: skills routine, ghost line, progress link; Settings keeps the gym splits with a link there. History filters All · Gym · Home · Skills (`entryFilterKind`: gym `at: "home"` is Home). Library renamed **Skill ladders**. **Dates**: `prettyDate` / `shortDate` (device locale) gone; `dayMonth` and the existing day helpers everywhere. **Records**: one rule at the gym and at home (`walkExercise`): heavier in a set that counts, else more reps at the heaviest weight (no-weight exercises: more reps than ever), one record a day. **Training day**: `TRAINING.trains` (a hard set, or a quick log with lines) for the calendar, week strip, workouts count and review. **Small fixes**: `toastSaved`, `nextSession`, `trendAmount` ("1 rep"), `moveGymEntry` (Undo after a day chip or date box moves a saved entry), goal −/＋ down to 1 (`snapStep`). **P7**: sync no longer reads the v4 record (`legacyForMerge` and the legacy pull gone). **Clean-up**: `STANDING` / `paceZone`, `workoutsPerWeek`, `dayTakes`, `liveIds`, `sortLog`, `dayPickHTML`, `barPath`, `fromFirst`, `MODEL.LIMITS` (the ends of what can be stored, pinned by a model test), dead code and 18 overridden CSS declarations out (computed styles compared before and after). Splitting app.js (idea 16) ships on its own as v38. |
| **Data v9: home bests and a weekly goal** | milo-v36 | Ideas 5–6 of the home update, which Michele asked for together. **Home bests**: the home index (`gymIndex(log, "home")`) gets a rule of its own in `walkExercise`: heavier, or more reps at the heaviest weight done at home (with a dumbbell that stops at 10 kg, the gym rule, heavier only, would leave nothing to beat); the gym keeps "more reps at the same weight is no record". Shown 🏅 in the gym sheet (to beat: one more rep at the heaviest, or more weight), the tick toast, History, the exercise sheet and a **Home bests** filter in the records pane. **Data bump 8 → 9**: settings gain `homeGoal` (`{k: "days" \| "reps" \| "kg", n, ex}` or null; n 1–7 days, 1–10000 reps, 1–1000000 kg; `ex` an exercise id for reps; merged per field like every preference). `TRAINING.goalWeek(goal, log, weekTs, now)`: days = training days (`workoutDayMap`), reps = counted sets (`workingSets`) of that exercise anywhere plus skill sessions at its twin step, kg = `moved(…, "home")`; a goal row on the Kilos moved card (only while in home mode), a goal page (kind chips, a stepper, an exercise list), a one-off "Weekly goal met" in the tick toast (`milo.goalMet`, per device). `SKILL_TWINS` in data.js (pushup 5 → `pushup_std`, 6 → `pushup_close`; pullup 5 → `pullup_std`; checked against the steps' names): a home day drops a skill whose current step is an exercise on that day's list (the duplicate Full Pullups / Pull-up on a home Pull day, from milo-v35). `weekReport(…, goal)` gains `home` (null without home-marked entries): days, sets, kg and the week before's (home weeks), bests (home bests, and gym records set by entries done at home) and the goal; the review's **At home** part. Process fix: the pre-update safety copy is `milo.pre9` (v7 and v8 had kept `milo.pre6`, so a device that already held the copy from before v6 took none before them); the hand-written fixture case for newer data now claims v99. |
| **Data v8: training at home** | milo-v35 | Michele is home for Christmas with one adjustable dumbbell (up to 10 kg) and wanted home sessions logged apart so his gym records stay clean, with volume (reps × kg) to keep him going; he chose that bodyweight moves count for records everywhere. **Data bump 7 → 8**: a gym entry gains `at` (`"home"` or null, its last key), settings gain `homeKg` (0–100 kg, default 10, merged per field like every preference), and `routine.mode` `"body"` becomes `"home"`; a device still on milo-v34 that sees v8 pauses sync and asks to reload (the P1b guard), so nothing it does can strip them. `TRAINING.homeApart(exId)` (external-load exercises only) decides what is kept apart: `sessionsFor` / `suggest` / `planRows` / `gymIndex` take `at` (`"gym"` by default, `"home"`, `"all"`), so records, charts and the gym's suggestions read only gym entries of those exercises; bodyweight and added-load ones count everywhere. Home suggestions (`suggest` at home, cap = `homeKg`): no home history yet → carry on from the gym's sessions (`fromGym`); last weight above the cap → `"capped"` (reps at the cap from the Epley estimate, at most 30) or `"light"` (more than 30); at the cap → `"more"` (a rep a set, up to `HOME_TOP_REPS` = 30). `splitState(…, {mode: "home", areas, cap})`: lists from home-marked sessions only, starting lists `day.home` / `HOME_DEFAULTS` (bodyweight and dumbbell; bodyweight only at cap 0), the day rotation shared with the gym; days carry `lastHome`. Three new exercises (permanent ids `floor_press_db`, `oh_ext_db`, `rdl_1leg_db`). Kilos moved: `entryMoved` / `moved` / `movedWeeks` (external kg × reps, × 2 per hand; added load (share × body + kg) × reps with `GYM_BODY_SHARE`; push-ups at `BODYWEIGHT_SHARE` 0.64, decline 0.70, from a 2010 force-plate study of push-up variations; timed, assisted and unlisted 0), body = the weigh-in for that day. UI: Gym \| 🏠 Home chips (Today's plan, Settings), the Training at home pane (dumbbell stepper, "At home since" marking the entries since then, with Undo), Where chips in the gym sheet, 🏠 in History and the exercise sheet, the Kilos moved card on Today. Ideas 5–6 (home bests and a holiday goal; the week in review for home weeks) came next, in milo-v36. |
| **Week in review** | milo-v34 | Michele wanted a Monday report on volume, progress and habits with charts, and chose to have it inside Milo rather than as a page I write each week. `TRAINING.weekReport(log, weekTs, vol, now, x)` gives every number for one Monday–Sunday week (whole, or so far while under way): training days and hard sets with the 4-week average (only weeks since the first training day), per-group sets/prev/days, a 12-week history with zones, 26 weeks of training days, the streak, when sessions began (weekday × morning/afternoon/evening/night, from each day's earliest entry; a time of exactly 12:00:00.000 is a day picked afterwards and doesn't count), the week's records, progress(), strength() per group over 12 weeks, up to 3 main lifts, body weight, and up to 4 rule-based notes (low ×2, stall ×2 = three sessions with nothing up, high, gap > 10 days, weigh-in ≥ 14 days, empty, good; a week under way gets no low/high/good). No AI in it: the words are app.js's. View `report` (x = the Monday's key) with ‹ / › by week; Today's line from Monday until opened or put away (`milo.reportSeen`, per device); a line in History. Charts: inline SVG and CSS (one hue per group, the 12-week grid by zone with a hidden table for screen readers). Nothing stored, no data bump. |
| **Data v7: your circuit** | milo-v33 | Third open candidate, the small leftovers. **Data bump 6 → 7**: settings gain `circuit` (up to 12 exercise ids in order, format-checked only, `[]` kept; null = the catalogue's `GYM_CIRCUITS[0]`) and `circuitRest` (5–300 s; null = min(gym rest, `GYM_REST`)), merged per field like every preference; a device still on milo-v32 sees v7 and goes read-only with "Reload" (the P1b guard), so nothing it does can strip them. The per-device `milo.circuitRest` of v29 is carried into settings once at boot (`adoptOldCircuitRest`) and then removed. `TRAINING.useExercises(list, circuit)` registers your circuit with your exercises (`circuitList`, `circuitOwn`; `circuitOf` uses yours in place of the catalogue's first); the Circuit sheet (view `circuit`, reachable from every timed exercise today) moves, removes and adds exercises (timed ones only) and sets times and the rest, with "Back to the six". Also: the Gym / Bodyweight switch in Settings → Weekly plan. Fixtures re-recorded (sanitize-v7, recorded-v7): the only difference from v6 is the two fields. |
| **Body weight in the lift** | milo-v32 | Second open candidate. `GYM_BODY_SHARE` in data.js (pull-up, chin-up, dips: all of the body) and, once the log has a weigh-in, `TRAINING.trend(…, log)` gives those exercises the kind `"body"`: each day's best counted set as (share × body + added kg) × (1 + reps / 30), body = the latest weigh-in up to that day (the first one for days before it). `bodyBest()` for the exercise sheet's numbers; `strength(…, log)` compares these sessions by that estimate, so a 0 kg session and a 5 kg one finally compare (before, only sessions at the same added weight did). Records, the progress measure and suggestions are unchanged. Walk keeps each counted set of an added-weight day (`days[].all`). No data bump. |
| **Count-up hold** | milo-v31 | The first of the open candidates, chosen by Michele: "A count-up stopwatch for Hold till failure". The countdown had stopped that exercise at its target, which defeats "till failure". `GYM_TO_FAILURE` in data.js (`["hold_failure"]`; never each-side, never a set time, never in a circuit) and `TRAINING.toFailure()`; the clock's phase for it is `"hold"`: no end (`end = Infinity`), measured from `begin`, so pausing and the 1.5 s freeze rule shift `begin` instead. Passing the number in the box (the suggestion's target) gives one signal ("Past your target") and turns the bar green; the footer's main button is **Done ✓** during a hold (a tap in its first second is ignored: it was meant for Pause, which sat there a moment before); Stop puts the seconds held in the box unlogged, as for a countdown; a hold ends by itself at 3,600 s. No data bump. |
| **Gym / Bodyweight** | milo-v30 | Michele: "change the order of 6 days plan to shoulders, chest, back, arms, legs, abs + build the Gym / Bodyweight switch" (the part of the original P6 that was left out). **No data bump:** the mode is `state.routine.mode`, a field the model has kept and synced since v5 — `"body"` is bodyweight, anything else gym, because every state has had `"bw"` there since before gym splits existed and must not flip. `TRAINING.splitState(…, opts)` with `{ mode: "body", areas }`: each day lists `skills` (the ladders whose main group at the current step is one of the day's; `SKILL_SIDE` for push / pull) and only bodyweight exercises, from `BODYWEIGHT_DEFAULTS` until there is a history. **Which day a date was is mode-independent:** skill sets now count for the day they train (they did not before), and an exercise in a day's bodyweight list counts for that day too (the chin-up for arms as well as back), so switching never moves the day. **Each mode keeps its list:** a session that used equipment for the day's work is gym mode's, one that used none is bodyweight mode's (a day never trained with equipment, abs on the floor, is the same in both). On Today: Gym / Bodyweight chips on the plan card; skill rows as the skills routine shows them; Start runs the guided skills session first, whose last screen goes on to the day's exercises. Four catalogue exercises so no bodyweight day is empty: pike push-up, lunge, single-leg calf raise, wall sit. Also fixed, from P6: a day with no history lost the rest of its starting list as soon as one exercise was logged (today's logged ones are now added after the list is decided). The six-day split's order changed in data.js; the day is derived, so nothing needed migrating. |
| **Set times** | milo-v29 | Michele, the same day: "is there also the possibility to change the times instead of 40 seconds? if not, add that possibility". There was only the set's own box, which hands-free leaves behind after one set. **No data bump, no new stored field:** a timed exercise whose range is one number (`lo === hi`) is done for exactly that long — `suggest()` answers `"fixed"`, every set at `hi`, whatever last time was — and the six of the abs circuit now come that way in data.js (40 s, 20 a side; `GYM_FIRST` from v28 is gone again, and so is the +5 s a session they would have crept up by). Changing a time writes the exercise's existing override (`saveExerciseField(id, { lo: n, hi: n })`), so it syncs, is in backups, and an older build still reads it as a range. In the gym sheet: **Seconds per set** (− / + to the next multiple of 5, or typed, 5–600); for a circuit member a link to **Circuit times** (new view `circuit`): the six together, plus the rest between sets. The rest has no field in the data model, so it is a per-device flag (`milo.circuitRest`, 5–300 s) that replaces `GYM_REST` for circuit members; move it into settings at the next data bump. A range with two numbers builds up as before (the plank, Hold till failure). |
| **Countdown** | milo-v28 | Asked for by Michele after P6: "build the countdown with hands-free". **No data bump, nothing new stored** (one per-device flag, `milo.handsFree`). A timed gym exercise gets a ▶ on each unticked set of today's sheet; the clock (`workClock` in app.js) replaces the rows in the same sheet while it runs, as a list of phases — ready 5 s, work, and for `GYM_SIDES` work / switch 3 s / work — each ending at an absolute time. At zero the row is ticked through the same `tickSave()` as the ✓ button. **Hands-free** (on by default: he asked for it, so it must not be an option to find) then runs the rest as a phase of its own and starts `TRAINING.circuitNext()`: the next exercise of the catalogue circuit (`GYM_CIRCUITS`: the six abs ones) that still has sets to do, round after round, every member getting as many sets as the most any had last time (3 at first); an exercise in no circuit does its own next set. Decided: the circuit is the catalogue's, **not today's plan** — a plan-based ring would have pulled an unrelated timed exercise from his old abs routine ("Hold till failure") into the floor circuit, and would not have worked on the first day, before the six are on his plan. Signals: beeps, and through the existing rest-notification setting a banner at go / switch sides / set done. Time away doesn't count: the clock pauses when the page is hidden and treats a gap of more than 1.5 s between ticks as a freeze. Not stored, so a reload ends it. Also `GYM_FIRST`: the six start at 40 s (20 a side) instead of the top of their range. Not built: a count-up stopwatch for "Hold till failure" (it counts down to its target like the rest); editing a circuit in the app. |
| **Milo P6** | milo-v27 | **A weekly plan for the gym.** Three splits in data.js (`SPLITS`: `five`, `six` = back and shoulders apart, `ppl6`; `SPLIT_SIDE` says which shoulder and arm exercises are push or pull) next to the three skill rotations, all in the one `state.routine.split` (no data bump: the model already kept any split name, and `override` = `{ d, day }` now holds a day picked by hand for today). **Everything else is derived** (`TRAINING.splitState`, cached once per refresh like the gym index): each training date of the last 120 days is the day of the rotation whose exercises got the most counted sets (ties — Push A or Push B — go to the first after the previous day, so the rotation keeps turning); today is the picked day, else the day today's log fits, else the one after the last trained; a day holds what its last two sessions had (then the starting list for any of its groups left empty). Today shows the plan card (sets = last time's counted sets, weight from `suggest()`), the week sheet has "Do this today", and "Save →" in the gym sheet goes to the plan's next exercise with sets left, wrapping round — which is what logs a circuit. Not built (was in the original plan, not asked for): a Gym / Bodyweight mode switch; `routine.mode` stays unused. Also: six timed abs exercises with a 20 s rest of their own (`GYM_REST`), the Abs day's starting list; timed exercises now say "sets", not "holds". |
| **Progress** | milo-v26 | Asked for by Michele after P5: "track kg × reps × sets per muscle group, with a target that rises 10 % a week". Built differently, and why: kilos summed across exercises are not a better measure of overload than hard sets (a leg press moves several times a squat's kilos, a light set of 12 more than a heavy set of 6, and swapping an exercise moves the number), and +10 % a week compounds to ×142 a year. So hard sets stay the dose, and a second, derived measure says whether it got harder, **exercise by exercise** (`TRAINING.progress`): each gym exercise's latest session this week against its last one before the week — up = a harder top weight, or the same weight with more reps set against set (`compareDays`, the same notion `suggest()` works towards); "new" / "back" (over 42 days) are not compared. Body cards say "3 of 4 exercises up on last time" (✓ from half); the group sheet lists them, shows the **kilos lifted** as an untargeted number (this week so far, last week; per-hand weights twice; bodyweight, holds and assisted machines add nothing) and a **strength line** over 8 weeks (`TRAINING.strength`: the average change of the repeated exercises, each against itself — e1RM for external weight, reps otherwise, same-weight reps for added weight — held within ×1.25 a week per exercise, starting at 100). Nothing stored; data still v6. |
| **Milo P5** | milo-v25 | **Records, charts, weigh-ins — no data bump.** Everything is derived from the log (`TRAINING.gymIndex`, one pass, built once per refresh in app.js): a **record** is a harder weight than ever in a set of at least lo − 2 reps (one floor for every set, the fewest `suggest()` ever asks for), or with no weight on more reps in one set than ever (a hold: the next 5 s); the first day with a counted set is the mark to beat, never a record; one record per exercise per day; added weight keeps two marks (weight, reps) so a single weighted set doesn't mute bodyweight records. Shown as a toast on the tick (today's sheet only), a "To beat" line in the gym sheet that becomes "New record today", a 🏆 line on the History row, a line under History's numbers and a **Records and milestones** list. **Exercise sheet**: the marks (weight to beat / most reps), a line chart of the last 20 sessions (`TRAINING.trend`: estimated 1-rep max for ranges up to 15 reps, else top weight / reps / seconds; `lineChartSVG` + `TRAINING.chartScale`, an axis that doesn't start at zero and never zooms tighter than a set span), a Records table. **Body**: each group's main gym exercise (`TRAINING.lifts`: most session days in 8 weeks, then the heavier movement) and the list in the group sheet. **Weigh-ins**: the `kind:"body"` entry the data has had since v5 now has a form (`MODEL.weighInWrite` decides the write: a device never makes a second one for a day; two devices still can, and the later is the day's value) and a Body weight card and sheet (`TRAINING.bodyWeight`: every number hangs on the latest weigh-in, not on today; "about a month" = the weigh-in nearest 28 days before it; a 7-day average only from 3 weigh-in days, so a weigh-in a week is compared reading against reading). **Settings**: sync space used (`SYNC.usage`, the same measure `push()` refuses on; a refused push is now `kind: "full"` with its own words). Older builds keep working on the same data: they show weigh-ins read-only and can delete them. Also faster: Body asked `lastTrained` six times a render (now once) and the calendar scanned the whole log per day (now the shown weeks once). Fixed on the way (both older than P5): in a day's sheet only the first entry could be opened (`es.map(entryRowHTML)` passed the index as a second argument), and a sync round that merged new data but then failed to push left the screen showing the old data. |
| **Copy of last time** | milo-v24 | A new gym session opens with last time's rows (`TRAINING.planRows`): one per set, with its weight and warm-up mark, the reps to aim for as the grey number in the box. The top sets take the suggestion's weight and targets; warm-ups and build-up sets repeat last time. Coming back mid-session brings back the rows still to do. Nothing new is stored. |
| **Data v6** | milo-v23 | **Warm-ups by hand**: a gym entry gains `warm` (one 0/1 per set, or `null` = never marked: the old weight rule still decides, so earlier sessions keep their numbers). In the gym sheet a set's number is a button: tap for **W**, logged but not counted; every new set counts until tapped. **Gym rest 0:50**: the default, and the 2:00 every older copy of the data carries is read as 0:50 when the data is older than v6 (value only, stamp kept, so the result doesn't depend on which device updates first; a later choice wins). **Dots in two levels** on the week strip and the calendar: solid = trained directly that day (`TRAINING.directWeights`: a gym exercise's own group, a quick log's listed groups, a skill's top-weighted group), ring = only as a helper. Catalogue: Dumbbell split squat; Lat pulldown became "(front)" and "(behind the head)" was added. Shipped as ONE build with its features: the guards below stop a device still on data v5 (it pauses sync and asks to reload); a half-step build would have erased marks. The cloud record keeps its name (`m5`), which is what lets an older device see the newer data and stop. Safety copy of the v5 data: `milo.pre6`. |
| **Milo tweaks** | milo-v22 | After the first real gym weeks: **push-ups, plain pull-up, mid row and three more back exercises, a six-move abs circuit, forearm curls** in the catalogue; the assisted pull-up, cable crunch and ab wheel are **retired** (`GYM_RETIRED` in data.js: out of the picker, still resolving for old sessions — ids are never removed). Search ignores spaces, hyphens and a plural "s" ("pull ups" finds "Pull-up"). **0:50** rest. **Notification when the rest ends** (per-device, `milo.restNotify`; `registration.showNotification`, no server): the only route to a buzz on an iPhone — unconfirmed without a test on the device, hence the test button — and only while Milo is on screen, so the option also holds the screen on during a rest; the "Rest done" pill pulses. A rest that ended while the app was away no longer beeps on coming back. Added weight (pull-ups, dips) never counts as a "big jump" in suggestions. |
| **Milo P2b** | milo-v21 | **Moved to `/milo/`** (new repo Michele-Minervini/milo). Once switched over, the old address is served by the repo `calisthenics-tracker` (local folder `calisthenics-tracker-redirect`): browser tabs are forwarded, sync links included; an app installed from the old address shows what it still holds with a backup button, its sync link and the steps to move; its `sw.js` switches off old installed copies (after a 12-second grace period for their last sync). In Milo: the sync QR tells iPhones to paste the link instead of scanning; a sync link pasted into the database box connects; "Coming from another device?" jumps to the right box. |
| **Milo P4** | milo-v20 | **Gym exercises**: a catalogue (data.js `GYM_EXERCISES`, permanent ids) plus your own (`x_…` in `state.exercises`), a gym sheet with reps × kg per set where every ✓ saves at once, last time, a double-progression suggestion, warm-up sets recognised (and not counted), an exercise sheet (your numbers, rep range / weight step / setup note, history). Rest: +30 s / Skip, separate gym rest, kept across reloads; optional keep-screen-on. |
| **Milo P3** | milo-v19 | **Four tabs** (Today · Body · Skills · History) with ＋ Log in the middle of the tab bar. Body: hard sets per muscle group vs target, pace, "this point last week", a balance radar, a sheet per group (what counted, 8 weeks, the skills that train it). History: week streak, month calendar with a dot per group, filterable list with milestones. Weekly targets in Settings; sync status on the gear. The day streak and heatmap are gone. |
| **Milo P1–P2a** | v16–milo-v18 | Renamed **Milo**. Data v5 (entry kinds, per-field settings sync, a new sync record, guards against old copies), tests; quick **gym day** log; home bars of **hard sets per muscle group this week** against 10–20 (arms/legs 20–40). Plan for the rest: `~/.claude/plans/i-want-to-rename-distributed-goblet.md` (P3 tabs, P4 gym exercises, P2b move to /milo/, P5–P7). |
| **Tier 4** | v15 | **The plan.** Every movement carries a prescription (exercise, sets, reps, standard being chased) derived from your current position; guided session walkthrough; 38 swap variations; exercise library; week view with a per-area "what's next" map. |

Each tier went through an adversarial multi-agent review before shipping; the
Tier 2 review caught a whole class of daylight-saving date bugs, now fixed and
regression-tested.

## Guiding principles (why the app is the way it is)

- **Free, no accounts, works offline.** Everything lives in the browser
  (`localStorage`); hosting is GitHub Pages. This is a hard constraint, not a
  default. Cloud sync (below) is opt-in and doesn't bend it: still free, still
  no account, and `localStorage` remains the real store.
- **No build step, no frameworks.** Plain HTML/CSS/JS. Editing a file and
  reloading is the whole workflow — approachable to maintain.
- **Generic calisthenics.** No references to any specific book or author,
  anywhere in the app or repo.
- **Verify by exercising, not by assuming.** New behaviour is checked in a real
  browser (and the QR encoder was validated by decoding its own output).

## Explicitly decided *against* (so we don't re-litigate)

- **Push notifications** — chose a gentle in-app nudge instead (real phone push
  is unreliable on iOS and needs the installed app + permissions).
- **User accounts, passwords, a server we run** — sync is done with a secret
  code against your own free database instead.
- **Any book/author references** — the app stands on its own.

## Offered but not chosen (easy to add later if wanted)

- Per-side (left/right) logging for the one-arm / one-leg exercises.
- Warm-up-set suggestions before working sets.
- A custom routine-day builder (currently: guided 2 / 3 / 6-day skill presets
  and three gym splits; a gym day's exercises follow what you log).

## Ideas for a possible Tier 3+

None committed — just a menu for later:

- Export the training log to a CSV/text file.
- Editable routine day-assignments (rearrange which movements fall on which day).
- Longer-range analytics (training-volume trends over weeks/months).
- A short first-run walkthrough for new users.
- Optional localization (e.g. an Italian UI).
- **Archive old years** (will be needed, not optional): the sync record holds
  900,000 characters. Measured on a realistic log (4 gym days a week, 7
  exercises, pyramids with marks, a weekly weigh-in): about 172 characters per
  gym entry, about 257 KB a year, so 75 % after roughly 2.6 years and full
  after about 3.5. Settings shows the share used since milo-v25. When it is
  full every device keeps saving locally but none can write the cloud copy
  (`SYNC.push` rejects with `kind: "full"`), and each still downloads the
  record on every focus. The fix is a second record per year
  (`/u/<code>m5a<YYYY>`) that old entries move into. Deleting old sessions by
  hand is NOT a way out with sync on: only the last 1,000 deletions are
  remembered, so more than that come back from the cloud.

## Working notes for future edits

- **Every deploy gets a new build: `sh tools/set-build.sh milo-vN`**, then
  `git add -A` and `sh tests/run.sh` (README has the four steps). The service
  worker only serves what it cached when its `VERSION` last changed — no
  background refreshing, which could mix two releases — so without a new build
  phones never see the change. The install downloads every file under a fresh
  URL and rejects the release unless each stamped file really carries
  `VERSION` (GitHub's CDN can serve a stale copy for a few minutes after a
  push); a failed install leaves the previous release running and retries
  later. If the cache is ever wiped (another app on the origin, or the
  browser), the worker downloads the release again on the next miss.
  `tests/static-test.js` fails when stamps disagree, when the page loads a file
  that isn't cached or isn't in git, or when app files changed but the build
  number didn't.
- **A new script needs five things:** a `<script>` tag in index.html (after
  model.js, before app.js), an entry in sw.js `ASSETS` and `STAMPED`, a
  `  var BUILD = "…";` stamp that tools/set-build.sh rewrites (add the file to
  its loop), the stamp in tests/static-test.js, and a `buildParts` entry at the
  top of app.js. static-test catches a missing ASSETS/STAMPED entry.
- **Tabs, not pages.** index.html has four panes (`#pane-today` … `#pane-history`)
  and app.js `showTab()` shows one; every pane is re-rendered by `refresh()`,
  so a sync, another tab or a restore updates all of them. The open tab lives
  in sessionStorage (`milo.tab`), never in the URL hash (sync and progress
  links use it). Sheets stack on top: a sheet opened from a sheet gets
  "‹ <previous title>" automatically (`viewTitle`), and a view type this
  version doesn't know is dropped instead of opening Settings.
- **Gym logging saves on every ✓.** One log entry per exercise per workout
  (`kind: "gym"`); the first tick creates it with a stable id, later ticks
  update it, un-ticking the last set removes it. Untyped/unticked rows live only
  in a per-device draft (`milo.gymDraft`). Exercise ids in data.js are stored in
  logs forever: never rename or remove one (tests/data-test.js freezes the list);
  add new ones instead. `TRAINING.useExercises(state.exercises)` must run
  whenever state changes (refresh() does it) so custom exercises count.
- **Per-device flags** (localStorage, never synced): `milo.whatsnew`
  ("What's new" card, only on devices that had data before P3) and
  `milo.come` ("Coming from another device?" on an untouched device),
  `milo.rest` (a running rest timer's end time), `milo.gymDraft`,
  `milo.restNotify` ("on": send a notification when the rest ends — the
  permission is per device too), `milo.pre6` (the data as it was before
  data v6, offered in Settings → More; `milo.pre5` from the earlier update
  may still sit beside it and is left alone).
- **Weekly volume is counted, never stored** (training.js). Each hard set counts
  1 for its main muscle group and ½ for each helper (data.js `AREA_GROUPS`,
  per-step overrides, `VARIATION_GROUPS`); a quick gym day gives its groups'
  usual helpers ¼ per set (`QUICK_GROUPS`). Targets are the base range in
  `settings.vol` times `GROUP_INFO.scale` (arms and legs ×2). A new variation
  or step fails tests/data-test.js until it is mapped.
- **"Finishing an update"** is what app.js shows, before touching storage, if
  a launch ever gets files from two builds. Reload asks for the new release;
  a second time in a row it drops this app's offline copy (never its data) and
  loads from the network. Offline, it says so and reloads itself when the
  connection returns.
- **Cache names carry the app's path** (`milo-v21@/milo/`), and cleanup only
  deletes this path's old versions (plus the pre-stamp `bigsix-vN` caches, and
  only when running at `/calisthenics-tracker/`, the one place that created
  them — `LEGACY_PATH` in sw.js, inert at `/milo/`; never change it). Cache
  Storage is shared by the whole `michele-minervini.github.io` origin, so a
  global cleanup would wipe other apps' offline copies — the old address's
  switch-off worker, too, deletes only `…@/calisthenics-tracker/` and
  `bigsix-vN`. The korea-trip app on the same origin cleans only its own
  `korea-*` caches (fixed September 2026); the self-repair above covers any
  app that doesn't.
- **When re-testing after a change, hard-reload / clear the service worker
  cache first** — a stale cache once made a correct fix look broken for a while.
- **Never do date math by adding `86400000` ms.** Use the calendar-day helpers
  (`startOfDay` / `addDays` / `dayDelta`) in `model.js`, or daylight-saving days
  silently drop or duplicate.
- **What gets stored is pinned by tests.** `model.js` holds the default state,
  the sanitizers every load / restore / sync goes through, and the merge.
  `tests/fixtures/sanitize-v<N>.json` (hand-written cases) and
  `recorded-v<N>.json` (fingerprints of 400 random states and 300 merges, both
  orders), N being the current data version, record their exact output;
  `tests/model-test.js` and `tests/merge-test.js` fail on any change. A
  deliberate change to the stored shape bumps `MODEL_VERSION` in `model.js`
  and re-records with `node tools/record-fixtures.js`, which refuses to run
  otherwise — never "fix the test" to match.
- **The backup-link payload order is frozen** (`PAYLOAD_ORDER` in `app.js`) so
  old links keep importing correctly — never reuse the radar's axis order for it.
- **Sync merges must stay commutative and idempotent.** Both devices run the
  same `merge()` with no server to arbitrate, so `merge(a,b)` and `merge(b,a)`
  have to produce byte-identical results — otherwise the two copies never
  compare equal and the devices push at each other forever. Every sort inside
  it falls back to the id for exactly this reason; a sort on timestamp alone is
  not a total order. `tests/merge-test.js` covers this.
- **The plan is derived, never stored.** `prescribe()` reads your current step
  and standard on every render. That is the whole reason the plan follows you
  when you level up — resist any urge to cache it, or it will go stale exactly
  when it matters.
- **An easier variation must never award a standard.** Variations are tagged
  `easier` / `same` / `harder` in `data.js`; `saveLog` skips the auto-detection
  for `easier` ones. Otherwise slow negatives would "earn" a step you can't do.
- **Data v5 (September 2026) and the sync cutover.** `model.js` defines the
  stored shape (top of the file). Log entries have kinds — calisthenics (no
  `kind`), `gym`, `quick`, `body` — so gym tracking can build on it; settings
  merge per field via `pm` stamps; merge is commutative, idempotent and
  associative (tests/merge-test.js checks all three on random states). Sync
  reads and writes only `/u/<code>m5`. The old `/u/<code>` record (data v4)
  was also read, for its training, until P7 retired that read in milo-v37
  (cutover 27 Sep 2026 + 60 days); it is left in the database untouched.
- **Settings carried over from v4 never beat a v5 choice.** Migration stamps
  them at the old `prefsMts`, capped at `MODEL.MIGRATED_PREFS_MAX` (the v5
  release instant), and every v5 change is stamped after it (`stampPref`).
  Otherwise an old copy still running after the update (an iPhone home-screen
  app resumes rather than reloads) could touch its rest timer and, once it
  migrated, undo a routine picked in v5. Don't move that constant.
- **Names from stored data are never used as plain-object keys.** Ids, split
  and equipment names pass format checks that "constructor" and "__proto__"
  also pass; lookup tables keyed by them are `Object.create(null)` (model.js
  `dict()`), such names are refused where a table is keyed by a setting
  (`plainName`), and app.js looks presets up by own key only.
- **Never strip data from a newer version.** `MODEL.isNewer()` guards every
  entry point: sync (the cloud is newer → pause, don't push), load (stored data
  is newer → read-only + banner, never save), another tab (same), restore
  (refused). Any change to the stored shape must bump `MODEL_VERSION`, so
  these guards can recognise it — fix forward, never revert across a bump.
  (v5 shipped on its own because older copies had no guards yet. Since v5
  they do, so v6 shipped together with the feature that needed it: a build
  that knows the new shape but still writes entries the old way would have
  erased the new marks.) Keep the cloud record's name (`m5`): an older device
  only stops when it SEES the newer data there. Each bump takes a fresh
  safety-copy key (`milo.pre6`), since a copy is never replaced.
- **Reset / replace-from-backup mark themselves** (`milo.replaceAt`) so other
  open tabs adopt the result instead of merging the removed sessions back.
  With sync on, other devices still merge them back — that's inherent to a
  union merge and the dialogs say so.
- **Anything arriving from the network goes through `sanitizeState()`** before
  it is merged, same as a restored backup file. Treat the cloud copy as
  untrusted input, because anyone holding the sync code can write to it.
