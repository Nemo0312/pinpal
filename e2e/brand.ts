// The brand the e2e build is for, resolved the same way as brands/plugin.ts does for the build.
import { readFileSync } from 'node:fs';

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(new URL(`../brands/${path}`, import.meta.url), 'utf8')) as T;
}

export const BRAND_ID: string =
  process.env.BRAND?.trim() || readJson<{ default: string }>('index.json').default;

export const BRAND = readJson<{
  name: string;
  shortName: string;
  storageId: string;
  fileSlug: string;
  links?: { label: string; url: string }[];
}>(`${BRAND_ID}/brand.json`);

/** A string as a regular expression that matches it literally. */
export function literal(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
