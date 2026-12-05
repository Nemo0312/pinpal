import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { emptyCollectionData, type CollectionData } from '@/db/collections';
import { builtInBiomarkers, builtInExercises, type DoseLog } from '@/domain';
import { csvCell, exportRecords, toCsv, toJson, toMarkdown } from './formats';
import { toPdf } from './pdf';
import { buildExportTables, EXPORT_SECTIONS, type ExportOptions } from './tables';

const NOW = '2026-12-04T08:00:00.000Z';
const stamp = { createdAt: NOW, updatedAt: NOW };
const id = (): string => crypto.randomUUID();
const PNG_1PX =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function fixture(): CollectionData {
  const data = emptyCollectionData();
  const itemId = id();
  data.items[itemId] = {
    id: itemId,
    name: 'Compound A',
    kind: 'compound',
    route: 'injection',
    isCustom: true,
    ...stamp,
  };
  const regimenId = id();
  data.regimens[regimenId] = {
    id: regimenId,
    itemId,
    dose: { value: 10, unit: 'mg' },
    frequency: { type: 'daily' },
    slots: [{ time: '09:00' }],
    startDate: '2026-11-01',
    ...stamp,
  };
  const log = (takenAt: string, extra: Partial<DoseLog> = {}): DoseLog => ({
    id: id(),
    itemId,
    status: 'taken',
    takenAt,
    dose: { value: 10, unit: 'mg' },
    createdAt: NOW,
    ...extra,
  });
  const wrong = log('2026-12-01T09:00:00+00:00', { notes: 'typo' });
  for (const l of [
    log('2026-11-20T09:00:00+00:00'), // before the range
    wrong,
    log('2026-12-01T09:05:00+00:00', { correctsLogId: wrong.id, dose: { value: 12, unit: 'mg' } }),
    log('2026-12-02T09:00:00+00:00', { status: 'skipped', notes: '=SUM(A1) not a formula' }),
  ]) {
    data.doseLogs[l.id] = l;
  }
  const fieldId = id();
  data.trackingFields[fieldId] = {
    id: fieldId,
    name: 'Waist',
    scope: 'checkIn',
    valueType: 'number',
    unit: 'cm',
    isCustom: true,
    ...stamp,
  };
  const checkInId = id();
  data.checkIns[checkInId] = {
    id: checkInId,
    date: '2026-12-03',
    weight: { value: 180.25, unit: 'lb' },
    customValues: { [fieldId]: 84 },
    notes: 'Morning, "fasted"',
    ...stamp,
  };
  for (const b of builtInBiomarkers(NOW, id)) data.biomarkers[b.id] = b;
  for (const e of builtInExercises(NOW, id)) data.exercises[e.id] = e;
  const labId = id();
  data.labEvents[labId] = { id: labId, name: 'Panel', date: '2026-12-02', ...stamp };
  const testo = Object.values(data.biomarkers).find((b) => b.name === 'Total testosterone')!;
  const resultId = id();
  data.biomarkerResults[resultId] = {
    id: resultId,
    labEventId: labId,
    biomarkerId: testo.id,
    value: 650,
    unit: 'ng/dL',
    refRangeMin: 264,
    refRangeMax: 916,
    createdAt: NOW,
  };
  const photoId = id();
  data.photos[photoId] = {
    id: photoId,
    takenOn: '2026-12-03',
    pose: 'Front',
    blobId: id(),
    mimeType: 'image/png',
    width: 1,
    height: 1,
    createdAt: NOW,
  };
  data.settings.settings = {
    id: 'settings',
    massUnit: 'lb',
    foodMassUnit: 'g',
    weekStartsOn: 1,
    autoLockMinutes: 5,
    ai: { provider: 'anthropic', apiKey: 'sk-test-not-real', model: 'claude-opus-5-5' },
    ...stamp,
  };
  return data;
}

const options = (overrides: Partial<ExportOptions> = {}): ExportOptions => ({
  sections: new Set(EXPORT_SECTIONS),
  from: '2026-11-30',
  to: '2026-12-06',
  massUnit: 'lb',
  ...overrides,
});
const meta = { from: '2026-11-30', to: '2026-12-06', exportedAt: NOW };

describe('export tables', () => {
  it('resolves names, applies corrections and keeps to the range', () => {
    const tables = buildExportTables(fixture(), options());
    const doses = tables.find((t) => t.title === 'Doses')!;
    expect(doses.rows).toEqual([
      ['2026-12-01', '09:05', 'Compound A', '12 mg', 'Taken', '', '', ''],
      ['2026-12-02', '09:00', 'Compound A', '10 mg', 'Skipped', '', '', '=SUM(A1) not a formula'],
    ]);
    expect(tables.find((t) => t.title === 'Dose schedules')!.rows[0]).toEqual([
      'Compound A',
      '10 mg',
      'Every day',
      '09:00',
      '2026-11-01',
      '',
      '',
    ]);
    const checkIns = tables.find((t) => t.title === 'Check-ins')!;
    expect(checkIns.columns).toEqual(['Date', 'Weight', 'Body fat', 'Waist', 'Notes']);
    expect(checkIns.rows[0]).toEqual(['2026-12-03', '180.3 lb', '', '84 cm', 'Morning, "fasted"']);
    expect(tables.find((t) => t.title === 'Lab results')!.rows[0]).toEqual([
      '2026-12-02',
      'Panel',
      'Total testosterone',
      '650',
      'ng/dL',
      '264',
      '916',
    ]);
  });

  it('only builds the chosen sections', () => {
    const tables = buildExportTables(fixture(), options({ sections: new Set(['labs']) }));
    expect(tables.map((t) => t.title)).toEqual(['Lab results']);
  });
});

describe('text formats', () => {
  it('writes CSV that spreadsheets read as data, not formulas', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('-5')).toBe('-5');
    expect(csvCell('-cmd')).toBe("'-cmd");
    const csv = toCsv(buildExportTables(fixture(), options()), meta);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain("'=SUM(A1) not a formula");
    expect(csv).toContain('\r\nCheck-ins\r\nDate,Weight,Body fat,Waist,Notes\r\n');
    expect(csv).toContain('"Morning, ""fasted"""');
  });

  it('writes Markdown grouped by week', () => {
    const md = toMarkdown(buildExportTables(fixture(), options()), meta, 1);
    expect(md).toContain('## Overview');
    expect(md).toContain('## Week of 30 Nov 2026');
    expect(md).toContain('| 2026-12-03 | 180.3 lb |   | 84 cm | Morning, "fasted" |');
    expect(md).not.toContain('Week of 23 Nov');
  });

  it('writes JSON with records for the chosen sections and never the settings', () => {
    const data = fixture();
    const records = exportRecords(data, options({ sections: new Set(['logs', 'photos']) }));
    expect(Object.keys(records)).not.toContain('settings');
    expect(records.doseLogs).toHaveLength(3);
    expect(records.checkIns).toBeUndefined();
    const photo = Object.values(data.photos)[0]!;
    const json = toJson(
      buildExportTables(data, options()),
      records,
      { ...meta, sections: ['logs'] },
      [{ photo, bytes: Uint8Array.from(atob(PNG_1PX), (c) => c.charCodeAt(0)) }],
    );
    expect(json).not.toContain('sk-test');
    const parsed = JSON.parse(json) as { images: Array<{ base64: string }>; version: number };
    expect(parsed.version).toBe(1);
    expect(parsed.images[0]!.base64).toBe(PNG_1PX);
  });
});

describe('PDF', () => {
  it('makes a readable multi-page report with photos and odd characters', async () => {
    const data = fixture();
    const tables = buildExportTables(data, options());
    const doses = tables.find((t) => t.title === 'Doses')!;
    for (let i = 0; i < 120; i++) {
      doses.rows.push([
        '2026-12-04',
        '10:00',
        'Compound A',
        '10 mg',
        'Taken',
        '',
        '',
        `≤ → ${'x'.repeat(i)}`,
      ]);
    }
    const photo = Object.values(data.photos)[0]!;
    const bytes = await toPdf(tables, { ...meta, sections: [...EXPORT_SECTIONS] }, [
      { photo, bytes: Uint8Array.from(atob(PNG_1PX), (c) => c.charCodeAt(0)) },
    ]);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(2);
    expect(doc.getTitle()).toBe("RowSpam's Planner report");
  });
});
