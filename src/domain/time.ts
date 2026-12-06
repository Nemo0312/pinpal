// Local date-time helpers. Logs keep the user's local offset (2026-12-07T22:04:00+01:00) so the
// first ten characters are always the local calendar date the dose belongs to.
import { format } from 'date-fns';

export function localIsoDateTime(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

/** HH:MM in local time. */
export function localTimeOfDay(date: Date): string {
  return format(date, 'HH:mm');
}

/** Value for an <input type="datetime-local">. */
export function toDateTimeLocalValue(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

/** The local date (YYYY-MM-DD) an ISO date-time with offset belongs to. */
export function localDateOf(isoWithOffset: string): string {
  return isoWithOffset.slice(0, 10);
}
