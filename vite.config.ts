/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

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

// https://vite.dev/config/
export default defineConfig({
  preview: {
    headers: siteHeaders(),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Updates wait for the user: reloading locks the app and drops unsaved input.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: "RowSpam's Planner",
        short_name: 'RowSpam',
        description: 'Private, offline planner for training, nutrition and protocols.',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        scope: '/',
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
        navigateFallback: '/index.html',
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
