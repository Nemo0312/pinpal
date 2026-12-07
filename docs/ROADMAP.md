# RowSpam's Planner: Feature & Task List

RowSpam's Planner (formerly PinPal) is one private, offline web app combining:

- **PinPal**: injection tracking, schedules, volume usage, labs/biomarkers.
- **training** repo: week-by-week training, nutrition, meal prep, grocery lists, compounds and supplements, daily time blocks, body stats and progress photos.

The training repo is mostly written-out _plans_. Only 1 of 11 weekly weigh-ins was filled in, and the training pages have no sets recorded. So the main thing the new app has to get right is **making it fast to log what you actually did against the plan**, not just storing more plans.

## Ground rules (carried over from both projects)

- **Local-only.** Data is encrypted in the browser with a passphrase. There is no backend, no analytics and no accounts. The one exception is the opt-in AI shopping helper below, which sends only grocery totals, and only when the user confirms.
- **Backups are files.** Encrypted export/import is the only way to move data or recover from loss.
- **Record, don't advise.** The app stores the protocols, targets and plans the user enters. It only does arithmetic on them (mg → mL, weekly ÷ days, grams for an equal-protein swap). It never suggests or changes a dose or a nutrition target. The one exception is **opt-in level estimates** (feature 13): modelled only from parameters the user enters, always labelled as estimates, with no target ranges or advice.
- **Discreet reminders.** Calendar exports and the lock screen never show substance names or doses.
- **No AI in planning.** Users build their own plans in the app by picking from built-in option lists (exercises, foods, frequencies, time blocks, day types). Nothing is generated for them.
- **Optional AI shopping helper.** Off by default. With the user's own Anthropic API key (stored encrypted in the vault), Claude can turn the app's exact grocery totals into a store-ready list. The request holds only food names, categories, grams and buy form; the user sees exactly what will be sent and confirms each time. Nothing else from the vault is ever sent.
- **Custom everything.** Every built-in list can be extended by the user: exercises, foods, meals, compounds/supplements, time-block types, day types, biomarkers, check-in measurements and daily metrics. Custom entries work exactly like built-in ones (pickers, logs, charts, exports).
- **User-chosen plan length.** Plans are built for a block whose length the user picks (e.g. 4, 8, 12 weeks, or a custom number of weeks).
- **Data, not suggestions.** Trends and totals are shown; the app never proposes plan changes (no automatic carb or dose adjustments). Suggestions only come from a person the user chose (coach review, feature 14), and the user accepts or rejects each one.

---

## Features

### 1. Platform

- Passphrase setup and unlock, with auto-lock after inactivity. A clear warning that a lost passphrase means lost data.
- Encrypted storage in IndexedDB (via Dexie). Data is decrypted into memory after unlock.
- Encrypted backup export/import, plus a reminder to back up (e.g. "last backup 9 days ago").
- Installable offline web app (PWA). Asks the browser for persistent storage so data isn't silently cleared.
- Settings: units (kg/lb, g/oz), week start day, default time slots, auto-lock time.

### 2. Today (home screen)

- The day's timeline, built from the day type (training or rest) and its time blocks: wake, cardio, meals, shakes, gym, injection, bed.
- Each block shows what's attached to it: meal, supplements, injection, workout.
- One tap marks an item done and writes the log entry. Longer press edits the dose, time or amount.
- Items show as due, overdue (past the grace window) or done. "As needed" items get a quick-log button.
- A daily progress bar showing how much is done.

### 3. Protocol: compounds, medications, supplements

_This replaces PinPal's "injectables" with one item model that covers every route._

- **Items:**
  - Name and kind: compound, medication or supplement.
  - Route: injection, oral or topical.
  - Strength: concentration for injectables (e.g. 200 mg/mL), per-capsule amount for oral items.
- **Regimens** (dose plus frequency):
  - Which days: every day, every other day, every N days, specific weekdays, certain day types (e.g. training days only), or as needed.
  - When in the day: one or more doses per day, each linked to a time block and/or a clock time.
  - Weekly totals can be split across days, e.g. 400 mg/wk ÷ 7.
  - Doses can be linked to a time block, e.g. "Vitamin C dose 1/2 with mid-morning shake".
- **Dose log:** dose, time, and the calculated injection volume in mL for injectables. Optionally the injection site. Entries can't be edited once saved; corrections are added as new entries.
- **Stock:** vials and bottles (size, date opened). Shows remaining amount and estimated days left based on logged use.
- **Protocol history:** what the regimen was during any given week.

### 4. Training

- **Exercises:** an exercise library, plus workout templates for each split day (e.g. Push with chest focus) with exercise slots and alternatives ("Flat or incline press").
- **Weekly plan:** which day is which workout or rest. Copy last week's plan forward.
- **Workout logging:**
  - Record sets × reps × weight, with last session's numbers shown next to each exercise.
  - A rest timer is optional.
- **History:** per-exercise history, best sets (PRs) and a volume chart.
- **Cardio log:** type, duration, speed, fasted yes/no.

### 5. Nutrition

- **Food database** with per-100g macros and raw/cooked/dry status, seeded from `substitutions.md`. Cooked-yield factors (e.g. chicken ≈ 75%) are stored per food.
- **Meals:** templates built from foods and grams (e.g. "Breakfast (fixed)", "Pre-workout shake"). They can be varied by day (which fruit, which carb).
- **Targets:** day types with macro targets (training vs rest), plus an optional eating window (e.g. a rest-day eating window of 12:00–21:30).
- **Day plans:** meals assigned to time blocks, with planned vs target macros for the day.
- **Eaten log:** tick a meal as eaten, or record a deviation such as a cheat meal or an amount change.
- **Substitution calculator:** pick a food to swap out and a replacement. It shows grams for equal protein (or carbs) and the change in fat and calories.

### 6. Meal prep & groceries

- **Weekly totals:** the week's meal plan turned into batch totals per meal, i.e. portions × servings.
- **Grocery list:**
  - Generated in raw/purchase weight, with cooked → raw yield conversion and g ↔ lb.
  - "Buy extra" factors for peel, core and leafy-green shrinkage.
- **Prep sessions:** split the cooking into sessions by fridge life (e.g. Sun covers Mon–Wed, Wed covers Thu–Sun). Flag portions to freeze.
- **Pantry:** a stock checklist for powders and pantry items.

### 7. Body & progress

- **Check-ins:** weight and body fat, plus optional measurements and notes.
- **Progress photos:**
  - Stored encrypted.
  - Tagged by date, week and pose.
  - Side-by-side compare between any two dates.
- **Charts:** weight trend with a moving average, and check-in history.

### 8. Labs & vitality

- **Labs:** lab events with biomarker values, units and reference ranges, and a trend chart per biomarker. No interpretation.
- **Vitality** (from the JENSEN kit): daily sleep (hours, quality) and energy (1–5).

### 9. Weekly planning & review

- **Week view:** each day's type, workout, meals and doses at a glance.
- **Plan the next week:** clone this week, edit, publish.
- **Weekly review:** how much of the plan was done (doses, meals, workouts), the weekly average weight and a notes field.

### 10. Plan builder

- Every plan is built in the app from pickers, not free text:
  - **Training:** split days and exercise slots chosen from the built-in exercise library.
  - **Nutrition:** meals built from the food database with gram amounts; day types with macro targets.
  - **Protocol:** items with a strength and dose; frequency chosen from presets (daily, every other day, training days, rest days, N× a day, as needed).
  - **Schedule:** time blocks chosen from preset block types (wake, cardio, meal, shake, gym, injection, bed) with a time.
- **Custom entries:** any picker has an "Add custom…" option, so a missing exercise, food, block type or frequency can be created on the spot and reused later. Custom entries can be edited, archived and exported.
- **Custom tracking fields:** users can add their own fields to check-ins and daily logs (e.g. waist measurement, resting heart rate, mood), each with a name, unit and type (number, scale, yes/no, text). They appear in charts and exports like built-in fields.
- **Plan duration:** when starting a block, the user picks a start date and a length (preset 4 / 8 / 12 / 16 weeks or a custom number of weeks). The block can be extended or ended early.
- Plans can be copied week to week and edited.

### 11. Sharing & export

- **Quick export:** one button on the week view and on Progress. Pick the sections (plan, logs, check-ins, photos, labs) and a date range, then pick a format:
  - **PDF report:** readable summary for a coach or doctor, photos optional.
  - **CSV:** raw logs for spreadsheets.
  - **JSON:** full data dump (unencrypted, unlike the backup file).
  - **Markdown:** the week in the same readable layout the old site used.
  - **Calendar (.ics):** reminders with neutral titles.
- **Email it:**
  - On phones and most desktop browsers, the system share sheet (Web Share API) opens the user's mail app with the file attached.
  - Where file sharing isn't supported, the file downloads and a pre-filled email (`mailto:` with subject and body) opens, asking the user to attach it. Browsers can't attach files to `mailto:` links.
  - The app never sends email itself; there's no server.
- **Privacy warning:** before any export, a clear notice that the exported file is _not_ encrypted and anyone who receives it can read it. Photos are off by default.

### 12. Import

- **One-time import from the `training` repo**, with the user choosing what to bring in:
  - **Range:** which weeks to import (any span of weeks 01–12).
  - **Detail:** full detail (training, nutrition, meal prep, schedules, protocol, notes) or essentials only (protocol, foods from `substitutions.md`, photos, stats).
  - Anything that doesn't match a built-in option becomes a custom entry; free text that doesn't map anywhere is kept as notes.
- **Bulk add & edit:** foods, meals, exercises, compounds/medications/supplements and workouts from a YAML or JSON file, matched by name, with a documented format ([`docs/bulk-format.md`](bulk-format.md), also shown in the app), an example and the user's own library as downloads, and a preview before anything is saved.

### 13. Level estimates (pharmacokinetics graph)

- **Opt-in per item.** Turned on per item. Parameters come from the reference list below or are entered by hand, and can always be edited.
- **Reference list:** a built-in, read-only snapshot of the "SteroidPlotter Data" sheet ([source](https://docs.google.com/spreadsheets/d/1Hrbw5eXb8bw1YfZZmBHHS3IY_j95V5DJsc6-piO__Ns), 65 compound/ester rows across steroids, peptides, pharmaceuticals and SARMs, last modified 2025-09-03). Each row has the half-life, time to peak (Tmax), peak (Cmax), bioavailability, the model type and source links.
  - Picking a row copies its values onto the item as editable defaults, with the source shown.
  - **Quality flags** are shown next to the values, taken from the sheet's notes: animal study (horses, dogs), AI-estimated values, "no high-quality sources", values adjusted with a multiplier, settings cloned from another compound, and missing values.
  - Missing values (`---`, `n/a`) stay empty and are never guessed.
  - The snapshot is a data file in the repo, re-imported by a script when the sheet is updated, and credited to its author.
  - It contains no interaction data, and the app adds no interaction checker.
- **Graph:** estimated amount in the body over time, built from the actual dose logs (solid line) and projected forward from active regimens (dashed line). Shown per item, with a combined view for items sharing a unit.
- **Model:** one-compartment, first-order elimination (each dose decays by half every half-life, and doses add up). Where Tmax is known, first-order absorption is added, with the absorption rate solved from Tmax and the half-life. Bioavailability, when known, scales each dose. The model and the parameters used are shown under the graph.
- **Clearly an estimate:** labelled "Estimate" everywhere, with a note that real levels vary by person and only a lab test measures them. It shows amount (e.g. mg), not blood concentration: the sheet's Cmax values use different units per compound with no stated dose basis, so they're kept for reference only and not used in the graph.
- **No interpretation:** no target ranges, no "too high/low" markers, no alerts. Lab results can be shown on the same timeline as separate points, without comparison or commentary.

### 14. Coach review (via files)

- **Send for review:** the user exports a review file (chosen sections and date range, optionally protected with a share password) and emails it as in feature 11.
- **Review mode:** the coach opens the same web app and loads the file. Nothing is saved on the coach's device beyond that session, and no passphrase or account is needed.
- **Comments:** the coach can comment on any item: a planned day, meal, exercise slot, regimen, check-in or photo.
- **Suggested edits:** the coach can propose changes (e.g. sets, foods, grams, time blocks), shown highlighted against the current plan, like tracked changes.
- **Send back:** the coach exports a review-response file and emails it back.
- **Apply:** the user imports it, sees comments and highlighted suggestions in place, and accepts or rejects each one. Accepted edits go through the normal editors and validation. Reviews are kept as a history.

---

## Data model sketch

```
Item ─< Regimen ─< DoseLog            Item ─< Stock (vial/bottle)
DayType (training/rest) ─< TimeBlock  WeekPlan: date → DayType + WorkoutTemplate + DayNutritionPlan
Exercise ─< WorkoutTemplate slots     WorkoutLog ─< SetLog
Food ─< MealTemplate items            DayNutritionPlan ─< planned meals → MealLog
CheckIn, Photo, Measurement           Lab ─< Biomarker
VitalityLog                           Settings (single row)
```

The app works out "done vs planned" by comparing logs against the plans. It doesn't store a separate completion record.

---

## Task list

### Phase 0: Setup

- [x] Tag the old React Native code (`rn-legacy`), start a new branch and remove the React Native scaffolding.
- [x] Scaffold Vite + React + TypeScript, Tailwind + shadcn/ui, React Router.
- [x] Tooling: oxlint, Prettier, Vitest, Playwright, and a GitHub Actions CI pipeline (lint, typecheck, test, build).
- [x] Rewrite `AGENTS.md` and `docs/architecture.md` for the new stack and these ground rules.
- [x] Write Zod schemas for the full data model (`src/domain/`), including custom entries (`isCustom`, archived) and user-defined tracking fields.

### Phase 1: Foundation

- [x] Crypto module: key derivation from the passphrase, AES-GCM encrypt/decrypt, tests.
- [x] Dexie database storing encrypted blobs, with schema versioning.
- [x] In-memory Zustand store: load and decrypt on unlock, encrypt and save on every write.
- [x] Screens: first-run passphrase setup, unlock, auto-lock.
- [x] Encrypted backup export/import with a round-trip test, plus the backup reminder.
- [x] PWA manifest and service worker, persistent-storage request, offline check.
- [x] App shell: navigation (Today, Protocol, Training, Nutrition, Progress, More), settings and units.
- [x] Reusable picker component with "Add custom…" built in (`LibraryPicker`), ready for every library from Phase 2 on.
- [x] Plan blocks: start date + user-chosen length, extend or end early.
- [x] Custom tracking fields: definition editor (name, unit, type) and form rendering (`TrackingFieldInput`). Charts and exports pick them up when those are built (Phases 3, 7 and 9).

### Phase 2: Protocol + Today (MVP: replaces the old PinPal core)

- [x] Item and regimen editors, covering all the frequency types. Raw RRULE text was replaced by "every N days" plus specific weekdays, which cover the same patterns without typing rules.
- [x] Engine that turns regimens into dated doses for a given day or week (pure functions, well tested).
- [x] Dose logging with mg → mL calculation (plus U-100 syringe units), correction and undo entries, skip, and an optional site.
- [x] Stock tracking: remaining amount and days left.
- [x] Day types and time-block templates, plus a weekly day-type pattern per plan block with per-day overrides from Today.
- [x] Today screen: timeline, check-off, due/overdue/done, as-needed quick log.
- [x] .ics export with neutral event titles.
- [x] Open tabs stay in sync (BroadcastChannel); text-only UI with no pictogram icons.

### Phase 3: Body & progress

- [x] Check-in form and history, including custom check-in fields.
- [x] Encrypted photo storage (resized to 1600 px, thumbnails, location data stripped by re-encoding), gallery, viewer and side-by-side compare; photos are included in backups (backup format v2).
- [x] Trend chart for weight, body fat and any numeric custom field, with a 3-check-in average.

### Phase 4: Training

- [x] Exercise library (61 built-ins, added to existing vaults automatically; custom exercises from any picker) and workout templates with alternatives, target sets and rep ranges.
- [x] Weekly split planner: workout per weekday in the block's weekly pattern, per-date changes, copy a week to the next.
- [x] Workout logger showing last session and best set, alternatives per slot, warm-up sets, plus a rest timer.
- [x] Per-exercise history, best sets (heaviest, most reps, most volume) with a chart, and a cardio log.

### Phase 5: Nutrition

- [x] Food database seeded from `substitutions.md` (88 foods with categories, cooked/dry basis, estimate flags, and cooked yields / buy-extra factors / fridge life for Phase 6), custom foods, added to existing vaults by name.
- [x] Meal template builder with live macro totals.
- [x] Day-type macro targets and eating windows; each time block has a usual meal, swappable per date in the week planner (copied forward with the week).
- [x] Meals on Today: eaten, skipped, or changed (adjusted foods and/or a note), with target / planned / eaten totals.
- [x] Substitution calculator matching protein, carbs, fat or calories, with the difference in the other macros.

### Phase 6: Meal prep & groceries

- [x] Weekly batch totals per meal.
- [x] Grocery list generator: cooked-to-dry/raw conversion via yields, "buy extra" factors for peel, grams and lb, pantry items listed as "check at home", tick-off state saved per week.
- [x] Prep-session planner: choose prep days, each date covered by the latest prep day before it, portions past a food's fridge life flagged to freeze.
- [x] Optional AI shopping helper (Claude, user's own key): preview of the exact payload, confirm, store list saved with the week.

### Phase 7: Labs, vitality & level estimates

- [x] Lab and biomarker entry (26 built-in biomarkers, custom ones, the lab's printed ranges), per-biomarker history and trend chart.
- [x] Daily sleep and energy log on Today (plus custom daily fields), charted on Progress.
- [x] `npm run import:pk` imports the SteroidPlotter sheet (CSV export, RFC 4180 parsing, missing values kept empty) into `src/domain/reference/pkReference.json` with quality flags and attribution; 65 entries.
- [x] Optional per-item estimate parameters (half-life, time to peak, bioavailability), copied from the reference list or entered by hand.
- [x] Pure estimation engine: one compartment, Bateman absorption solved from Tmax (both branches), superposition; tested against hand calculations and the steady-state formula.
- [x] Estimate graph: logged doses solid, schedule projection dashed, "Estimate" labels, model and parameters shown, lab dates marked on the time axis (one y-axis, no overlaid lab values).

### Phase 8: Planning, review & migration

- [x] Week view, plus clone and edit for next week. Each day shows its day type, workout, meals
      (swaps marked), doses and a per-date note; days are edited in place and copied forward.
- [x] Weekly review with adherence numbers: doses, meals, workouts, cardio, sleep and energy
      averages and weight, counted up to today. Plain counts; nothing is scored. Week notes, with
      imported notes kept alongside.
- [x] Importer for the `training` repo (More → Import training log): folder picker, week-range
      picker, essentials vs full detail, preview with notes and warnings, photos. Unmatched
      exercises and block types become custom entries; "X or Y" slots become alternatives.
      Importing the same weeks again adds nothing.

### Phase 9: Sharing & export

- [x] Export dialog on Week and Progress: date range, format, sections (plan, logs, check-ins,
      labs, photos; photos off by default), and an unencrypted-file warning that must be ticked.
- [x] PDF report generator (client-side, pdf-lib loaded only when needed): tables with wrapped
      cells and repeated headers, photos two per row.
- [x] CSV (all tables in one file, formula-safe), JSON (tables plus raw records, never settings)
      and Markdown (overview, then week by week) exporters; calendar (.ics) from the same dialog.
- [x] Email via the share sheet (Web Share API with files), with download + `mailto:` fallback.

### Phase 10: Coach review

- [x] Review file format (versioned, optionally share-password protected): a request carries the
      range's readable tables plus the plan records a coach can comment on; a response carries
      comments and suggestions, each made against the value the coach saw. Settings never go in.
- [x] Review mode in the app ("Review someone else's file (coach mode)" on the lock and setup
      screens): no vault, kept in memory only. Comment on days, workout slots, meals, time blocks,
      dose schedules, check-ins and photos; edit sets and reps, grams, block times and doses,
      shown as tracked changes; save or share the response.
- [x] Import a response (More → Coach reviews): comments and highlighted suggestions with the
      current value, accept or reject each (accepted edits go through the normal schemas), review
      history. A "Coach" bubble next to each commented item shows the comments in place, and open
      suggestions can be accepted from it.

### After Phase 10 (2026-12-05)

- [x] Coaches can suggest dose changes (amount and unit), accepted through the regimen schema.
- [x] Coach comments shown in place: a "Coach" bubble next to each commented item, with open
      suggestions decided from it.
- [x] Bulk add & edit for foods, meals, exercises, compounds/medications/supplements and
      workouts (YAML or JSON), with the format guide in the app and in `docs/bulk-format.md`.

- [x] Sample data: an option when creating a passphrase fills the planner with a month of
      made-up history and plans (every record passes the normal schemas), with a "Start fresh"
      banner.

- [x] Dark mode: follows the device by default, or set Light or Dark under Settings →
      Appearance, or with the Dark mode / Light mode toggle in the top bar and on the lock screen;
      applied before the first paint, with dark native pickers.

- [x] Home-screen install help on the lock screen (install prompt or device steps, iOS storage
      note) and a phone pass: safe areas, touch sizes, no input zoom, no pull-to-refresh, checked
      on every screen at 390 px.

### Review round 1 (2026-12-06)

- [x] Dose entry simplified: "Amount per dose", the volume to draw up in plain words, a weekly
      amount calculator that knows how many times a week the schedule has, and a "How dosing
      works" help bubble (hover or tap).
- [x] Clock and date at the top right.
- [x] Half-typed forms survive a lock or the app being sent to the background.
- [x] Automatic encrypted backup when the app locks after changes: to a chosen file (Chrome and
      Edge on computers) or as a download.

### Later / undecided

- [ ] Optional end-to-end encrypted sync.

---

## Decisions (2026-12-03)

- **Name:** RowSpam's Planner.
- **Custom entries:** allowed everywhere (exercises, foods, items, blocks, biomarkers, tracking fields).
- **Plan length:** chosen by the user per block.
- **Migration:** the user picks the week range and the level of detail at import time.
- **Sharing:** no live sharing. Quick export in several formats, emailed through the device's mail app.
- **Plans:** built by the user in the app from limited options. No AI in planning.
- **AI shopping helper (2026-12-04):** optional, user's own key, grocery totals only, confirm before each request.
- **Nutrition:** the app only shows data; it never suggests adjustments.
- **Level estimates:** included as an opt-in estimate graph. Parameters come from the SteroidPlotter reference sheet (editable defaults with sources and quality flags) or are entered by hand. No interaction checker.
- **Coach mode:** done through review files that go back and forth by email, not live access.
- **Reference data credit:** the SteroidPlotter sheet is credited to its author (gregbarnhurst / SteroidPlotter) in the app's About screen, next to the reference values, and in the README.

## Open questions

None at the moment.
