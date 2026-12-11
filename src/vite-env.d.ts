/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_APP_VERSION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** The brand this build is for, from brands/<id>/ (see brands/plugin.ts). Read through @/lib/brand. */
declare module 'virtual:brand' {
  export const brand: unknown;
  export const pkReference: unknown;
}

declare module 'virtual:brand.css';
