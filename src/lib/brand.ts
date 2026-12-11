import { brand } from 'virtual:brand';
import { brandSchema, type Brand } from './brandSchema';

/** The brand this build is for (name, links, license). Checked once more when the app loads. */
export const BRAND: Brand = brandSchema.parse(brand);

/** "<storageId>-<suffix>": browser storage names and file format tags. Never change these. */
export function brandStorageName(suffix?: string): string {
  return suffix ? `${BRAND.storageId}-${suffix}` : BRAND.storageId;
}

/** "<fileSlug>-<rest>", for downloaded file names. */
export function brandFileName(rest: string): string {
  return `${BRAND.fileSlug}-${rest}`;
}
