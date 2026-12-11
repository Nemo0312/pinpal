// Picks the brand a build is for and feeds it to the app. See brands/README.md.
//
//   BRAND=<id> npm run build    # brands/<id>/; without BRAND, the "default" in brands/index.json
//
// The app imports the brand as `virtual:brand` (config and level-estimate reference data) and
// `virtual:brand.css` (colour overrides). Files in brands/<id>/public/ are served and built as if
// they were in public/, and %BRAND_*% placeholders in index.html are filled in.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { brandCss, brandSchema, type Brand } from '../src/lib/brandSchema.ts';

const BRANDS_DIR = new URL('./', import.meta.url);
const VIRTUAL_IDS = new Map([
  ['virtual:brand', '\0virtual:brand'],
  ['virtual:brand.css', '\0virtual:brand.css'],
]);

/** Used when a brand has no pkReference.json: the level estimate starts from an empty list. */
const EMPTY_PK_REFERENCE = { title: '', author: '', entries: [] };

export interface LoadedBrand {
  id: string;
  brand: Brand;
  /** The raw pkReference.json; the app validates it with its own schema. */
  pkReference: unknown;
  /** File name → absolute path, for everything in brands/<id>/public/. */
  publicFiles: Map<string, string>;
}

function readJson(url: URL): unknown {
  return JSON.parse(readFileSync(url, 'utf8'));
}

export function activeBrandId(): string {
  const fromEnv = process.env.BRAND?.trim();
  if (fromEnv) return fromEnv;
  return (readJson(new URL('index.json', BRANDS_DIR)) as { default: string }).default;
}

export function loadBrand(id = activeBrandId()): LoadedBrand {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Brand id "${id}" must be lowercase a-z, 0-9, -`);
  const dir = new URL(`${id}/`, BRANDS_DIR);
  if (!existsSync(dir)) throw new Error(`No brand folder brands/${id}/`);
  const parsed = brandSchema.safeParse(readJson(new URL('brand.json', dir)));
  if (!parsed.success) {
    throw new Error(`brands/${id}/brand.json is invalid:\n${parsed.error.message}`);
  }
  const pkUrl = new URL('pkReference.json', dir);
  const publicDir = new URL('public/', dir);
  const publicFiles = new Map<string, string>();
  if (existsSync(publicDir)) {
    for (const name of readdirSync(publicDir)) {
      publicFiles.set(name, fileURLToPath(new URL(name, publicDir)));
    }
  }
  return {
    id,
    brand: parsed.data,
    pkReference: existsSync(pkUrl) ? readJson(pkUrl) : EMPTY_PK_REFERENCE,
    publicFiles,
  };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

const CONTENT_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
};

export function brandPlugin({ brand, pkReference, publicFiles }: LoadedBrand): Plugin {
  let base = '/';
  return {
    name: 'brand',
    configResolved(config) {
      base = config.base;
      for (const name of publicFiles.keys()) {
        if (config.publicDir && existsSync(join(config.publicDir, name))) {
          throw new Error(`public/${name} clashes with the brand's own public/${name}`);
        }
      }
    },
    resolveId(id) {
      return VIRTUAL_IDS.get(id);
    },
    load(id) {
      if (id === VIRTUAL_IDS.get('virtual:brand')) {
        return [
          `export const brand = ${JSON.stringify(brand)};`,
          `export const pkReference = ${JSON.stringify(pkReference)};`,
        ].join('\n');
      }
      if (id === VIRTUAL_IDS.get('virtual:brand.css')) return brandCss(brand);
      return undefined;
    },
    transformIndexHtml: {
      // Before Vite's own %ENV% replacement, which would warn about unknown names.
      order: 'pre',
      handler: (html) =>
        html
          .replaceAll('%BRAND_NAME%', escapeHtml(brand.name))
          .replaceAll('%BRAND_SHORT_NAME%', escapeHtml(brand.shortName))
          .replaceAll('%BRAND_DESCRIPTION%', escapeHtml(brand.description))
          .replaceAll('%BRAND_STORAGE_ID%', brand.storageId)
          .replaceAll('%BRAND_THEME_LIGHT%', brand.themeColor.light)
          .replaceAll('%BRAND_THEME_DARK%', brand.themeColor.dark),
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0] ?? '';
        const name = path.startsWith(base) ? path.slice(base.length) : path.slice(1);
        const file = publicFiles.get(name);
        if (!file) return next();
        const ext = name.slice(name.lastIndexOf('.'));
        res.setHeader('Content-Type', CONTENT_TYPES[ext] ?? 'application/octet-stream');
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [name, file] of publicFiles) {
        this.emitFile({ type: 'asset', fileName: name, source: readFileSync(file) });
      }
    },
  };
}
