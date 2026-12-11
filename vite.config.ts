/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { brandPlugin, loadBrand } from './brands/plugin.ts';

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as {
  version: string;
};

/** The "/*" block of public/_headers, so `vite preview` serves the same security headers as hosting. */
function siteHeaders(): Record<string, string> {
  const lines = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8').split('\n');
  const headers: Record<string, string> = {};
  let inBlock = false;
  for (const line of lines) {
    if (!line.startsWith(' ') && line.trim() !== '') {
      inBlock = line.trim() === '/*';
      continue;
    }
    const match = /^\s+([\w-]+):\s*(.+)$/.exec(line);
    if (inBlock && match) headers[match[1]!] = match[2]!;
  }
  return headers;
}

/**
 * The brand this build is for: BRAND=<id>, or the default in brands/index.json. Unit tests always
 * use the app's own brand so their expectations hold on every branch; brands.test.ts checks the rest.
 */
const brand = loadBrand(process.env.VITEST ? 'rowspam' : undefined);

/** Where the app is served from: "/" normally, a sub-path such as "/rs-planner/" if ever hosted under one. */
const base = process.env.BASE_PATH ?? '/';

/**
 * Hosts that can't send headers (GitHub Pages) still get the content security policy, as a meta
 * tag in the built page. Build only: the dev server needs inline scripts for hot reload.
 * frame-ancestors is dropped because browsers ignore it in a meta tag.
 */
function cspMetaTag(): Plugin {
  const policy = (siteHeaders()['Content-Security-Policy'] ?? '')
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d && !d.startsWith('frame-ancestors'))
    .join('; ');
  return {
    name: 'csp-meta-tag',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  };
}

// https://vite.dev/config/
export default defineConfig({
  base,
  preview: {
    headers: siteHeaders(),
  },
  plugins: [
    react(),
    tailwindcss(),
    cspMetaTag(),
    brandPlugin(brand),
    VitePWA({
      // Updates wait for the user: reloading locks the app and drops unsaved input.
      registerType: 'prompt',
      manifest: {
        name: brand.brand.name,
        short_name: brand.brand.shortName,
        description: brand.brand.description,
        theme_color: brand.brand.themeColor.light,
        background_color: brand.brand.themeColor.light,
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    // The entry chunk (~175 kB gzipped) is React, Zod and Dexie, which the lock screen needs;
    // feature screens are split per route, and everything is precached for offline use.
    chunkSizeWarningLimit: 700,
  },
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
