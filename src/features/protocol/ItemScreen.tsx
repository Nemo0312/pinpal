import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Navigate, useParams } from 'react-router';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatVolumeMl, regimenActiveOn, type DoseLog, type Item, type Regimen } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore } from '@/store';
import { useCollection, useRecord } from '@/store/hooks';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';
import { undoDoseLog } from './doseActions';
import {
  describeDose,
  describeFrequency,
  describeSlots,
  describeStrength,
  KIND_LABELS,
  ROUTE_LABELS,
} from './format';
import { ItemDialog } from './ItemDialog';
import { LogDoseDialog } from './LogDoseDialog';
import { RegimenDialog } from './RegimenDialog';
import { EstimateSection } from './EstimateSection';
import { StockSection } from './StockSection';
import { useEffectiveDoseLogs, useNameLookup } from './usePlanContext';

const HISTORY_LIMIT = 30;

async function run(action: () => Promise<unknown>, message: string): Promise<void> {
  try {
    await action();
    toast.success(message);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

function RegimenRow({
  item,
  regimen,
  hasLogs,
}: {
  item: Item;
  regimen: Regimen;
  hasLogs: boolean;
}): React.JSX.Element {
  const today = useToday();
  const dayTypeName = useNameLookup('dayTypes');
  const blockTypeName = useNameLookup('blockTypes');
  const active = regimenActiveOn(regimen, today);
  const ended = regimen.endDate !== undefined && regimen.endDate < today;
  const slots = describeSlots(regimen, blockTypeName);

  return (
    <li className="grid gap-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{describeDose(regimen.dose, item)}</span>
        {!active && <Badge variant="secondary">{ended ? 'Ended' : 'Not started'}</Badge>}
        <CoachNoteBubble targets={[{ type: 'regimen', id: regimen.id }]} />
      </div>
      <p className="text-sm text-muted-foreground">
        {[describeFrequency(regimen.frequency, dayTypeName), slots].filter(Boolean).join(' · ')}
      </p>
      <p className="text-xs text-muted-foreground">
        From {format(parseISO(regimen.startDate), 'd MMM yyyy')}
        {regimen.endDate && ` to ${format(parseISO(regimen.endDate), 'd MMM yyyy')}`}
        {regimen.notes && ` · ${regimen.notes}`}
      </p>
      <div className="flex flex-wrap gap-2">
        <RegimenDialog
          item={item}
          regimen={regimen}
          trigger={
            <Button variant="outline" size="sm">
              Edit
            </Button>
          }
        />
        {regimen.frequency.type === 'asNeeded' && active && (
          <LogDoseDialog
            item={item}
            dose={regimen.dose}
            regimenId={regimen.id}
            trigger={
              <Button variant="outline" size="sm">
                Log a dose
              </Button>
            }
          />
        )}
        {active && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              void run(
                () =>
                  appStore.getState().save('regimens', {
                    ...regimen,
                    endDate: today,
                    updatedAt: new Date().toISOString(),
                  }),
                'Schedule ends after today',
              )
            }
          >
            Stop after today
          </Button>
        )}
        {!hasLogs && (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() =>
              void run(() => appStore.getState().remove('regimens', regimen.id), 'Schedule deleted')
            }
          >
            Delete
          </Button>
        )}
      </div>
    </li>
  );
}

function HistoryRow({ item, log }: { item: Item; log: DoseLog }): React.JSX.Element {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
      <span className="w-32 shrink-0 text-muted-foreground">
        {format(parseISO(log.takenAt), 'd MMM, HH:mm')}
      </span>
      <span className="min-w-0 flex-1">
        {log.status === 'skipped' ? (
          <span className="text-muted-foreground">Skipped</span>
        ) : (
          <>
            {describeDose(log.dose, item).split(' · ')[0]}
            {log.volumeMl !== undefined && ` · ${formatVolumeMl(log.volumeMl)}`}
            {log.site && ` · ${log.site}`}
          </>
        )}
        {log.correctsLogId && <span className="text-muted-foreground"> (corrected)</span>}
        {log.notes && <span className="block text-xs text-muted-foreground">{log.notes}</span>}
      </span>
      <span className="flex gap-1">
        <LogDoseDialog
          item={item}
          correcting={log}
          trigger={
            <Button variant="ghost" size="sm">
              Correct
            </Button>
          }
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void run(() => undoDoseLog(log), 'Entry removed')}
        >
          Remove
        </Button>
      </span>
    </li>
  );
}

export function ItemScreen(): React.JSX.Element {
  const { itemId } = useParams();
  const item = useRecord('items', itemId);
  const regimens = useCollection('regimens');
  const allLogs = useCollection('doseLogs');
  const effective = useEffectiveDoseLogs();

  const mine = useMemo(
    () =>
      regimens
        .filter((r) => r.itemId === itemId)
        .toSorted((a, b) => b.startDate.localeCompare(a.startDate)),
    [regimens, itemId],
  );
  const history = useMemo(
    () => effective.filter((l) => l.itemId === itemId).slice(0, HISTORY_LIMIT),
    [effective, itemId],
  );
  const regimensWithLogs = useMemo(
    () => new Set(allLogs.flatMap((l) => (l.regimenId ? [l.regimenId] : []))),
    [allLogs],
  );

  if (!item) {
    return <Navigate to="/protocol" replace />;
  }

  const archived = item.archivedAt !== undefined;

  return (
    <>
      <PageHeader
        title={item.name}
        description={[KIND_LABELS[item.kind], ROUTE_LABELS[item.route], describeStrength(item)]
          .filter(Boolean)
          .join(' · ')}
        backTo="/protocol"
        actions={
          <ItemDialog
            item={item}
            trigger={
              <Button variant="outline" size="sm">
                Edit
              </Button>
            }
          />
        }
      />
      {item.notes && <p className="-mt-3 mb-6 text-sm text-muted-foreground">{item.notes}</p>}

      <div className="grid gap-8">
        <section aria-labelledby="schedules-heading" className="grid gap-3">
          <div className="flex items-center justify-between">
            <h2 id="schedules-heading" className="font-medium">
              Schedules
            </h2>
            <div className="flex gap-2">
              <LogDoseDialog
                item={item}
                trigger={
                  <Button variant="outline" size="sm">
                    Log extra dose
                  </Button>
                }
              />
              <RegimenDialog item={item} trigger={<Button size="sm">Add schedule</Button>} />
            </div>
          </div>
          {mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No schedule yet. Add one to see doses on Today.
            </p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {mine.map((r) => (
                <RegimenRow
                  key={r.id}
                  item={item}
                  regimen={r}
                  hasLogs={regimensWithLogs.has(r.id)}
                />
              ))}
            </ul>
          )}
        </section>

        <StockSection item={item} />

        <EstimateSection item={item} />

        <section aria-labelledby="history-heading" className="grid gap-3">
          <h2 id="history-heading" className="font-medium">
            History
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing logged yet.</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {history.map((log) => (
                <HistoryRow key={log.id} item={item} log={log} />
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            Entries are never edited or deleted. Corrections and removals are added as new entries,
            so the full record is kept.
          </p>
        </section>

        <section>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm">
                {archived ? 'Restore item' : 'Archive item'}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {archived ? 'Restore' : 'Archive'} {item.name}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {archived
                    ? 'It will show in your protocol list again.'
                    : 'It is hidden from your protocol list. History and schedules are kept; end its schedules first if you no longer take it.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    const now = new Date().toISOString();
                    const next: Item = { ...item, updatedAt: now };
                    if (archived) {
                      delete next.archivedAt;
                    } else {
                      next.archivedAt = now;
                    }
                    void run(
                      () => appStore.getState().save('items', next),
                      archived ? 'Restored' : 'Archived',
                    );
                  }}
                >
                  {archived ? 'Restore' : 'Archive'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      </div>
    </>
  );
}
