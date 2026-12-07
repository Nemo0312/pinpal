// Plain-language descriptions of regimens and doses for the UI.
import {
  formatNumber,
  formatQuantity,
  formatVolumeMl,
  injectionVolumeMl,
  u100Units,
  unitsPerDose,
  type DoseStatus,
  type Frequency,
  type Item,
  type Quantity,
  type Regimen,
} from '@/domain';

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/** Weekday indexes (0 = Sunday) in display order for the user's week start. */
export function orderedWeekdays(weekStartsOn: number): number[] {
  return Array.from({ length: 7 }, (_, i) => (weekStartsOn + i) % 7);
}

export const KIND_LABELS: Record<Item['kind'], string> = {
  compound: 'Compound',
  medication: 'Medication',
  supplement: 'Supplement',
};

export const ROUTE_LABELS: Record<Item['route'], string> = {
  injection: 'Injection',
  oral: 'Oral',
  topical: 'Topical',
  other: 'Other',
};

export function describeStrength(item: Pick<Item, 'strength'>): string | undefined {
  const s = item.strength;
  return s ? `${formatNumber(s.value)} ${s.unit} per ${s.per}` : undefined;
}

export function describeFrequency(
  frequency: Frequency,
  dayTypeNames: (id: string) => string | undefined,
): string {
  switch (frequency.type) {
    case 'daily':
      return 'Every day';
    case 'everyOtherDay':
      return 'Every other day';
    case 'everyNDays':
      return `Every ${frequency.n} days`;
    case 'weekdays':
      return frequency.days
        .toSorted((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
        .map((d) => WEEKDAY_SHORT[d])
        .join(', ');
    case 'dayTypes':
      return `${frequency.dayTypeIds.map((id) => dayTypeNames(id) ?? 'Unknown day type').join(' and ')} only`;
    case 'asNeeded':
      return 'As needed';
  }
}

export function describeSlots(
  regimen: Pick<Regimen, 'slots' | 'frequency'>,
  blockTypeNames: (id: string) => string | undefined,
): string | undefined {
  if (regimen.frequency.type === 'asNeeded') {
    return undefined;
  }
  const parts = regimen.slots.map((slot) => {
    const block = slot.blockTypeId ? blockTypeNames(slot.blockTypeId) : undefined;
    if (slot.time && block) {
      return `${slot.time} (${block})`;
    }
    if (slot.time) {
      return slot.time;
    }
    if (block) {
      return `with ${block}`;
    }
    return 'any time';
  });
  const count = regimen.slots.length;
  const prefix = count === 1 ? '' : `${count} times: `;
  return `${prefix}${parts.join(', ')}`;
}

/** "57.14 mg · 0.29 mL (28.6 units on a U-100 syringe)" or "1 g · 2 capsules". */
export function describeDose(dose: Quantity, item: Pick<Item, 'route' | 'strength'>): string {
  const parts = [formatQuantity(dose)];
  const volume = injectionVolumeMl(dose, item);
  if (volume !== undefined) {
    parts.push(
      `${formatVolumeMl(volume)} (${formatNumber(u100Units(volume), 1)} units on a U-100 syringe)`,
    );
  } else {
    const units = unitsPerDose(dose, item);
    if (units !== undefined && item.strength) {
      parts.push(`${formatNumber(units)} ${item.strength.per}${units === 1 ? '' : 's'}`);
    }
  }
  return parts.join(' · ');
}

/**
 * What a dose means in things you measure, or undefined when there's nothing to add:
 * "Draw up 0.29 mL (28.6 units on a U-100 syringe)" or "That's 2 capsules".
 */
export function describeDoseMeasure(
  dose: Quantity,
  item: Pick<Item, 'route' | 'strength'>,
): string | undefined {
  const volume = injectionVolumeMl(dose, item);
  if (volume !== undefined) {
    return `Draw up ${formatVolumeMl(volume)} (${formatNumber(u100Units(volume), 1)} units on a U-100 syringe)`;
  }
  const units = unitsPerDose(dose, item);
  if (units !== undefined && item.strength) {
    return `That’s ${formatNumber(units)} ${item.strength.per}${units === 1 ? '' : 's'}`;
  }
  return undefined;
}

export const STATUS_LABELS: Record<DoseStatus, string> = {
  taken: 'Taken',
  skipped: 'Skipped',
  upcoming: 'Later',
  due: 'Due',
  overdue: 'Overdue',
  anytime: 'Any time',
  missed: 'Missed',
};

export const COMMON_DOSE_UNITS = [
  'mg',
  'mcg',
  'g',
  'IU',
  'mL',
  'capsule',
  'tablet',
  'scoop',
  'drop',
];
