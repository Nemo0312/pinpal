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
crypto/ (Web Crypto)  ◄── passphrase → key (PBKDF2), AES-GCM per record

domain/  ◄── Zod schemas + pure functions, used by every layer above
```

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

## Reminders

There is no server, so the web app cannot fire notifications while closed. The Today screen
shows due/overdue/done whenever it is open, and schedules can be exported as an `.ics` calendar
file (neutral event titles) so the user's calendar app does the reminding.

## Backups, export and sharing

- **Backup:** encrypted file export/import, the only way to move devices or recover data.
- **Quick export:** PDF / CSV / JSON / Markdown / `.ics`, unencrypted, behind a warning.
- **Email:** the Web Share API opens the device's mail app with the file attached; where that's
  unsupported, the file downloads and a `mailto:` draft opens.

## Storage durability

Browsers may evict site data. The app requests persistent storage
(`navigator.storage.persist()`), encourages installing it as a PWA, and reminds the user when
the last backup is old.
