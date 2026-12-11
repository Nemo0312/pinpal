import { describe, expect, it } from 'vitest';
import { pkReferenceSchema } from '@/domain';
import { brandCss, brandSchema } from './brandSchema';

const brandFiles = import.meta.glob<unknown>('../../brands/*/brand.json', {
  eager: true,
  import: 'default',
});
const pkFiles = import.meta.glob<unknown>('../../brands/*/pkReference.json', {
  eager: true,
  import: 'default',
});

describe('brands', () => {
  it('includes the app’s own brand', () => {
    expect(Object.keys(brandFiles)).toContain('../../brands/rowspam/brand.json');
  });

  it.each(Object.entries(brandFiles))('%s is valid', (_path, json) => {
    expect(brandSchema.safeParse(json).error).toBeUndefined();
  });

  it.each(Object.entries(pkFiles))('%s is valid', (_path, json) => {
    expect(pkReferenceSchema.safeParse(json).error).toBeUndefined();
  });

  it('turns colour overrides into CSS for both themes', () => {
    const brand = brandSchema.parse({
      name: 'Test',
      shortName: 'Test',
      description: 'Test',
      fileSlug: 'test',
      colors: { light: { primary: '#1d4ed8' }, dark: { primary: 'oklch(0.7 0.15 260)' } },
    });
    expect(brandCss(brand)).toBe(
      ':root {\n  --primary: #1d4ed8;\n}\n.dark {\n  --primary: oklch(0.7 0.15 260);\n}\n',
    );
  });

  it('rejects colour values that could end the CSS rule', () => {
    const result = brandSchema.safeParse({
      name: 'Test',
      shortName: 'Test',
      description: 'Test',
      fileSlug: 'test',
      colors: { light: { primary: 'red; } body { display: none' } },
    });
    expect(result.success).toBe(false);
  });
});
