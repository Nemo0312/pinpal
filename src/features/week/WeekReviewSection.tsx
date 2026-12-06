import { format, parseISO } from 'date-fns';
import { formatNumber, weekReview } from '@/domain';
import { selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function Row({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="grid gap-0.5 py-2 sm:grid-cols-[8rem_1fr] sm:gap-3">
      <dt className="font-medium">{label}</dt>
      <dd className="text-muted-foreground">{children}</dd>
    </div>
  );
}

/** Plan against logs for the days so far. Plain counts of the user's own records. */
export function WeekReviewSection({
  dates,
  today,
}: {
  dates: string[];
  today: string;
}): React.JSX.Element {
  const massUnit = useAppStore((s) => selectSettings(s).massUnit);
  const mealTemplates = useCollection('mealTemplates');
  const review = weekReview({
    dates,
    today,
    massUnit,
    regimens: useCollection('regimens'),
    planBlocks: useCollection('planBlocks'),
    plannedDays: useCollection('plannedDays'),
    scheduleTemplates: useCollection('scheduleTemplates'),
    mealTemplates: new Map(mealTemplates.map((m) => [m.id, m])),
    doseLogs: useCollection('doseLogs'),
    mealLogs: useCollection('mealLogs'),
    workoutLogs: useCollection('workoutLogs'),
    cardioLogs: useCollection('cardioLogs'),
    dailyLogs: useCollection('dailyLogs'),
    checkIns: useCollection('checkIns'),
  });
  const { doses, meals, workouts, cardio, averages, weight, reviewedDates } = review;
  const first = reviewedDates[0];
  const last = reviewedDates.at(-1);

  return (
    <section aria-labelledby="review-heading" className="grid gap-2 rounded-xl border p-4">
      <h2 id="review-heading" className="font-medium">
        Review
      </h2>
      {!first || !last ? (
        <p className="text-sm text-muted-foreground">This week hasn’t started yet.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {first === last
              ? `Counts for ${format(parseISO(first), 'EEE d MMM')}.`
              : `Counts for ${format(parseISO(first), 'EEE d')} to ${format(parseISO(last), 'EEE d MMM')}.`}
          </p>
          <dl className="divide-y text-sm">
            <Row label="Doses">
              {doses.planned === 0
                ? 'None planned'
                : [
                    `${doses.taken} of ${doses.planned} taken`,
                    doses.skipped > 0 && `${doses.skipped} skipped`,
                    doses.missed > 0 && `${doses.missed} not logged`,
                    doses.open > 0 && `${doses.open} still open today`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
            </Row>
            <Row label="Meals">
              {meals.planned === 0
                ? 'None planned'
                : [
                    `${meals.eaten} of ${meals.planned} eaten as planned`,
                    meals.changed > 0 && `${meals.changed} changed`,
                    meals.skipped > 0 && `${meals.skipped} skipped`,
                    meals.notLogged > 0 && `${meals.notLogged} not logged`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
            </Row>
            <Row label="Workouts">
              {[
                workouts.planned === 0
                  ? 'None planned'
                  : `${workouts.done} of ${workouts.planned} logged`,
                workouts.unplanned > 0 && `${workouts.unplanned} extra`,
              ]
                .filter(Boolean)
                .join(', ')}
            </Row>
            <Row label="Cardio">
              {cardio.sessions === 0
                ? 'None logged'
                : `${plural(cardio.sessions, 'session')}, ${formatNumber(cardio.minutes, 0)} min${
                    cardio.fasted > 0 ? `, ${cardio.fasted} fasted` : ''
                  }`}
            </Row>
            <Row label="Sleep & energy">
              {averages.days === 0
                ? 'No daily log'
                : [
                    averages.sleepHours !== undefined &&
                      `${formatNumber(averages.sleepHours, 1)} h sleep`,
                    averages.sleepQuality !== undefined &&
                      `quality ${formatNumber(averages.sleepQuality, 1)} of 5`,
                    averages.energy !== undefined &&
                      `energy ${formatNumber(averages.energy, 1)} of 5`,
                  ]
                    .filter(Boolean)
                    .join(', ') + ` (average of ${plural(averages.days, 'day')})`}
            </Row>
            <Row label="Weight">
              {weight
                ? `${formatNumber(weight.latest, 1)} ${weight.unit}${
                    weight.change !== undefined
                      ? ` (${weight.change >= 0 ? '+' : '−'}${formatNumber(Math.abs(weight.change), 1)} ${weight.unit} since the last weigh-in)`
                      : ''
                  }`
                : 'No weigh-in this week'}
            </Row>
          </dl>
        </>
      )}
    </section>
  );
}
