# RowSpam's Planner

A private, offline planner and log for training, nutrition, meal prep, compounds and
supplements, body check-ins, progress photos, labs, sleep and energy.

- **Private:** everything stays in your browser, encrypted with your passphrase. No accounts,
  no servers, no analytics.
- **Yours to build:** plans are built from option lists, and you can add your own exercises,
  foods, items and tracking fields.
- **Facts, not advice:** the app records what you enter and shows your data. It never
  recommends doses or changes to your plan.

> **Status:** early rewrite (Phase 0 done). See [`docs/ROADMAP.md`](docs/ROADMAP.md).
> The previous React Native app ("PinPal") is archived on the `legacy/react-native` branch.

## Development

Requires Node.js 22+.

```bash
npm install
npm run dev
```

| Command             | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start the dev server               |
| `npm run build`     | Typecheck and build for production |
| `npm run lint`      | Lint with oxlint                   |
| `npm run format`    | Format with Prettier               |
| `npm run typecheck` | Type-check the project             |
| `npm test`          | Unit tests (Vitest)                |
| `npm run e2e`       | End-to-end tests (Playwright)      |

First-time e2e setup: `npx playwright install chromium`.

Docs: [architecture](docs/architecture.md) · [roadmap](docs/ROADMAP.md) · [bulk file format](docs/bulk-format.md) · [agent guide](AGENTS.md)

## Credits

Pharmacokinetic reference values (half-lives, Tmax, Cmax, bioavailability and sources) come
from the [SteroidPlotter Data](https://docs.google.com/spreadsheets/d/1Hrbw5eXb8bw1YfZZmBHHS3IY_j95V5DJsc6-piO__Ns)
sheet by gregbarnhurst (SteroidPlotter).

## Disclaimer

RowSpam's Planner is a personal tracking tool. It does not provide medical advice; consult a
healthcare professional for medical guidance.
