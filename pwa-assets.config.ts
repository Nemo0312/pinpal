import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config';
import { activeBrandId } from './brands/plugin.ts';

// Writes the icons next to the brand's favicon.svg: BRAND=<id> npx pwa-assets-generator
export default defineConfig({
  preset,
  images: [`brands/${activeBrandId()}/public/favicon.svg`],
});
