// Parsers for the old Markdown training log (week-NN folders). Pure string functions: they
// pull out what maps cleanly onto the app's data and leave everything else for notes.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function monthIndex(name: string): number {
  const i = MONTHS.indexOf(name.slice(0, 3).toLowerCase());
  if (i < 0) {
    throw new Error(`Unknown month "${name}"`);
  }
  return i;
}

export interface WeekRange {
  start: string;
  end: string;
}

/** "# Notes — Week 08 (Sep 21–Sep 27, 2026)" → the week's first and last dates. */
export function parseWeekTitle(markdown: string): WeekRange | undefined {
  const m = /\((\w{3}) (\d{1,2})\s*[–-]\s*(\w{3}) (\d{1,2}), (\d{4})\)/.exec(markdown);
  if (!m) {
    return undefined;
  }
  const [, sm, sd, em, ed, y] = m;
  const endYear = Number(y);
  const startMonth = monthIndex(sm!);
  const endMonth = monthIndex(em!);
  const startYear = startMonth > endMonth ? endYear - 1 : endYear;
  return {
    start: `${startYear}-${pad(startMonth + 1)}-${pad(Number(sd))}`,
    end: `${endYear}-${pad(endMonth + 1)}-${pad(Number(ed))}`,
  };
}

/** "Mon Oct 19" within a week → "2026-10-19" (handles weeks that cross a new year). */
export function parseDayDate(text: string, week: WeekRange): string | undefined {
  const m = /\b(?:mon|tue|wed|thu|fri|sat|sun)\w*\s+(\w{3})\w*\s+(\d{1,2})\b/i.exec(text);
  if (!m) {
    return undefined;
  }
  const month = monthIndex(m[1]!);
  const startYear = Number(week.start.slice(0, 4));
  const startMonth = Number(week.start.slice(5, 7)) - 1;
  const year = month < startMonth ? startYear + 1 : startYear;
  return `${year}-${pad(month + 1)}-${pad(Number(m[2]))}`;
}

function sections(markdown: string): Array<{ heading: string; body: string }> {
  const parts = markdown.split(/^## /m).slice(1);
  return parts.map((part) => {
    const newline = part.indexOf('\n');
    return {
      heading: (newline < 0 ? part : part.slice(0, newline)).trim(),
      body: newline < 0 ? '' : part.slice(newline + 1),
    };
  });
}

function bullets(body: string): Array<{ label: string; value: string }> {
  return body
    .split('\n')
    .filter((l) => /^\s*-\s+/.test(l))
    .map((l) => {
      const text = l.replace(/^\s*-\s+/, '');
      const colon = text.indexOf(':');
      return colon < 0
        ? { label: text.trim(), value: '' }
        : { label: text.slice(0, colon).trim(), value: text.slice(colon + 1).trim() };
    });
}

// --- Stats -----------------------------------------------------------------------

export interface ParsedStats {
  weight?: { value: number; unit?: 'lb' | 'kg' };
  bodyFatPct?: number;
  /** Values that weren't a single plain number, kept as written. */
  notes: string[];
}

export function parseStats(notesMarkdown: string): ParsedStats {
  const stats: ParsedStats = { notes: [] };
  for (const { label, value } of bullets(notesMarkdown)) {
    if (!value) {
      continue;
    }
    if (/^weight$/i.test(label)) {
      const m = /^(\d+(?:\.\d+)?)\s*(lbs?|kg)?\b/i.exec(value);
      if (m) {
        const unit = m[2]?.toLowerCase().startsWith('kg') ? 'kg' : m[2] ? 'lb' : undefined;
        stats.weight = { value: Number(m[1]), ...(unit ? { unit } : {}) };
      } else {
        stats.notes.push(`Weight: ${value}`);
      }
    } else if (/^body fat$/i.test(label)) {
      const m = /^(\d+(?:\.\d+)?)\s*%?$/.exec(value);
      if (m) {
        stats.bodyFatPct = Number(m[1]);
      } else {
        stats.notes.push(`Body fat: ${value}`);
      }
    }
  }
  return stats;
}

// --- Doses -----------------------------------------------------------------------

export interface ParsedDose {
  value: number;
  unit: string;
}

const UNIT = String.raw`mcg|µg|mg|g|iu|ml|tsp|tbsp|capsules?|tablets?|scoops?|caps?|drops?`;

/** The first amount with a unit, e.g. "57.1mg", "10,000 IU", "~1 tsp"; "1/day" → 1 serving. */
export function parseDose(text: string): ParsedDose | undefined {
  const m = new RegExp(String.raw`(\d[\d,]*(?:\.\d+)?)\s*(${UNIT})\b`, 'i').exec(text);
  if (m) {
    const raw = m[2]!.toLowerCase();
    const unit =
      raw === 'iu' ? 'IU' : raw === 'ml' ? 'mL' : raw === 'µg' ? 'mcg' : raw.replace(/s$/, '');
    return { value: Number(m[1]!.replaceAll(',', '')), unit };
  }
  const perDay = /^(\d+(?:\.\d+)?)\s*\/\s*day/i.exec(text.trim());
  return perDay ? { value: Number(perDay[1]), unit: 'serving' } : undefined;
}

/** "~10:00pm" → "22:00". */
export function parseClockTime(text: string): string | undefined {
  const m = /(\d{1,2}):(\d{2})\s*(am|pm)/i.exec(text);
  if (!m) {
    return undefined;
  }
  let h = Number(m[1]) % 12;
  if (m[3]!.toLowerCase() === 'pm') {
    h += 12;
  }
  return `${pad(h)}:${m[2]}`;
}

export interface ParsedSupplement {
  name: string;
  dose?: ParsedDose;
  frequency: 'daily' | 'everyOtherDay' | 'asNeeded';
  timesPerDay: number;
  text: string;
}

export function parseSupplementLine(name: string, text: string): ParsedSupplement {
  const lower = text.toLowerCase();
  const dose = parseDose(text);
  return {
    name,
    ...(dose ? { dose } : {}),
    frequency: /every other day/.test(lower)
      ? 'everyOtherDay'
      : /as needed/.test(lower)
        ? 'asNeeded'
        : 'daily',
    timesPerDay: /twice (a )?da(il)?y|2 split doses|two doses/.test(lower)
      ? 2
      : /three times|3 split doses/.test(lower)
        ? 3
        : 1,
    text: text.trim(),
  };
}

export interface CompoundEntry {
  name: string;
  date: string;
  text: string;
}

export interface ParsedCompounds {
  protocol?: string;
  supplements: ParsedSupplement[];
  entries: CompoundEntry[];
}

export function parseCompounds(markdown: string, week: WeekRange): ParsedCompounds {
  const protocol = /^Protocol:\s*(.+)$/m.exec(markdown)?.[1]?.trim();
  const result: ParsedCompounds = {
    ...(protocol ? { protocol } : {}),
    supplements: [],
    entries: [],
  };
  for (const { heading, body } of sections(markdown)) {
    if (/^supplements/i.test(heading)) {
      result.supplements = bullets(body)
        .filter((b) => b.value)
        .map((b) => parseSupplementLine(b.label, b.value));
      continue;
    }
    const date = parseDayDate(heading, week);
    // Only real days of this week ("Sun Aug 2 (originally ...)" before the week is skipped).
    if (!date || date < week.start || date > week.end) {
      continue;
    }
    for (const b of bullets(body)) {
      if (b.value) {
        result.entries.push({ name: b.label, date, text: b.value });
      }
    }
  }
  return result;
}

// --- Training --------------------------------------------------------------------

export interface ParsedWorkout {
  name: string;
  focus?: string;
  slots: Array<{ label: string; value?: string }>;
}

export interface ParsedTraining {
  workouts: ParsedWorkout[];
  days: Array<{ date: string; workoutName?: string }>;
}

/** "Push (chest focus)" → { name: "Push", focus: "chest focus" }. */
function splitNameFocus(text: string): { name: string; focus?: string } {
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(text.trim());
  return m ? { name: m[1]!.trim(), focus: m[2]!.trim() } : { name: text.trim() };
}

export function parseTraining(markdown: string, week: WeekRange): ParsedTraining {
  const workouts = new Map<string, ParsedWorkout>();
  const days: ParsedTraining['days'] = [];
  for (const { heading, body } of sections(markdown)) {
    const [dayPart, ...rest] = heading.split(/\s+[—–-]\s+/);
    const date = parseDayDate(dayPart ?? '', week);
    if (!date) {
      continue;
    }
    const { name, focus } = splitNameFocus(rest.join(' — '));
    if (!name || /^rest$/i.test(name)) {
      days.push({ date });
      continue;
    }
    days.push({ date, workoutName: name });
    const slots = bullets(body).map((b) => ({
      label: b.label,
      ...(b.value ? { value: b.value } : {}),
    }));
    if (!workouts.has(name.toLowerCase()) && slots.length > 0) {
      workouts.set(name.toLowerCase(), { name, ...(focus ? { focus } : {}), slots });
    }
  }
  return { workouts: [...workouts.values()], days };
}

// --- Schedule --------------------------------------------------------------------

export interface ParsedBlock {
  start: string;
  end?: string;
  name: string;
  label?: string;
}

export interface ParsedSchedule {
  training: ParsedBlock[];
  rest: ParsedBlock[];
  restWindow?: { start: string; end: string };
  days: Array<{ date: string; dayType: 'training' | 'rest'; workoutName?: string; note?: string }>;
}

function to24h(hour: number, minute: string, suffix: string): string {
  let h = hour % 12;
  if (suffix === 'pm') {
    h += 12;
  }
  return `${pad(h)}:${minute}`;
}

/** "9:00–9:45am", "9:45am–12:00pm", "8:00am" → 24h start and optional end. */
export function parseTimeRange(text: string): { start: string; end?: string } | undefined {
  const m = /^(\d{1,2}):(\d{2})\s*(am|pm)?\s*(?:[–-]\s*(\d{1,2}):(\d{2})\s*(am|pm))?$/i.exec(
    text.trim(),
  );
  if (!m) {
    return undefined;
  }
  const endSuffix = m[6]?.toLowerCase();
  const startSuffix = m[3]?.toLowerCase() ?? endSuffix;
  if (!startSuffix) {
    return undefined;
  }
  let start = to24h(Number(m[1]), m[2]!, startSuffix);
  if (!m[4]) {
    return { start };
  }
  const end = to24h(Number(m[4]), m[5]!, endSuffix!);
  // "11:30–12:30pm": inheriting pm would put the start after the end; it was am.
  if (!m[3] && start > end) {
    start = to24h(Number(m[1]), m[2]!, 'am');
  }
  return { start, end };
}

function parseTable(body: string): ParsedBlock[] {
  return body
    .split('\n')
    .filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l) && !/^\|\s*Time\s*\|/i.test(l))
    .flatMap((l) => {
      const cells = l.split('|').map((c) => c.trim());
      const time = parseTimeRange(cells[1] ?? '');
      const text = cells[2] ?? '';
      if (!time || !text) {
        return [];
      }
      const [namePart, ...labelParts] = text.split(/\s+—\s+/);
      const label = labelParts
        .join(' — ')
        .replace(/^\+\s*/, '')
        .trim();
      return [{ ...time, name: (namePart ?? '').trim(), ...(label ? { label } : {}) }];
    });
}

export function parseSchedule(markdown: string, week: WeekRange): ParsedSchedule {
  const result: ParsedSchedule = { training: [], rest: [], days: [] };
  for (const { heading, body } of sections(markdown)) {
    if (/^training day/i.test(heading)) {
      result.training = parseTable(body);
    } else if (/^rest day/i.test(heading)) {
      result.rest = parseTable(body);
      const window = /window:\s*([\d:]+\s*[ap]m)\s*[–-]\s*([\d:]+\s*[ap]m)/i.exec(heading);
      if (window) {
        const start = parseClockTime(window[1]!);
        const end = parseClockTime(window[2]!);
        if (start && end) {
          result.restWindow = { start, end };
        }
      }
    } else if (/^this week/i.test(heading)) {
      for (const line of body.split('\n')) {
        const m = /^\s*-\s+\*\*(.+?):\*\*\s*(.*)$/.exec(line);
        if (!m) {
          continue;
        }
        const label = m[1]!;
        const dash = /\s+—\s+/.exec(label);
        const date = parseDayDate(dash ? label.slice(0, dash.index) : label, week);
        if (!date) {
          continue;
        }
        const dayType = /rest day/i.test(m[2]!) ? 'rest' : 'training';
        // "Rest (no fasted cardio — weekend) — CHEAT MEAL night" → "Rest" + the rest as a note.
        const remainder = dash ? label.slice(dash.index + dash[0].length) : '';
        const workoutName = (/^[^(—]+/.exec(remainder)?.[0] ?? '').trim();
        const extra = remainder
          .slice(workoutName.length)
          .replace(/[()]/g, '')
          .replace(/^\s*—\s*/, '')
          .replace(/\s+/g, ' ')
          .trim();
        result.days.push({
          date,
          dayType,
          ...(workoutName && !/^rest$/i.test(workoutName) ? { workoutName } : {}),
          ...(extra ? { note: extra } : {}),
        });
      }
    }
  }
  return result;
}
