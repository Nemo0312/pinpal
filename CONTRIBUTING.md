# Reporting problems and contributing

Thanks for helping make RowSpam's Planner better. This page covers how to report a bug, suggest
an idea, report a security problem, and work on the code.

## Keep your data private

Issues on GitHub are **public**. The planner holds health data, so please never post:

- names of what you take, doses, weights, measurements, lab results or notes;
- progress photos, or screenshots that show any of the above;
- backup files, review files or exports (even encrypted ones);
- your passphrase or a share password.

The easiest way to show a problem without any of that is **sample data**:

1. Open https://rsplanner.xyz in a private window or another browser, so it starts empty
   (each browser keeps its own planner).
2. Create a throwaway passphrase and tick **Fill it with made-up sample data**.
3. Follow your steps there. Everything in it is made up, so screenshots are safe to share.

## Reporting a bug

Use the **[bug report form](https://github.com/Nemo0312/rs-planner/issues/new?template=bug_report.yml)**.
The more of these you include, the faster it gets fixed:

- **What happened, and what you expected.** "The stock count didn't go down after logging a
  dose" is more useful than "stock is broken".
- **Steps** to make it happen again, starting from a fresh or sample planner if possible.
- **App version:** More → About.
- **Device, browser and version**, and whether it's opened from the home screen or in the browser.
- **Screenshots**, with anything personal covered.

Before opening one, have a quick look at the [open issues](https://github.com/Nemo0312/rs-planner/issues)
in case it's already reported; a thumbs-up or an extra detail there helps too.

### When something goes badly wrong

- **The app won't open or shows a blank page:** reload once. If a new version was just
  published it can take a minute to arrive. Still blank? Report it with your browser and device.
- **"Some records couldn't be read" on Today:** your other data is fine. Report it with the
  app version; don't attach the backup.
- **Forgot the passphrase:** it can't be recovered by anyone, by design. A backup restores your
  data only with the passphrase that was current when it was made.

## Suggesting an idea

Use the **[suggestion form](https://github.com/Nemo0312/rs-planner/issues/new?template=feature_request.yml)**.
Describe what you're trying to do before how you'd solve it; there may be a simpler way.

Some things are out of scope on purpose:

- **No advice.** The planner records what you enter and does arithmetic on it. It won't recommend
  doses, nutrition or training changes, check interactions, or flag values as good or bad.
- **No sending data away.** No accounts, sync servers, analytics or tracking. The one exception
  is the optional AI shopping helper, which sends only food names and amounts after you confirm.

## Reporting a security problem

Please report it **privately**:
[Report a vulnerability](https://github.com/Nemo0312/rs-planner/security/advisories/new).
See [SECURITY.md](SECURITY.md) for what's in scope.

## Working on the code

Read [AGENTS.md](AGENTS.md) first: it has the rules the project follows (local-only, record don't
advise, schemas that stay readable by existing planners, phones first, the security policy) and
the layout of the code. [docs/architecture.md](docs/architecture.md) explains how the pieces fit.

```bash
npm install
npm run dev          # http://localhost:5173
npx playwright install chromium   # once, for the end-to-end tests
```

Before opening a pull request:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run e2e
```

- Keep changes focused, one topic per pull request, and describe what changed and why.
- Add or update tests: unit tests for logic in `src/domain/`, Playwright tests for anything a
  person does on screen.
- Check new screens at phone width (390 px) and in dark mode.
- No emojis or pictogram icons in the UI; use text.

### License of contributions

The project is under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). By opening a pull
request you agree that your contribution is offered under the same license.
