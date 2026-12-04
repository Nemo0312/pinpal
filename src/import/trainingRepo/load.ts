// Reads a chosen training-log folder (from an <input webkitdirectory>) into parsed weeks.
import type { ParsedWeek } from './build';
import { parseCompounds, parseSchedule, parseStats, parseTraining, parseWeekTitle } from './parse';

const IMAGE = /\.(jpe?g|png|webp|heic)$/i;

/** Parses one week from its Markdown pages. Returns undefined if no dated title is found. */
export function parseWeek(
  number: number,
  pages: Record<string, string>,
  photos: string[],
): ParsedWeek | undefined {
  const anyTitle = Object.values(pages).find((text) => parseWeekTitle(text));
  const range = anyTitle ? parseWeekTitle(anyTitle) : undefined;
  if (!range) {
    return undefined;
  }
  const page = (name: string): string => pages[name] ?? '';
  return {
    number,
    range,
    stats: parseStats(page('notes.md')),
    compounds: parseCompounds(page('compounds.md'), range),
    training: parseTraining(page('training.md'), range),
    schedule: parseSchedule(page('schedule.md'), range),
    pages: [
      { title: 'Notes', text: page('notes.md') },
      { title: 'Nutrition', text: page('nutrition.md') },
      { title: 'Meal prep', text: page('meal-prep-guide.md') },
      { title: 'Compounds', text: page('compounds.md') },
    ],
    photos: photos.toSorted(),
  };
}

export interface LoadedFolder {
  weeks: ParsedWeek[];
  /** Picture files by their relative path. */
  files: Map<string, File>;
  skipped: string[];
}

export async function loadTrainingFolder(fileList: Iterable<File>): Promise<LoadedFolder> {
  const byWeek = new Map<number, { pages: Record<string, string>; photos: string[] }>();
  const files = new Map<string, File>();
  for (const file of fileList) {
    const path = file.webkitRelativePath || file.name;
    const parts = path.split('/');
    const weekIndex = parts.findIndex((p) => /^week-\d+$/i.test(p));
    if (weekIndex < 0) {
      continue;
    }
    const number = Number(parts[weekIndex]!.slice(5));
    const entry = byWeek.get(number) ?? { pages: {}, photos: [] };
    const rest = parts.slice(weekIndex + 1);
    if (rest.length === 1 && rest[0]!.endsWith('.md')) {
      entry.pages[rest[0]!.toLowerCase()] = await file.text();
    } else if (rest[0] === 'pictures' && IMAGE.test(path)) {
      entry.photos.push(path);
      files.set(path, file);
    }
    byWeek.set(number, entry);
  }
  const weeks: ParsedWeek[] = [];
  const skipped: string[] = [];
  for (const [number, { pages, photos }] of [...byWeek.entries()].toSorted(([a], [b]) => a - b)) {
    const week = parseWeek(number, pages, photos);
    if (week) {
      weeks.push(week);
    } else {
      skipped.push(`week-${String(number).padStart(2, '0')}`);
    }
  }
  return { weeks, files, skipped };
}
