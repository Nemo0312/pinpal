// Turns the dialog's choices into a File, reading decrypted data (and photos) from the store.
import { buildReminderCalendar, daysBetween, scheduleForRange } from '@/domain';
import { exportRecords, toCsv, toJson, toMarkdown, type ExportImage } from '@/export/formats';
import { brandFileName } from '@/lib/brand';
import { buildExportTables, photosInRange, type ExportSection } from '@/export/tables';
import { appStore, selectSettings } from '@/store';

export const EXPORT_FORMATS = ['pdf', 'csv', 'json', 'markdown', 'ics'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const FORMAT_INFO: Record<
  ExportFormat,
  { label: string; hint: string; extension: string; type: string; images: boolean }
> = {
  pdf: {
    label: 'PDF report',
    hint: 'A readable report for a coach or doctor.',
    extension: 'pdf',
    type: 'application/pdf',
    images: true,
  },
  csv: {
    label: 'CSV',
    hint: 'Raw tables for a spreadsheet.',
    extension: 'csv',
    type: 'text/csv',
    images: false,
  },
  json: {
    label: 'JSON',
    hint: 'Every record in the chosen sections, for other apps.',
    extension: 'json',
    type: 'application/json',
    images: true,
  },
  markdown: {
    label: 'Markdown',
    hint: 'Week by week, like the old training log.',
    extension: 'md',
    type: 'text/markdown',
    images: false,
  },
  ics: {
    label: 'Calendar (.ics)',
    hint: 'Dose reminders with neutral titles. No names or doses.',
    extension: 'ics',
    type: 'text/calendar',
    images: false,
  },
};

export interface ExportChoice {
  format: ExportFormat;
  sections: ReadonlySet<ExportSection>;
  from: string;
  to: string;
  onProgress?: (message: string) => void;
}

async function loadImages(from: string, to: string, onProgress?: (m: string) => void) {
  const state = appStore.getState();
  const photos = photosInRange(state.data, from, to);
  const images: ExportImage[] = [];
  for (const [i, photo] of photos.entries()) {
    onProgress?.(`Decrypting photo ${i + 1} of ${photos.length}…`);
    const bytes = await state.readBlob(photo.blobId);
    if (bytes) images.push({ photo, bytes });
  }
  return images;
}

export async function makeExportFile(choice: ExportChoice): Promise<File> {
  const { format, sections, from, to, onProgress } = choice;
  const state = appStore.getState();
  const settings = selectSettings(state);
  const info = FORMAT_INFO[format];
  const name = brandFileName(`${from}-to-${to}.${info.extension}`);
  const exportedAt = new Date().toISOString();
  const meta = { from, to, exportedAt, sections: [...sections] };
  const file = (content: BlobPart): File => new File([content], name, { type: info.type });

  if (format === 'ics') {
    const context = {
      regimens: Object.values(state.data.regimens),
      planBlocks: Object.values(state.data.planBlocks),
      plannedDays: Object.values(state.data.plannedDays),
      scheduleTemplates: Object.values(state.data.scheduleTemplates),
    };
    const doses = scheduleForRange(context, from, daysBetween(from, to) + 1);
    return file(buildReminderCalendar(doses, exportedAt));
  }

  onProgress?.('Building tables…');
  const tables = buildExportTables(state.data, {
    sections,
    from,
    to,
    massUnit: settings.massUnit,
  });
  const images =
    info.images && sections.has('photos') ? await loadImages(from, to, onProgress) : [];
  switch (format) {
    case 'pdf': {
      onProgress?.('Laying out the PDF…');
      // pdf-lib is large, so it loads only when a PDF is made.
      const { toPdf } = await import('@/export/pdf');
      return file(await toPdf(tables, meta, images));
    }
    case 'csv':
      return file(toCsv(tables, meta));
    case 'markdown':
      return file(toMarkdown(tables, meta, settings.weekStartsOn));
    case 'json':
      return file(toJson(tables, exportRecords(state.data, { sections, from, to }), meta, images));
  }
}
