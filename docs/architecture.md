# Architecture

RowSpam's Planner is a static, installable web app with no backend. Everything runs in the
browser; the only way data leaves the device is a file the user exports themselves.

## Layers

```
features/ (React screens)
   │  read state, call actions
   ▼
store/ (Zustand)  ◄── decrypted, in-memory copy of all data after unlock
   │  validate with domain schemas, encrypt, persist
   ▼
db/ (Dexie → IndexedDB)  ◄── stores only { id, encrypted blob } per record
   ▲
crypto/ (Web Crypto)  ◄── passphrase → KEK (PBKDF2) → unwraps the data key → AES-GCM per record

domain/  ◄── Zod schemas + pure functions, used by every layer above
```

### Encryption

- **Envelope encryption.** A random 256-bit AES-GCM data key (DEK) encrypts records. It is stored
  only wrapped by a key-encryption key derived from the passphrase (PBKDF2-SHA256, 600,000
  iterations, random salt; the parameters live in the vault metadata so they can be raised).
  Changing the passphrase re-wraps the DEK; records are not re-encrypted.
- **Non-extractable keys.** Once unlocked, the DEK is a non-extractable `CryptoKey` held in a
  closure inside the store, never in inspectable state. Locking drops it and all decrypted data.
- **Per-record AES-GCM** with a fresh 96-bit IV, and `collection:id` as additional authenticated
  data, so ciphertext can't be swapped between records undetected.
- **What stays readable in IndexedDB:** collection names, record ids and counts. Everything else,
  including names, dates and doses, is ciphertext.
- **Photos** are stored as separate encrypted blobs (`blobs` table, AAD `blob:<id>`), decrypted
  only when shown. They are re-encoded to JPEG (max 1600 px, plus a 400 px thumbnail) before
  encryption, which also strips EXIF metadata such as GPS location. Decrypted images are shown via
  object URLs that are all revoked when the app locks.
- **Auto-lock** after the user-chosen idle time, also checked when the tab returns from the
  background.

### Open tabs

Each tab holds its own decrypted copy. Writes post `{ collection, id }` (never data) on a
`BroadcastChannel`; other unlocked tabs re-read and decrypt that record from IndexedDB. Passphrase
changes, restores and erases post a vault message that locks every other tab.

### Why everything is decrypted into memory

Encrypted records can't be indexed or queried by the database, so after unlock the app decrypts
everything into the store and filters/sorts in memory. The data set is small (years of daily
logs is a few thousand records; photo bytes load on demand), so this is fast and keeps the
database layer trivial.

### Domain (`src/domain/`)

- `common.ts` — ids, dates, times, quantities, macros, the shared library-entry shape and
  custom tracking values.
- `library.ts` — catalogues users pick from (all support custom entries): exercises, foods,
  items (compounds/medications/supplements), block types, day types, biomarkers, custom
  tracking fields; plus user-built templates: meals, workouts, day schedules.
- `plan.ts` — plan blocks (user-chosen length), planned days, regimens and their frequencies.
- `logs.ts` — dose logs (append-only), stock, workouts, cardio, meals, check-ins, photos,
  labs and biomarker results, daily sleep/energy.
- `settings.ts` — single-row settings and defaults.
- `dosing.ts` — the dose engine: which day type a date has (block weekly pattern, overridden by a
  planned day), which regimens fall on a date, slot times (own time, else the linked block's
  start), effective logs after corrections, and dose status (taken, skipped, upcoming, due,
  overdue, any time, missed).
- `units.ts` — exact mass conversions (g, mg, mcg), injection volume (dose ÷ concentration),
  U-100 units; other units must match exactly.
- `stock.ts` — container levels from logged doses and days left from the planned schedule.
- `ics.ts` — neutral calendar export (one event per date and time, stable UIDs).
- `training.ts` — week dates, per-date overrides on top of the block's weekly patterns
  (`applyDayOverride`), exercise history from workout logs, set summaries and best sets.
- `pkEstimate.ts` — level estimates: one-compartment model, first-order elimination, optional
  first-order absorption with the rate solved from the time to peak, doses superposed. Output is an
  amount in the dose unit, never a concentration.
- `reference/pkReference.ts` — the level-estimate reference list of the brand being built
  (`brands/<id>/pkReference.json`, validated on load; empty when a brand has none). The app's own
  list is the SteroidPlotter sheet: regenerate it with `npm run import:pk`, never edit it by hand.
- `review.ts` — weekly review counts: planned doses, meals and workouts against logs for the
  days so far, cardio totals, daily-log averages and weight change. Counts only, no scores.
- `nutrition.ts` — macro arithmetic (portions, kcal at 4/4/9 when not given), the day's planned
  meals (block meals plus per-date swaps), eaten totals from meal logs, and substitutions.
- `foodSeeds.ts` — built-in foods from the user's substitutions reference (USDA values).
- `seeds.ts` — built-in library entries. Built-in exercises and foods missing from a vault (matched
  by name) are added on unlock, so later additions reach existing vaults.

### Relationships

```
Item ─< Regimen ─< DoseLog            Item ─< Stock
DayType ─< ScheduleTemplate (time blocks) ─< BlockType
PlanBlock ─< PlannedDay → DayType, WorkoutTemplate, planned meals → MealTemplate
Exercise ─< WorkoutTemplate slots     WorkoutLog ─< SetLog → Exercise
Food ─< MealTemplate items            MealLog → MealTemplate / Food portions
CheckIn, DailyLog ─ customValues → TrackingField
LabEvent ─< BiomarkerResult → Biomarker
Photo → encrypted blob
```

"Done vs planned" is derived by comparing logs with plans and regimens; it is never stored.

## Importing the old training log

`src/import/trainingRepo/` reads the Markdown weekly log (folders `week-NN` with `notes.md`,
`compounds.md`, `training.md`, `schedule.md`, `nutrition.md`, `meal-prep-guide.md` and
`pictures/`) chosen through a folder picker. Nothing is uploaded.

- `parse.ts` — tolerant parsers for each page (week titles, stats, doses and frequencies, workouts,
  time tables, the "This week" day list). Unparseable values are kept as notes, not guessed.
- `build.ts` — pure: parsed weeks + existing data → an `ImportPlan` of new records, a summary and
  warnings. Items and schedules come from the last selected week; full detail adds workouts,
  timelines, a plan block with per-date planned days, and each week's pages as imported notes.
  Anything that exists by name (or date, for check-ins and photos) is left alone, so a second
  import adds nothing.
- `save.ts` — writes the plan through the store in reference order, then re-encodes and encrypts
  photos (noted `Imported: <file>` so they aren't imported twice).

## Bulk add & edit

`src/bulk/format.ts` defines the YAML/JSON file (strict Zod schemas, so a misspelt field is an
error with its path) and the field lists that the in-app guide and
[`bulk-format.md`](bulk-format.md) are written from. `src/bulk/plan.ts` matches entries by name
(case and spacing ignored), merges only the given fields into existing records, validates every
result with the normal schema, and reports per-entry problems without blocking the rest. Meals
refer to foods and workouts to exercises by name, including ones added in the same file; editing
a workout keeps slot ids by position so coach notes stay attached. The user's library exports in the
same format, so editing it and importing it back is a round trip. YAML is read with `yaml`.

## Sample data

`src/demo/sampleData.ts` builds a month of made-up history and a month of plans relative to
today, from the built-in library, with a seeded random generator so it's the same every time.
Dose and meal logs come from the dose engine and planned meals, so the sample agrees with the
Week view and the weekly review; a test checks every record against its collection schema.
`features/demo/loadSampleData.ts` saves it after the vault is created, draws placeholder photos,
and sets `settings.sampleData`, which shows a banner with **Start fresh** (erase everything) and
hides the backup reminder.

## Locking: kept forms and automatic backup

All locks go through `lockApp()` (`src/features/lock/`): the Lock button, the idle timer and
the update prompt.

1. **Kept forms.** Dialogs use `useDraftDialog` (and on-page forms `useLockDraft`), which
   register what's typed while it differs from how the form opened. Before locking, and whenever
   the app goes to the background (phones may close it there), `saveOpenDrafts()` stores them as
   encrypted records in the `drafts` collection. After unlocking, a form on the current page
   reopens with its draft; forms on other pages are offered with a note and an Open link. Drafts
   are removed once the form is saved or closed, and dropped after a week.
2. **Automatic backup** (`settings.autoBackup`), only if a collection other than settings and
   drafts changed since the last one. Backups copy already-encrypted rows, so no extra key
   handling is needed. `file` writes to a file chosen once with the File System Access API
   (Chrome and Edge on computers; the handle lives in a small device-only IndexedDB store,
   `src/lib/deviceStore.ts`), pausing with a notice if the browser withdraws permission.
   `download` (other browsers) downloads a backup file.
3. Then the key and decrypted data are dropped, even if a step above failed.

## Reminders

There is no server, so the web app cannot fire notifications while closed. The Today screen
shows due/overdue/done whenever it is open, and schedules can be exported as an `.ics` calendar
file (neutral event titles) so the user's calendar app does the reminding.

## Backups, export and sharing

- **Backup:** a JSON file holding the wrapped data key and every encrypted row and photo blob,
  copied as-is (format version 2; version 1 files without photos still restore).
  It opens only with the passphrase that was current when it was made. Restoring decrypts and
  validates every record first, then replaces all local data in one transaction, and the app
  unlocks with the backup's passphrase.
- **Quick export:** PDF / CSV / JSON / Markdown / `.ics`, unencrypted, behind a warning the user
  must tick. `src/export/tables.ts` turns the chosen sections and date range into readable tables
  (names resolved, units attached, dose corrections applied); `formats.ts` writes CSV (one file,
  cells starting with `=`, `+`, `@` are prefixed so spreadsheets don't run them), Markdown (week by
  week) and JSON (tables plus the raw records; settings are never exported because they can hold
  the AI key); `pdf.ts` lays out a PDF with pdf-lib, loaded on demand. Photos are off by default and
  only embedded in PDF and JSON.
- **Email:** `src/lib/share.ts` hands the file to the Web Share API, which opens the device's mail
  app (or any other target) with it attached; where file sharing is unsupported, the file downloads
  and a `mailto:` draft opens with only a subject and a line asking to attach it.

## Coach review

Review files go back and forth by email like any export; there is still no server.

- `src/review/file.ts` — the versioned file format. A **request** holds the range's export tables
  and the plan records a coach may comment on or edit (workouts, meals, timelines, dose schedules,
  check-ins, photo metadata and optional images) plus the names they refer to. A **response**
  holds comments (each pointing at a target such as a day or a workout slot) and suggestions.
  Either can be sealed with a share password (PBKDF2-SHA256, 600,000 iterations → AES-GCM); a
  response is sealed with the request's password. Settings are never included.
- `src/review/build.ts` — pure builders: the request from the vault, the response from the coach's
  draft (edits that differ from the file become suggestions), and labels for targets and changes.
- **Coach mode** (`src/features/coach/CoachApp.tsx`) opens from the lock and setup screens, needs
  no vault and writes nothing to storage; closing the tab discards it.
- **Suggestions** (`src/domain/coachReview.ts`) record the value they were made against, so the
  owner sees whether the plan still matches (`ready`), already has it, has changed since, or no
  longer has the target. Accepting runs `applySuggestion`, which validates with the record's normal
  schema before saving. Decisions and comments are kept in the `coachReviews` collection.
- The coach can suggest doses (amount and unit) as well as sets and reps, grams and block times.
- **In place:** `CoachNoteBubble` puts a small "Coach" marker next to each thing that has comments
  or open suggestions (days in the Week view, workouts and their exercises, meals, timeline blocks,
  dose schedules, check-ins, photos). It opens a bubble with the comments, and open suggestions
  can be accepted there. Inside edit dialogs the bubble is read-only, because the dialog's unsaved
  copy would overwrite an accepted change.

## Optional AI shopping helper

The only feature that can make a network request with user data, and only when the user turns it
on and confirms each request.

- **Setup:** Settings → AI shopping helper. The user's Anthropic API key and model name are stored
  in the encrypted settings record (so also in encrypted backups). Default model `claude-opus-5-5`.
- **Payload:** `buildShoppingRequest` maps the week's grocery lines to `{ food, category, grams,
form, checkStockOnly }`. No meal names, dates, day types, doses, body data or notes. The
  Groceries screen shows this exact JSON before sending.
- **Request:** `@anthropic-ai/sdk` in the browser (`dangerouslyAllowBrowser`, the key is the
  user's own), `client.beta.messages.parse` with a Zod output schema, `effort: "low"`, and
  `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`) so a classifier decline retries on
  the recommended fallback model. Refusals and cut-offs surface as plain messages.
- **Result:** saved in the week's `shoppingLists` record next to the tick-off state, labelled with
  the model that made it. The exact grocery list stays the source of truth.

## Themes

Light and dark come from the shadcn tokens in `src/index.css` (`:root` and `.dark`), switched by
`next-themes` with a class on `<html>`. The choice (system, light or dark) is kept in
localStorage, not the vault, so the lock screen can use it. It's set in Settings → Appearance or
with the `ThemeToggle` in the top bar and on the lock, setup and coach screens; an inline script in `index.html` sets
the class and `color-scheme` before React loads, so there's no flash, and `ThemeColorSync` keeps
the browser toolbar colour in step. Charts draw with CSS variables, so they follow the theme.

## Phones and the home screen

- `index.html` sets `viewport-fit=cover` and the Apple home-screen tags; the top bar, bottom
  navigation, lock screen and pinned bars pad themselves with `env(safe-area-inset-*)`.
- `index.css`, on touch screens: buttons, inputs and select triggers are at least 36–40 px tall;
  inputs are at least 16 px on iOS so focusing doesn't zoom; pull-to-refresh is off because a
  reload locks the app.
- `src/lib/install.ts` captures the browser's install prompt at start-up and detects iOS and
  whether the app is already running from the home screen; `InstallAppHelp` on the lock and setup
  screens shows the prompt or device-specific steps, including the iOS note that the home-screen
  app's storage is separate from Safari's.

## Storage durability

Browsers may evict site data. The app requests persistent storage
(`navigator.storage.persist()`), encourages installing it as a PWA, and reminds the user when
the last backup is old.
