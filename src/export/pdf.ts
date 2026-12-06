// A plain, printable PDF report built in the browser with pdf-lib: title, then each table with
// wrapped cells and repeated headers, then photos if chosen.
import { format, parseISO } from 'date-fns';
import {
  PDFDocument,
  rgb,
  StandardFonts,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import { APP_NAME, type ExportImage, type ExportMeta } from './formats';
import { SECTION_LABELS, type ExportSection, type ExportTable } from './tables';

const PAGE: [number, number] = [595.28, 841.89]; // A4 portrait, points
const MARGIN = 40;
const WIDTH = PAGE[0] - MARGIN * 2;
const SIZE = 8.5;
const LINE = SIZE * 1.3;
const PAD = 3;
const INK = rgb(0.1, 0.1, 0.12);
const MUTED = rgb(0.42, 0.42, 0.45);
const RULE = rgb(0.85, 0.85, 0.87);

// The standard PDF fonts only cover Windows-1252; a few common symbols get plain stand-ins.
const STAND_INS: Record<string, string> = {
  '−': '-',
  '→': '->',
  '←': '<-',
  '≤': '<=',
  '≥': '>=',
  '≈': '~',
  ' ': ' ',
  '\t': ' ',
};

class Writer {
  page!: PDFPage;
  y = 0;
  private readonly encodable = new Map<string, boolean>();
  readonly doc: PDFDocument;
  readonly font: PDFFont;
  readonly bold: PDFFont;

  constructor(doc: PDFDocument, font: PDFFont, bold: PDFFont) {
    this.doc = doc;
    this.font = font;
    this.bold = bold;
    this.newPage();
  }

  newPage(): void {
    this.page = this.doc.addPage(PAGE);
    this.y = PAGE[1] - MARGIN;
  }

  /** Starts a new page unless `height` still fits. */
  ensure(height: number): void {
    if (this.y - height < MARGIN) {
      this.newPage();
    }
  }

  clean(text: string): string {
    let out = '';
    for (const ch of text.replace(/\r?\n/g, ' ')) {
      const c = STAND_INS[ch] ?? ch;
      let ok = this.encodable.get(c);
      if (ok === undefined) {
        try {
          this.font.encodeText(c);
          ok = true;
        } catch {
          ok = false;
        }
        this.encodable.set(c, ok);
      }
      out += ok ? c : '?';
    }
    return out;
  }

  /** Splits text into lines that fit `width`, breaking long words if needed. */
  wrap(text: string, width: number, font = this.font, size = SIZE): string[] {
    const lines: string[] = [];
    let line = '';
    const fits = (s: string): boolean => font.widthOfTextAtSize(s, size) <= width;
    for (const word of this.clean(text).split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      if (fits(candidate)) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      let rest = word;
      while (rest && !fits(rest)) {
        let cut = rest.length - 1;
        while (cut > 1 && !fits(rest.slice(0, cut))) cut--;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    if (line || lines.length === 0) lines.push(line);
    return lines;
  }

  text(text: string, options: { size?: number; font?: PDFFont; color?: typeof INK } = {}): void {
    const size = options.size ?? SIZE;
    const font = options.font ?? this.font;
    for (const line of this.wrap(text, WIDTH, font, size)) {
      this.ensure(size * 1.3);
      this.y -= size * 1.3;
      this.page.drawText(line, {
        x: MARGIN,
        y: this.y + size * 0.25,
        size,
        font,
        color: options.color ?? INK,
      });
    }
  }

  gap(height: number): void {
    this.y -= height;
  }
}

/**
 * Column widths: each at least as wide as its header's longest word, the rest shared by content
 * length so short columns (dates, times) stay narrow.
 */
function columnWidths(w: Writer, table: ExportTable): number[] {
  const minimums = table.columns.map(
    (c) =>
      Math.max(
        ...w
          .clean(c)
          .split(' ')
          .map((word) => w.bold.widthOfTextAtSize(word, SIZE)),
      ) +
      PAD * 2 +
      1,
  );
  const weights = table.columns.map((c, i) => {
    const longest = Math.max(c.length, ...table.rows.map((r) => (r[i] ?? '').length));
    return Math.min(Math.max(longest, 6), 40);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((weight, i) => Math.max((weight / total) * WIDTH, minimums[i]!));
  // Take any overflow back from the columns wider than their minimum.
  const overflow = widths.reduce((a, b) => a + b, 0) - WIDTH;
  const slack = widths.reduce((sum, width, i) => sum + (width - minimums[i]!), 0);
  return overflow > 0 && slack > 0
    ? widths.map((width, i) => width - ((width - minimums[i]!) / slack) * overflow)
    : widths;
}

function drawRow(w: Writer, cells: readonly string[], widths: number[], font: PDFFont): void {
  const wrapped = cells.map((c, i) => w.wrap(c, widths[i]! - PAD * 2, font));
  const height = Math.max(...wrapped.map((l) => l.length)) * LINE + PAD * 2;
  let x = MARGIN;
  wrapped.forEach((lines, i) => {
    lines.forEach((line, n) => {
      w.page.drawText(line, {
        x: x + PAD,
        y: w.y - PAD - (n + 1) * LINE + SIZE * 0.3,
        size: SIZE,
        font,
        color: INK,
      });
    });
    x += widths[i]!;
  });
  w.y -= height;
  w.page.drawLine({
    start: { x: MARGIN, y: w.y },
    end: { x: MARGIN + WIDTH, y: w.y },
    thickness: 0.5,
    color: RULE,
  });
}

function rowHeight(w: Writer, cells: readonly string[], widths: number[], font: PDFFont): number {
  return (
    Math.max(...cells.map((c, i) => w.wrap(c, widths[i]! - PAD * 2, font).length)) * LINE + PAD * 2
  );
}

function drawTable(w: Writer, table: ExportTable): void {
  w.ensure(60);
  w.gap(6);
  w.text(table.title, { size: 11, font: w.bold });
  w.gap(3);
  if (table.rows.length === 0) {
    w.text('None in this range.', { color: MUTED });
    return;
  }
  const widths = columnWidths(w, table);
  const header = (): void => drawRow(w, table.columns, widths, w.bold);
  w.ensure(rowHeight(w, table.columns, widths, w.bold) + LINE * 2);
  header();
  for (const row of table.rows) {
    const height = rowHeight(w, row, widths, w.font);
    if (w.y - height < MARGIN) {
      w.newPage();
      header();
    }
    drawRow(w, row, widths, w.font);
  }
}

async function embed(doc: PDFDocument, image: ExportImage): Promise<PDFImage | undefined> {
  try {
    if (image.photo.mimeType === 'image/jpeg') return await doc.embedJpg(image.bytes);
    if (image.photo.mimeType === 'image/png') return await doc.embedPng(image.bytes);
  } catch {
    // Unreadable image data; the caption says so.
  }
  return undefined;
}

async function drawPhotos(w: Writer, images: readonly ExportImage[]): Promise<void> {
  w.gap(6);
  const columns = 2;
  const gutter = 12;
  const cellWidth = (WIDTH - gutter) / columns;
  const maxHeight = 300;
  for (let i = 0; i < images.length; i += columns) {
    const row = images.slice(i, i + columns);
    const embedded = await Promise.all(row.map((img) => embed(w.doc, img)));
    const sizes = embedded.map((img) =>
      img ? img.scaleToFit(cellWidth, maxHeight) : { width: cellWidth, height: LINE },
    );
    const height = Math.max(...sizes.map((s) => s.height)) + LINE * 2 + 8;
    w.ensure(height);
    row.forEach((image, n) => {
      const x = MARGIN + n * (cellWidth + gutter);
      const size = sizes[n]!;
      const img = embedded[n];
      if (img) {
        w.page.drawImage(img, { x, y: w.y - size.height, width: size.width, height: size.height });
      }
      const caption = [
        format(parseISO(image.photo.takenOn), 'd MMM yyyy'),
        image.photo.pose,
        img ? undefined : '(image could not be included)',
      ]
        .filter(Boolean)
        .join(' · ');
      w.page.drawText(w.clean(caption), {
        x,
        y: w.y - size.height - LINE,
        size: SIZE,
        font: w.font,
        color: MUTED,
      });
    });
    w.y -= height;
  }
}

export async function toPdf(
  tables: readonly ExportTable[],
  meta: ExportMeta & { sections: readonly ExportSection[] },
  images: readonly ExportImage[] = [],
): Promise<Uint8Array<ArrayBuffer>> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${APP_NAME} report`);
  doc.setCreator(APP_NAME);
  doc.setProducer(APP_NAME);
  const w = new Writer(
    doc,
    await doc.embedFont(StandardFonts.Helvetica),
    await doc.embedFont(StandardFonts.HelveticaBold),
  );

  w.text(APP_NAME, { size: 18, font: w.bold });
  w.gap(2);
  w.text(
    `${format(parseISO(meta.from), 'd MMM yyyy')} to ${format(parseISO(meta.to), 'd MMM yyyy')}`,
    { size: 11 },
  );
  w.text(
    `Sections: ${meta.sections.map((s) => SECTION_LABELS[s]).join(', ')}. Made ${format(
      parseISO(meta.exportedAt),
      'd MMM yyyy, HH:mm',
    )}. Records as entered by the user.`,
    { color: MUTED },
  );
  w.gap(6);

  let section: ExportSection | undefined;
  for (const table of tables) {
    if (table.section === 'photos' && images.length > 0) continue;
    if (table.section !== section) {
      section = table.section;
      w.ensure(80);
      w.gap(10);
      w.text(SECTION_LABELS[section], { size: 14, font: w.bold });
    }
    drawTable(w, table);
  }
  if (images.length > 0) {
    if (section !== 'photos') {
      w.ensure(80);
      w.gap(10);
      w.text(SECTION_LABELS.photos, { size: 14, font: w.bold });
    }
    await drawPhotos(w, images);
  }

  const pages = doc.getPages();
  pages.forEach((page, i) => {
    page.drawText(`${APP_NAME} · page ${i + 1} of ${pages.length}`, {
      x: MARGIN,
      y: MARGIN / 2,
      size: 7,
      font: w.font,
      color: MUTED,
    });
  });
  return (await doc.save()) as Uint8Array<ArrayBuffer>;
}
