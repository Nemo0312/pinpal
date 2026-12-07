# Security

## Reporting a problem

Please report security issues privately through GitHub:
**[Report a vulnerability](https://github.com/Nemo0312/rs-planner/security/advisories/new)**.
Don't open a public issue for them. You'll get a reply as soon as possible.

Only the latest release, as hosted at https://nemo0312.github.io/rs-planner/, is supported.

## How the app protects data

- **Nothing leaves the device** unless the person exports it. There is no server, no account and
  no analytics. The only outside request is the optional AI shopping helper, which sends food
  names, categories and amounts to Anthropic's API with the person's own key, after showing
  exactly what will be sent.
- **Encryption at rest.** A random AES-GCM key encrypts every record and photo, each with a
  fresh IV and its collection and id as additional data. That key is stored only wrapped by a
  key derived from the passphrase (PBKDF2-SHA256, 600,000 iterations, random salt). Keys are
  non-extractable; locking drops them and all decrypted data from memory.
- **Backups** contain only encrypted data and open only with the passphrase. Review files can be
  sealed with a separate share password the same way. Exports are not encrypted and say so
  before they're made.
- **Content security policy:** only the site's own scripts run, connections only to itself and
  the AI helper, no plugins, no framing. The app also refuses to display inside a frame where
  the host can't send that header (GitHub Pages).
- **Untrusted input** (review files, backups, bulk YAML/JSON, imported notes, the reference
  sheet) is size-limited, validated with schemas before use, and shown as text, never as HTML.
  YAML aliases are capped; spreadsheet exports neutralise formula cells.

## What it can't protect against

- Someone who knows or guesses the passphrase, or who controls the unlocked device.
- Malware or a malicious browser extension on the device.
- Data lost when the browser's storage is cleared and there is no backup.

## Project hygiene

- `npm audit` is clean for the shipped app; build-tool advisories are overridden when fixed
  releases exist.
- GitHub Actions are pinned to commit SHAs, run with read-only permissions where possible, and
  don't keep credentials after checkout. Deploys run only after CI passes on `main`.
- Dependabot proposes dependency and action updates after a two-week cooldown.
