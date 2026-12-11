// The shape of brands/<id>/brand.json: everything that differs between the app's own build and a
// client's white-label build. Imported by the build (brands/plugin.ts) as well as the app, so it
// depends on nothing but Zod.
import { z } from 'zod';

/** Theme tokens a brand may recolour (the CSS custom properties in index.css, without "--"). */
export const BRAND_COLOR_TOKENS = [
  'primary',
  'primary-foreground',
  'ring',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'sidebar-primary',
  'sidebar-primary-foreground',
] as const;

/** A CSS colour such as "#1d4ed8" or "oklch(0.55 0.2 260)"; nothing that could end the rule. */
const cssColorSchema = z.string().regex(/^[#a-zA-Z0-9(),.%\s/+-]+$/, 'Not a plain CSS colour');
const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a six-digit hex colour');
const colorOverridesSchema = z.partialRecord(z.enum(BRAND_COLOR_TOKENS), cssColorSchema);

export const brandLinkSchema = z.object({
  label: z.string().min(1),
  description: z.string().min(1),
  url: z.url({ protocol: /^https?$/ }),
});

export const brandSchema = z.object({
  /** Full name: header, lock screen, page title, exports and emails. */
  name: z.string().min(1),
  /** Under the home screen icon; iOS cuts it off after about 12 characters. */
  shortName: z.string().min(1).max(12),
  description: z.string().min(1),
  /**
   * Names the browser storage and the format of backup, export and review files. Set it once
   * before a brand's first release and never change it: existing data and files would no longer
   * open.
   */
  storageId: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Lowercase letters, digits and dashes'),
  /** Start of downloaded file names, e.g. "<fileSlug>-backup-2026-12-10.json". */
  fileSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Lowercase letters, digits and dashes'),
  /** Browser and status bar colour around the app. */
  themeColor: z
    .object({ light: hexColorSchema, dark: hexColorSchema })
    .default({ light: '#ffffff', dark: '#0a0a0a' }),
  /** Overrides for the theme tokens; anything left out keeps the default neutral theme. */
  colors: z
    .object({ light: colorOverridesSchema.optional(), dark: colorOverridesSchema.optional() })
    .optional(),
  /** Outside links listed under More and on the About screen. */
  links: z.array(brandLinkSchema).default([]),
  /** The license paragraph on the About screen, with an optional link to the full text. */
  license: z.object({ text: z.string().min(1), url: z.url().optional() }).optional(),
});

export type Brand = z.infer<typeof brandSchema>;
export type BrandLink = z.infer<typeof brandLinkSchema>;

/** The CSS that applies a brand's colour overrides on top of index.css. */
export function brandCss(brand: Brand): string {
  const block = (selector: string, colors: Record<string, string> | undefined): string => {
    const entries = Object.entries(colors ?? {});
    if (entries.length === 0) return '';
    return `${selector} {\n${entries.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`;
  };
  return block(':root', brand.colors?.light) + block('.dark', brand.colors?.dark);
}
