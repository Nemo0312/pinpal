import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { DoseLog, DoseStatus, Item, ScheduledDose } from '@/domain';
import { logDose, undoDoseLog } from '@/features/protocol/doseActions';
import { describeDose, STATUS_LABELS } from '@/features/protocol/format';
import { LogDoseDialog } from '@/features/protocol/LogDoseDialog';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

export interface DoseRowData {
  dose: ScheduledDose;
  item: Item;
  log: DoseLog | undefined;
  status: DoseStatus;
}

const BADGE_VARIANT: Record<DoseStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  taken: 'secondary',
  skipped: 'outline',
  upcoming: 'outline',
  due: 'default',
  overdue: 'destructive',
  anytime: 'outline',
  missed: 'destructive',
};

async function run(action: () => Promise<unknown>, message: string): Promise<void> {
  try {
    await action();
    toast.success(message);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

function scheduledAt(dose: ScheduledDose): Date | undefined {
  return dose.time ? parseISO(`${dose.date}T${dose.time}`) : undefined;
}

export function DoseRow({ row }: { row: DoseRowData }): React.JSX.Element {
  const { dose, item, log, status } = row;
  const done = log !== undefined;
  const at = scheduledAt(dose);

  return (
    <li
      className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3', done && 'bg-muted/40')}
      aria-label={`${item.name}, ${STATUS_LABELS[status]}`}
    >
      <div className="min-w-0 flex-1">
        <Link
          to={`/protocol/${item.id}`}
          className={cn('font-medium hover:underline', status === 'skipped' && 'line-through')}
        >
          {item.name}
        </Link>
        <p className="text-sm text-muted-foreground">
          {describeDose(log?.dose ?? dose.dose, item)}
          {log?.status === 'taken' && ` · at ${format(parseISO(log.takenAt), 'HH:mm')}`}
          {log?.site && ` · ${log.site}`}
        </p>
      </div>
      <Badge variant={BADGE_VARIANT[status]}>{STATUS_LABELS[status]}</Badge>
      <div className="flex gap-1">
        {done ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void run(() => undoDoseLog(log), 'Undone')}
          >
            Undo
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              onClick={() =>
                void run(
                  () =>
                    logDose({
                      item,
                      status: 'taken',
                      dose: dose.dose,
                      regimenId: dose.regimenId,
                      scheduledFor: { date: dose.date, slot: dose.slot },
                    }),
                  `${item.name} logged`,
                )
              }
            >
              Take
            </Button>
            <LogDoseDialog
              item={item}
              dose={dose.dose}
              regimenId={dose.regimenId}
              scheduledFor={{ date: dose.date, slot: dose.slot }}
              {...(at ? { at } : {})}
              trigger={
                <Button variant="outline" size="sm">
                  Details
                </Button>
              }
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                void run(
                  () =>
                    logDose({
                      item,
                      status: 'skipped',
                      dose: dose.dose,
                      regimenId: dose.regimenId,
                      scheduledFor: { date: dose.date, slot: dose.slot },
                    }),
                  'Skipped',
                )
              }
            >
              Skip
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
