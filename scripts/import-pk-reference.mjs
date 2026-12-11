#!/usr/bin/env node
// Imports the "SteroidPlotter Data" sheet into brands/rowspam/pkReference.json, the level-estimate
// reference list of the app's own build. White-label builds don't ship it (see brands/README.md).
//
//   node scripts/import-pk-reference.mjs            # downloads the sheet as CSV
//   node scripts/import-pk-reference.mjs file.csv   # uses a saved CSV export
//
// Values are copied as published. Missing values ("---", "n/a", blank) stay null and are never
// guessed. Quality flags are derived from the sheet's own notes so the app can show them.
import { readFile, writeFile } from 'node:fs/promises';

const SHEET_ID = '1Hrbw5eXb8bw1YfZZmBHHS3IY_j95V5DJsc6-piO__Ns';
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}`;
const OUTPUT = new URL('../brands/rowspam/pkReference.json', import.meta.url);

/** RFC 4180 CSV: quoted fields may contain commas, quotes ("") and newlines. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

const MISSING = new Set(['', '---', 'n/a', 'na', '-']);

function number(value) {
  const v = value.trim();
  if (MISSING.has(v.toLowerCase())) return null;
  const n = Number(v.replaceAll(',', ''));
  if (!Number.isFinite(n)) throw new Error(`Not a number: "${value}"`);
  return n;
}

function text(value) {
  const v = value.trim();
  return MISSING.has(v.toLowerCase()) ? null : v;
}

function slug(...parts) {
  return parts
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function qualityFlags({ notes, sources, multiplier, halfLifeDays }) {
  const all = [...notes, ...sources].join('\n');
  const flags = [];
  if (/horse|thoroughbred|\bdogs?\b/i.test(all)) flags.push('animalStudy');
  if (/grok\.com|chatgpt|estimated values using/i.test(all)) flags.push('aiEstimated');
  if (/none of a high quality|no good source|no reliable/i.test(all))
    flags.push('lowQualitySources');
  if (/measuring pixels|estimates from figure|may not be accurate|assuming/i.test(all))
    flags.push('roughEstimate');
  if (/cloned settings/i.test(all)) flags.push('copiedFromAnother');
  if (multiplier) flags.push('adjusted');
  if (halfLifeDays === null) flags.push('noHalfLife');
  return flags;
}

async function load() {
  const path = process.argv[2];
  if (path) return readFile(path, 'utf8');
  const response = await fetch(`${SHEET_URL}/export?format=csv`);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  return response.text();
}

const [header, ...rows] = parseCsv(await load());
const expected = [
  'Compound',
  'Type',
  'Category',
  't1/2 (days)',
  'Cmax',
  'Tmax',
  'Bioavailability',
  'Model',
  'Multiplier Used',
  'Sources/Notes',
];
if (header.map((h) => h.trim()).join('|') !== expected.join('|')) {
  throw new Error(`Unexpected columns: ${header.join(', ')}`);
}

const ids = new Set();
const entries = rows.map((r) => {
  const [compound, form, category, halfLife, cmax, tmax, bio, model, multiplierRaw, sourcesRaw] = r;
  const lines = sourcesRaw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && l !== '---');
  const sources = lines.flatMap((l) => l.match(/https?:\/\/\S+/g) ?? []);
  const notes = lines.map((l) => l.replace(/https?:\/\/\S+/g, '').trim()).filter(Boolean);
  const multiplier = /^yes/i.test(multiplierRaw.trim()) ? multiplierRaw.trim() : null;
  const halfLifeDays = number(halfLife);
  let id = slug(compound, text(form));
  while (ids.has(id)) id += '-2';
  ids.add(id);
  return {
    id,
    compound: compound.trim(),
    form: text(form),
    category: category.trim(),
    halfLifeDays,
    tmaxDays: number(tmax),
    cmax: number(cmax),
    bioavailability: number(bio),
    model: text(model.replace(/\s+/g, ' ')),
    multiplier,
    sources,
    notes,
    flags: qualityFlags({ notes, sources, multiplier, halfLifeDays }),
  };
});

const data = {
  title: 'SteroidPlotter Data',
  author: 'gregbarnhurst (SteroidPlotter)',
  url: SHEET_URL,
  importedAt: new Date().toISOString().slice(0, 10),
  units: { halfLifeDays: 'days', tmaxDays: 'days', bioavailability: 'fraction 0–1' },
  entries,
};
await writeFile(OUTPUT, `${JSON.stringify(data, null, 2)}\n`);
console.log(`Wrote ${entries.length} entries to ${OUTPUT.pathname}`);
