# Hosting

RowSpam's Planner is a static site: plain files, no server code, no database. Everything a
person enters stays encrypted in their own browser, so the host only ever serves the same files
to everyone. That makes hosting free on any static host.

## Live: GitHub Pages (free, public repository)

The app is published at **https://nemo0312.github.io/rs-planner/**.

- `.github/workflows/ci.yml` runs on every push: lint, format, types, unit tests, and the
  Playwright suite twice, at `/` and under `/rs-planner/`.
- `.github/workflows/pages.yml` runs when CI passes on `main`: it builds with
  `BASE_PATH=/rs-planner/`, copies `index.html` to `404.html` (so deep links such as `/rs-planner/week`
  open the app), and deploys. It can also be started by hand from the Actions tab.
- Settings → Pages → Source is set to **GitHub Actions**.

GitHub Pages can't send custom headers, so:

- The content security policy is added to the built page as a `<meta>` tag (from
  `public/_headers`, by a small Vite plugin). Everything except `frame-ancestors` applies.
- `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` aren't sent. The app holds no
  data on the server, so the main loss is that another site could embed it in a frame.
- GitHub caches every file for 10 minutes; the service worker still checks for updates.

### Custom domain (rssplanner.xyz)

1. At the domain registrar, add these DNS records (remove any other A, AAAA or CNAME records
   for the same names):

   | Type  | Name  | Value                                                                                      |
   | ----- | ----- | ------------------------------------------------------------------------------------------ |
   | A     | `@`   | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`                 |
   | AAAA  | `@`   | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
   | CNAME | `www` | `nemo0312.github.io`                                                                       |

2. Verify the domain for the GitHub account (Settings → Pages → Add a domain), so nobody else
   can point a GitHub Pages site at it.
3. Once `dig rssplanner.xyz` returns those addresses: set the deploy's `BASE_PATH` to `/`, set
   the custom domain in Settings → Pages, wait for the certificate, then turn on **Enforce
   HTTPS**. The github.io address then redirects to the domain.

A new domain is a new place to the browser, with its own empty storage: move any data across
with a backup.

## Alternative: Cloudflare Pages (free, full headers)

- Free plan: unlimited bandwidth and requests for static files, 500 builds a month, HTTPS
  included, works with private GitHub repositories.
- Every push to `main` builds and deploys automatically.
- Reads `public/_headers`, so the security and caching headers apply with no extra setup.
- Serves `index.html` for any unknown path (no `404.html` in the build), which the app's routes
  need.

### One-time setup (about five minutes)

1. Sign in or sign up at [dash.cloudflare.com](https://dash.cloudflare.com) (the free plan is
   enough).
2. Go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, and allow access to
   the `Nemo0312/rs-planner` repository only.
3. Settings for the project:
   - **Production branch:** `main`
   - **Framework preset:** None (or Vite)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - Node version: picked up from `.nvmrc` (22). If the build says otherwise, add the
     environment variable `NODE_VERSION` = `22`.
4. **Save and Deploy.** The site appears at `https://<project-name>.pages.dev`.

Optional:

- **Your own domain:** Pages project → **Custom domains**. A domain costs roughly $10 a year;
  the hosting stays free.
- **Branch previews:** Pages builds a preview for every pushed branch. To build only `main`,
  set **Settings → Builds → Branch control → Preview branches** to None.
- **Restrict who can open it:** Cloudflare Zero Trust → Access (free for up to 50 users) can put
  a login in front of the site. Not needed for privacy, since data never leaves the browser, but
  it keeps the app itself unlisted.

### Moving hosts or domains

Each address (domain) is a separate place to a browser, with its own storage. Before switching
from `*.pages.dev` to a custom domain, or between hosts, make a backup (More → Backup & restore)
and restore it on the new address.

## Other free options

- **Netlify** (free plan, 100 GB bandwidth a month): same build command and output directory;
  it also reads `public/_headers`. Add a `public/_redirects` file with `/* /index.html 200` for
  the app's routes.

## What the headers do

`public/_headers` is applied by the host (and by `npm run preview`, so the e2e tests run under
it):

- **Content Security Policy:** only the site's own scripts can run, nothing can be loaded from
  other sites, and the only outside connection allowed is `api.anthropic.com` for the opt-in AI
  shopping helper. This limits the damage of any injected content.
- **No framing, no referrer, no camera/microphone/location access.**
- **Caching:** hashed build files are cached for a year; `index.html`, the service worker and the
  manifest are checked on every visit, so updates reach people (they then see the "new version"
  prompt).

Rules for changes: no inline `<script>` tags and nothing that evaluates code from strings. A new
outside service would need its own `connect-src` entry, and the app is meant to have none
beyond the AI helper. `e2e/security.spec.ts` fails on any policy violation.
