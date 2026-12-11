// Text formats built from export tables: CSV, Markdown and JSON.
import { format, parseISO } from 'date-fns';
import type { CollectionData } from '@/db/collections';
import { BRAND, brandStorageName } from '@/lib/brand';
import { endDate, weekDates, type Photo } from '@/domain';
import { SECTION_LABELS, type ExportOptions, type ExportSection, type ExportTable } from './tables';

export const APP_NAME = BRAND.name;

export interface ExportMeta {
  from: string;
  to: string;
  /** ISO datetime the file was made. */
  exportedAt: string;
}

function rangeText({ from, to }: ExportMeta): string {
  return `${format(parseISO(from), 'd MMM yyyy')} to ${format(parseISO(to), 'd MMM yyyy')}`;
}

// --- CSV ---------------------------------------------------------------------------

/** Quotes per RFC 4180 and stops spreadsheets from running cells as formulas. */
export function csvCell(value: string): string {
  const safe = /^[=+@\t\r]|^-[^\d.]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** One file: each table under its own title row, separated by a blank line. */
export function toCsv(tables: readonly ExportTable[], meta: ExportMeta): string {
  const lines: string[] = [
    csvCell(`${APP_NAME} export`),
    ['From', meta.from, 'To', meta.to].map(csvCell).join(','),
  ];
  for (const table of tables) {
    lines.push('', csvCell(table.title), table.columns.map(csvCell).join(','));
    for (const row of table.rows) {
      lines.push(row.map(csvCell).join(','));
    }
  }
  // The byte-order mark makes Excel read the file as UTF-8.
  return `﻿${lines.join('\r\n')}\r\n`;
}

// --- Markdown ----------------------------------------------------------------------

function mdCell(value: string): string {
  return value.replaceAll('|', '\\|').replace(/\r?\n/g, '<br>') || ' ';
}

function mdTable(columns: readonly string[], rows: readonly string[][]): string {
  return [
    `| ${columns.map(mdCell).join(' | ')} |`,
    `|${columns.map(() => '---').join('|')}|`,
    ...rows.map((r) => `| ${r.map(mdCell).join(' | ')} |`),
  ].join('\n');
}

/** Tables keyed by date are split by week; the rest open the document as an overview. */
function isDated(table: ExportTable): boolean {
  return table.columns[0] === 'Date' || table.columns[0] === 'Week of';
}

/**
 * Readable weekly pages, like the old Markdown log: an overview of the plan, then one heading
 * per week with that week's rows from each table.
 */
export function toMarkdown(
  tables: readonly ExportTable[],
  meta: ExportMeta,
  weekStartsOn: number,
): string {
  const out: string[] = [`# ${APP_NAME}`, '', `${rangeText(meta)}.`, ''];
  const overview = tables.filter((t) => !isDated(t) && t.rows.length > 0);
  if (overview.length > 0) {
    out.push('## Overview', '');
    for (const t of overview) {
      out.push(`### ${t.title}`, '', mdTable(t.columns, t.rows), '');
    }
  }
  const dated = tables.filter(isDated);
  const weeks = new Set(
    dated.flatMap((t) => t.rows.map((r) => weekDates(r[0]!, weekStartsOn)[0]!)),
  );
  for (const weekStart of [...weeks].toSorted()) {
    const dates = new Set(weekDates(weekStart, weekStartsOn));
    out.push(`## Week of ${format(parseISO(weekStart), 'd MMM yyyy')}`, '');
    for (const t of dated) {
      const rows = t.rows.filter((r) => dates.has(r[0]!));
      if (rows.length > 0) {
        out.push(`### ${t.title}`, '', mdTable(t.columns, rows), '');
      }
    }
  }
  if (overview.length === 0 && weeks.size === 0) {
    out.push('Nothing recorded in this range.', '');
  }
  return out.join('\n');
}

// --- JSON --------------------------------------------------------------------------

export interface ExportImage {
  photo: Photo;
  bytes: Uint8Array<ArrayBuffer>;
}

type Collections = Omit<CollectionData, 'settings' | 'shoppingLists'>;

function inRange(date: string, { from, to }: Pick<ExportOptions, 'from' | 'to'>): boolean {
  return date >= from && date <= to;
}

/**
 * The raw records behind the chosen sections, filtered to the range where they have a date.
 * Settings are never included: they can hold an API key.
 */
export function exportRecords(
  data: Collections,
  options: Pick<ExportOptions, 'sections' | 'from' | 'to'>,
): Partial<Record<keyof Collections, unknown[]>> {
  const { sections } = options;
  const all = <K extends keyof Collections>(k: K): Collections[K][string][] =>
    Object.values(data[k]) as Collections[K][string][];
  const dated = <K extends keyof Collections>(
    k: K,
    dateOf: (r: Collections[K][string]) => string,
  ): Collections[K][string][] => all(k).filter((r) => inRange(dateOf(r), options));
  const out: Partial<Record<keyof Collections, unknown[]>> = {};
  if (sections.has('plan') || sections.has('logs')) {
    out.items = all('items');
  }
  if (sections.has('plan')) {
    out.planBlocks = all('planBlocks').filter(
      (b) => b.startDate <= options.to && endDate(b) >= options.from,
    );
    out.plannedDays = dated('plannedDays', (d) => d.date);
    out.regimens = all('regimens').filter(
      (r) => r.startDate <= options.to && (r.endDate ?? '9999-12-31') >= options.from,
    );
    out.dayTypes = all('dayTypes');
    out.blockTypes = all('blockTypes');
    out.scheduleTemplates = all('scheduleTemplates');
    out.workoutTemplates = all('workoutTemplates');
    out.mealTemplates = all('mealTemplates');
    out.weekNotes = all('weekNotes').filter((n) => n.id <= options.to && n.id >= options.from);
  }
  if (sections.has('logs')) {
    out.doseLogs = dated('doseLogs', (l) => l.takenAt.slice(0, 10));
    out.workoutLogs = dated('workoutLogs', (l) => l.date);
    out.cardioLogs = dated('cardioLogs', (l) => l.date);
    out.mealLogs = dated('mealLogs', (l) => l.date);
    out.dailyLogs = dated('dailyLogs', (l) => l.date);
    out.stocks = all('stocks');
  }
  if (sections.has('plan') || sections.has('logs')) {
    out.exercises = all('exercises');
    out.foods = all('foods');
  }
  if (sections.has('logs') || sections.has('checkIns')) {
    out.trackingFields = all('trackingFields');
  }
  if (sections.has('checkIns')) {
    out.checkIns = dated('checkIns', (c) => c.date);
  }
  if (sections.has('labs')) {
    const labs = dated('labEvents', (l) => l.date);
    const ids = new Set(labs.map((l) => l.id));
    out.labEvents = labs;
    out.biomarkerResults = all('biomarkerResults').filter((r) => ids.has(r.labEventId));
    out.biomarkers = all('biomarkers');
  }
  if (sections.has('photos')) {
    out.photos = dated('photos', (p) => p.takenOn);
  }
  return out;
}

function base64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function toJson(
  tables: readonly ExportTable[],
  records: Partial<Record<string, unknown[]>>,
  meta: ExportMeta & { sections: readonly ExportSection[] },
  images: readonly ExportImage[] = [],
): string {
  return JSON.stringify(
    {
      format: brandStorageName('export'),
      version: 1,
      app: APP_NAME,
      exportedAt: meta.exportedAt,
      range: { from: meta.from, to: meta.to },
      sections: meta.sections.map((s) => ({ id: s, label: SECTION_LABELS[s] })),
      tables,
      records,
      images: images.map(({ photo, bytes }) => ({
        photoId: photo.id,
        takenOn: photo.takenOn,
        mimeType: photo.mimeType,
        base64: base64(bytes),
      })),
    },
    null,
    2,
  );
}
