// Calendar export. Events are deliberately neutral: no item names, doses or app details,
// because calendars sync to other services and show on lock screens.
import { BRAND } from '@/lib/brand';
import type { ScheduledDose } from './dosing';

export const REMINDER_TITLE = 'Planner reminder';
const PRODID = `-//${BRAND.name.replace(/[^\w\s-]/g, '')}//Reminders//EN`;

function icsDateTime(date: string, time: string): string {
  return `${date.replaceAll('-', '')}T${time.replace(':', '')}00`;
}

function icsUtcStamp(iso: string): string {
  return `${iso.replace(/[-:]/g, '').slice(0, 15)}Z`;
}

/**
 * One event per distinct date and time with at least one timed dose. Times are "floating"
 * (local to whatever time zone the calendar is in). Untimed doses are left out.
 * UIDs are stable per date+time so re-importing updates rather than duplicates.
 */
export function buildReminderCalendar(doses: readonly ScheduledDose[], nowIso: string): string {
  const moments = [
    ...new Set(doses.flatMap((d) => (d.time ? [`${d.date} ${d.time}`] : []))),
  ].toSorted();
  const stamp = icsUtcStamp(nowIso);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:${PRODID}`, 'CALSCALE:GREGORIAN'];
  for (const moment of moments) {
    const [date, time] = moment.split(' ') as [string, string];
    const start = icsDateTime(date, time);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${start}@${BRAND.fileSlug}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      'DURATION:PT15M',
      `SUMMARY:${REMINDER_TITLE}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${REMINDER_TITLE}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
