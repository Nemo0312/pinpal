// Read-only pharmacokinetic reference values for the level estimate: brands/<id>/pkReference.json
// of the brand being built, or an empty list. The app's own build uses the "SteroidPlotter Data"
// sheet by gregbarnhurst (SteroidPlotter); regenerate it with `npm run import:pk`.
import { z } from 'zod';
import { pkReference as raw } from 'virtual:brand';

export const pkQualityFlagSchema = z.enum([
  'animalStudy',
  'aiEstimated',
  'lowQualitySources',
  'roughEstimate',
  'copiedFromAnother',
  'adjusted',
  'noHalfLife',
]);
export type PkQualityFlag = z.infer<typeof pkQualityFlagSchema>;

export const pkReferenceEntrySchema = z.object({
  id: z.string(),
  compound: z.string(),
  form: z.string().nullable(),
  category: z.string(),
  halfLifeDays: z.number().positive().nullable(),
  tmaxDays: z.number().positive().nullable(),
  cmax: z.number().nullable(),
  bioavailability: z.number().positive().max(1).nullable(),
  model: z.string().nullable(),
  multiplier: z.string().nullable(),
  sources: z.array(z.string()),
  notes: z.array(z.string()),
  flags: z.array(pkQualityFlagSchema),
});
export type PkReferenceEntry = z.infer<typeof pkReferenceEntrySchema>;

export const pkReferenceSchema = z.object({
  title: z.string(),
  author: z.string(),
  url: z.url({ protocol: /^https?$/ }).optional(),
  importedAt: z.string().optional(),
  entries: z.array(pkReferenceEntrySchema),
});

export const PK_REFERENCE = pkReferenceSchema.parse(raw);

export const PK_FLAG_LABELS: Record<PkQualityFlag, string> = {
  animalStudy: 'From an animal study',
  aiEstimated: 'Values estimated with AI',
  lowQualitySources: 'No high-quality sources',
  roughEstimate: 'Rough estimate (read from a graph or derived)',
  copiedFromAnother: 'Copied from another compound',
  adjusted: 'Values adjusted to match other data',
  noHalfLife: 'No half-life given',
};

export function pkReferenceName(entry: Pick<PkReferenceEntry, 'compound' | 'form'>): string {
  return entry.form ? `${entry.compound}, ${entry.form}` : entry.compound;
}

export function findPkReference(id: string | undefined): PkReferenceEntry | undefined {
  return id ? PK_REFERENCE.entries.find((e) => e.id === id) : undefined;
}
