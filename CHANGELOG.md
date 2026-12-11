# Changelog

## Unreleased

- Bug report and suggestion forms on GitHub, a contributing guide (CONTRIBUTING.md) with a
  privacy-first way to report problems using sample data, and a pull request checklist.
- More has a "Report a problem or suggest something" link.
- An optional one-minute tour: offered once on Today, and any time from More. It opens each
  screen in turn and outlines what it's describing, with Back, Next and Skip (keyboard arrows
  and Escape work too).
- Builds can be rebranded: name, icons, colours, outside links, license text and the
  level-estimate reference list come from a brand folder (`brands/`, chosen with `BRAND=<id>`).
  The app's own build looks the same as before. Without a reference list, the level estimate
  asks for the values directly.

## 1.0.2 — 2026-12-07

- The app lives at its own domain, **https://rsplanner.xyz**, and the repository is now
  **Nemo0312/rs-planner**. The old `/pinpal/` address no longer serves the app; anything added
  to a home screen from it needs adding again from the new address (move data across with a
  backup).
- The source code on GitHub is linked from More and the About screen.

## 1.0.1 — 2026-12-07

- On iPhone and iPad in the browser, the setup screen now says up front to add the planner to
  the home screen and set it up there: the home-screen app keeps its own storage, separate from
  Safari, and Safari can clear a website's data after a week without a visit. The lock screen
  explains how to move an existing browser planner across with a backup.

## 1.0.0 — 2026-12-06

First release of RowSpam's Planner, a private, offline web app that replaces the React Native
"PinPal" tracker and the Markdown training log.

### Planning and logging

- Plan blocks with a chosen length, day types with timelines, a week view with per-date changes
  and copy forward.
- Compounds, medications and supplements: dose schedules, volumes from strength, stock, dose
  logs with corrections, calendar reminders with neutral titles.
- Training: exercises, workouts with alternatives, a set-by-set logger with history and records,
  cardio, rest timer.
- Nutrition: foods (USDA values), meals, macro targets, swaps, groceries and meal prep, an
  optional AI shopping helper (your own key, confirmed before each request).
- Check-ins with custom fields, encrypted progress photos, labs, sleep and energy, trend charts,
  a weekly review, opt-in level estimates from the credited SteroidPlotter reference sheet.

### Sharing and moving data

- Encrypted backups, plus an optional backup each time the app locks after changes.
- Exports (PDF, CSV, JSON, Markdown, calendar) behind an unencrypted-file warning; share sheet
  or email draft.
- Coach review files (optional share password), coach mode without a vault, and suggestions
  accepted one by one, shown in place.
- Bulk add and edit from YAML or JSON; importer for the old Markdown training log; sample data.

### Everyday use

- Passphrase lock, auto-lock, and forms that survive a lock or the app being sent away.
- Dark mode, a clock and date, phone-friendly layout, home-screen install help.

### Security

- Local-only: no server, no accounts, no analytics. Everything is encrypted in the browser
  (PBKDF2-SHA256, 600,000 iterations, wrapping an AES-GCM key; each record encrypted with its
  own IV and bound to its place).
- Strict content security policy, no inline scripts or runtime code generation, frame
  protection, size limits on loaded files, pinned build actions. See `SECURITY.md`.
