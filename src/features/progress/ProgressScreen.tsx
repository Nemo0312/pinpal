import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  checkInSeries,
  dailySeries,
  convertMass,
  formatNumber,
  seriesChange,
  type CheckIn,
  type CheckInMetric,
  type DailyMetric,
  type TrackingField,
  addDaysIso,
} from '@/domain';
import { ExportDialog } from '@/features/export/ExportDialog';
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { LabsSection } from '@/features/labs/LabsSection';
import { useToday } from '@/lib/useToday';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';
import { CheckInDialog } from './CheckInDialog';
import { AddPhotosDialog, CompareDialog, PhotoGallery } from './photos';
import { TrendChart } from './TrendChart';

type MetricOption = { key: string; label: string; unit: string } & (
  { source: 'checkIn'; metric: CheckInMetric } | { source: 'daily'; metric: DailyMetric }
);

function formatFieldValue(field: TrackingField, value: CheckIn['customValues'][string]): string {
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number') {
    const unit = field.valueType === 'number' && field.unit ? ` ${field.unit}` : '';
    const scale = field.valueType === 'scale' ? `/${field.max}` : '';
    return `${formatNumber(value, 2)}${unit}${scale}`;
  }
  return value;
}

async function deleteCheckIn(id: string): Promise<void> {
  try {
    await appStore.getState().remove('checkIns', id);
    toast.success('Check-in deleted');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

function CheckInRow({
  checkIn,
  fields,
}: {
  checkIn: CheckIn;
  fields: TrackingField[];
}): React.JSX.Element {
  const massUnit = useAppStore((s) => selectSettings(s).massUnit);
  const parts = [
    checkIn.weight && `${formatNumber(convertMass(checkIn.weight, massUnit), 1)} ${massUnit}`,
    checkIn.bodyFatPct !== undefined && `${formatNumber(checkIn.bodyFatPct, 1)}% body fat`,
    ...fields.flatMap((f) => {
      const v = checkIn.customValues[f.id];
      return v === undefined ? [] : [`${f.name} ${formatFieldValue(f, v)}`];
    }),
  ].filter(Boolean);

  return (
    <li className="flex flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3 text-sm">
      <span className="w-28 shrink-0 font-medium">
        {format(parseISO(checkIn.date), 'd MMM yyyy')}
        <CoachNoteBubble className="mt-1" targets={[{ type: 'checkIn', id: checkIn.id }]} />
      </span>
      <span className="min-w-0 flex-1">
        {parts.length > 0 ? (
          parts.join(' · ')
        ) : (
          <span className="text-muted-foreground">No values</span>
        )}
        {checkIn.notes && <span className="block text-muted-foreground">{checkIn.notes}</span>}
      </span>
      <span className="flex gap-1">
        <CheckInDialog
          checkIn={checkIn}
          trigger={
            <Button variant="ghost" size="sm">
              Edit
            </Button>
          }
        />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm">
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this check-in?</AlertDialogTitle>
              <AlertDialogDescription>
                The {format(parseISO(checkIn.date), 'd MMM')} check-in is removed from this device.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => void deleteCheckIn(checkIn.id)}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </span>
    </li>
  );
}

export function ProgressScreen(): React.JSX.Element {
  const massUnit = useAppStore((s) => selectSettings(s).massUnit);
  const today = useToday();
  const checkIns = useCollection('checkIns');
  const photos = useCollection('photos');
  const trackingFields = useCollection('trackingFields');
  const dailyLogs = useCollection('dailyLogs');
  const fields = useMemo(
    () => trackingFields.filter((f) => f.scope === 'checkIn'),
    [trackingFields],
  );
  const dailyFields = useMemo(
    () => trackingFields.filter((f) => f.scope === 'daily' && !f.archivedAt),
    [trackingFields],
  );

  const metrics: MetricOption[] = useMemo(
    () => [
      {
        key: 'weight',
        label: 'Weight',
        unit: massUnit,
        source: 'checkIn',
        metric: { kind: 'weight', unit: massUnit },
      },
      {
        key: 'bodyFat',
        label: 'Body fat',
        unit: '%',
        source: 'checkIn',
        metric: { kind: 'bodyFat' },
      },
      ...fields
        .filter((f) => f.valueType === 'number' || f.valueType === 'scale')
        .map((f): MetricOption => ({
          key: f.id,
          label: f.name,
          unit:
            f.valueType === 'number'
              ? (f.unit ?? '')
              : `of ${f.valueType === 'scale' ? f.max : ''}`,
          source: 'checkIn',
          metric: { kind: 'field', fieldId: f.id },
        })),
      {
        key: 'sleepHours',
        label: 'Sleep',
        unit: 'h',
        source: 'daily',
        metric: { kind: 'sleepHours' },
      },
      {
        key: 'sleepQuality',
        label: 'Sleep quality',
        unit: 'of 5',
        source: 'daily',
        metric: { kind: 'sleepQuality' },
      },
      { key: 'energy', label: 'Energy', unit: 'of 5', source: 'daily', metric: { kind: 'energy' } },
      ...dailyFields
        .filter((f) => f.valueType === 'number' || f.valueType === 'scale')
        .map((f): MetricOption => ({
          key: f.id,
          label: f.name,
          unit:
            f.valueType === 'number'
              ? (f.unit ?? '')
              : `of ${f.valueType === 'scale' ? f.max : ''}`,
          source: 'daily',
          metric: { kind: 'dailyField', fieldId: f.id },
        })),
    ],
    [fields, dailyFields, massUnit],
  );
  const [metricKey, setMetricKey] = useState('weight');
  const selected = metrics.find((m) => m.key === metricKey) ?? metrics[0]!;
  const points = useMemo(
    () =>
      selected.source === 'checkIn'
        ? checkInSeries(checkIns, selected.metric)
        : dailySeries(dailyLogs, selected.metric),
    [checkIns, dailyLogs, selected],
  );
  const change = seriesChange(points);
  const sorted = useMemo(
    () => checkIns.toSorted((a, b) => b.date.localeCompare(a.date)),
    [checkIns],
  );

  return (
    <>
      <PageHeader
        title="Progress"
        description="Check-ins, photos and how they change over time."
        actions={
          <div className="flex flex-wrap justify-end gap-2">
            <ExportDialog from={addDaysIso(today, -83)} to={today} />
            <CheckInDialog trigger={<Button>New check-in</Button>} />
          </div>
        }
      />
      <div className="grid gap-8">
        <section aria-labelledby="trend-heading" className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="trend-heading" className="font-medium">
              {selected.label}
            </h2>
            <div className="flex items-center gap-2">
              <Label htmlFor="trend-metric" className="sr-only">
                Measurement
              </Label>
              <Select value={selected.key} onValueChange={setMetricKey}>
                <SelectTrigger id="trend-metric" size="sm" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {metrics.map((m) => (
                    <SelectItem key={m.key} value={m.key}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {points.length === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
              No {selected.label.toLowerCase()} recorded yet. Add a check-in to start the chart.
            </p>
          ) : points.length === 1 ? (
            <p className="rounded-xl border p-6">
              <span className="block text-3xl font-semibold tabular-nums">
                {formatNumber(points[0]!.value, 1)} {selected.unit}
              </span>
              <span className="text-sm text-muted-foreground">
                {format(parseISO(points[0]!.date), 'd MMM yyyy')}. The chart starts at two
                check-ins.
              </span>
            </p>
          ) : (
            <>
              {change && (
                <p className="text-sm text-muted-foreground">
                  Latest {formatNumber(change.to.value, 1)} {selected.unit} ·{' '}
                  {change.delta === 0
                    ? 'no change'
                    : `${change.delta > 0 ? '+' : '−'}${formatNumber(Math.abs(change.delta), 1)} ${selected.unit}`}{' '}
                  since {format(parseISO(change.from.date), 'd MMM')}
                </p>
              )}
              <TrendChart label={selected.label} unit={selected.unit} points={points} />
            </>
          )}
        </section>

        <section aria-labelledby="checkins-heading" className="grid gap-3">
          <h2 id="checkins-heading" className="font-medium">
            Check-ins
          </h2>
          {sorted.length === 0 ? (
            <p className="text-sm text-muted-foreground">None yet.</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {sorted.map((c) => (
                <CheckInRow key={c.id} checkIn={c} fields={fields} />
              ))}
            </ul>
          )}
        </section>

        <LabsSection />

        <section aria-labelledby="photos-heading" className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="photos-heading" className="font-medium">
              Photos
            </h2>
            <div className="flex gap-2">
              <CompareDialog photos={photos} />
              <AddPhotosDialog />
            </div>
          </div>
          {photos.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No photos yet. They are encrypted like everything else and only open after unlocking.
            </p>
          ) : (
            <PhotoGallery photos={photos} />
          )}
        </section>
      </div>
    </>
  );
}
