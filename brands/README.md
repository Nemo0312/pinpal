# Brands

Each folder here is one build of the app: the app's own (`rowspam`) and, on the `main-wl` branch,
the white-label demo (`white-label`). Signed clients get their own private repository with their
brand folder (see "Adding a client"); client brands never go in this repository. A build uses
exactly one brand:

```bash
npm run build                      # the "default" in brands/index.json
BRAND=acme-clinic npm run build    # brands/acme-clinic/
BRAND=acme-clinic npm run dev
BRAND=acme-clinic npm run e2e      # the e2e tests run against any brand
```

`index.json` names the default brand: `rowspam` on `main`, `white-label` on `main-wl`. That one
line and the brand folders are the only things that differ between the two branches, so merging
`main` into `main-wl` stays conflict-free. Never put brand-specific text, colours or files anywhere
else in the code; add a field to the brand schema instead (`src/lib/brandSchema.ts`).

## A brand folder

```
brands/<id>/                 id: lowercase letters, digits and dashes
  brand.json                 required: name, colours, links, license
  pkReference.json           optional: the level-estimate reference list
  public/                    the icons, served at the site root
    favicon.svg              the source logo (square); the rest is generated from it
    favicon.ico
    apple-touch-icon-180x180.png
    pwa-64x64.png
    pwa-192x192.png
    pwa-512x512.png
    maskable-icon-512x512.png
```

### brand.json

| Field         | Required | What it does                                                                                                                                                                                                    |
| ------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | yes      | Header, lock screen, page title, install prompt, exports, emails, PDF reports.                                                                                                                                  |
| `shortName`   | yes      | Label under the home screen icon (12 characters at most).                                                                                                                                                       |
| `description` | yes      | Install prompt and search results.                                                                                                                                                                              |
| `storageId`   | yes      | Names the browser storage and the `format` tag inside backup, export and review files. Set once before the first release and **never change it**: existing data and files would stop opening. Unique per brand. |
| `fileSlug`    | yes      | Start of downloaded file names, e.g. `acme-backup-2026-12-10.json`.                                                                                                                                             |
| `themeColor`  | no       | `{ "light": "#ffffff", "dark": "#0a0a0a" }`: the browser and status bar around the app.                                                                                                                         |
| `colors`      | no       | `{ "light": { ... }, "dark": { ... } }`: overrides for the theme tokens listed in `BRAND_COLOR_TOKENS` (`primary`, `primary-foreground`, `ring`, `chart-1`...).                                                 |
| `links`       | no       | `[{ "label", "description", "url" }]`: listed under More and on the About screen (support page, website).                                                                                                       |
| `license`     | no       | `{ "text", "url"? }`: the License card on the About screen.                                                                                                                                                     |

Set both `light` and `dark` colours and check the result in both themes: a `primary` that reads
well on white usually needs a lighter shade on the dark background, and `primary-foreground` must
stay readable on top of it.

### Icons

Draw or export the client's logo as a square `public/favicon.svg`, then generate the rest:

```bash
BRAND=acme-clinic npx pwa-assets-generator
```

Check `maskable-icon-512x512.png`: Android crops it to a circle, so the logo needs room around it.

### pkReference.json (level estimate reference list)

Leave it out and the level estimate asks for the values directly (half-life, time to peak,
bioavailability). To give a client a pick list, fill in the values they supply, one entry per
compound and form, with their sources. Don't copy the `rowspam` list: it's the SteroidPlotter
sheet, third-party data used with credit in the app's own non-commercial build only.

```json
{
  "title": "Acme Clinic reference values",
  "author": "Acme Clinic",
  "entries": [
    {
      "id": "testosterone-cypionate",
      "compound": "Testosterone",
      "form": "Cypionate",
      "category": "Testosterone",
      "halfLifeDays": 8,
      "tmaxDays": 2,
      "cmax": null,
      "bioavailability": null,
      "model": null,
      "multiplier": null,
      "sources": ["https://example.org/source"],
      "notes": [],
      "flags": []
    }
  ]
}
```

`url` (http or https) and `importedAt` are optional. Unknown values are `null`, never guessed.
`flags` uses the values in `pkQualityFlagSchema` (`src/domain/reference/pkReference.ts`). The About
screen credits the list (title, author, url) when it has entries. `npm test` checks every
`brand.json` and `pkReference.json` here.

## Adding a client

Each signed client gets their own private repository, a copy of `main-wl` that keeps pulling
updates from it. Client names, logos and reference values stay out of this public repository.

1. Create an empty private repository for the client (for example `rs-planner-acme-clinic`) and
   push `main-wl` to it as its `main`:

   ```bash
   git clone https://github.com/Nemo0312/rs-planner.git rs-planner-acme-clinic
   cd rs-planner-acme-clinic
   git checkout main-wl && git branch -M main
   git remote rename origin upstream
   git remote add origin <the client repository's URL>
   git push -u origin main
   ```

2. Copy `brands/white-label/` to `brands/<client-id>/` and set `"default": "<client-id>"` in
   `brands/index.json`.
3. Fill in `brand.json`, replace `public/favicon.svg` and regenerate the icons.
4. Add `pkReference.json` if the client supplied reference values.
5. `npm run dev` and look at the lock screen, header, About, and a level estimate, in light and
   dark mode and at 390 px wide. `npm run e2e` runs the whole suite against the client's brand.
6. Replace `LICENSE.md` and the `license` text in `brand.json` with the terms of the contract.
7. `npm run build` gives the client's `dist/`.

To bring in updates, merge `main-wl` (never `main` directly) into the client repository:

```bash
git fetch upstream
git merge upstream/main-wl
```

Only the client's own changes (their brand folder, `brands/index.json`, the license) differ from
`main-wl`, so these merges stay conflict-free. Anything a client needs that isn't brand data
belongs in the brand schema on `main` first, then flows down.
