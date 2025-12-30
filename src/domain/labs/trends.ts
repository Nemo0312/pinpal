import { Biomarker } from './biomarker.model';

/**
 * Pure helper for sorting biomarker values over time.
 * No interpretation, no thresholds.
 */
export function sortBiomarkersByDate(
  biomarkers: Biomarker[]
): Biomarker[] {
  return [...biomarkers].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime()
  );
}

