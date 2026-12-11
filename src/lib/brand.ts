import { brand } from 'virtual:brand';
import { brandSchema, type Brand } from './brandSchema';

/** The brand this build is for (name, links, license). Checked once more when the app loads. */
export const BRAND: Brand = brandSchema.parse(brand);

/** "<fileSlug>-<rest>", for downloaded file names. */
export function brandFileName(rest: string): string {
  return `${BRAND.fileSlug}-${rest}`;
}
