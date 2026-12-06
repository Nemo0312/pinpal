import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { toast } from 'sonner';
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
import { formatNumber, type LabEvent } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { LabDialog } from './LabDialog';

async function deleteLab(lab: LabEvent): Promise<void> {
  const state = appStore.getState();
  try {
    for (const r of Object.values(state.data.biomarkerResults).filter(
      (r) => r.labEventId === lab.id,
    )) {
      await state.remove('biomarkerResults', r.id);
    }
    await state.remove('labEvents', lab.id);
    toast.success('Lab deleted');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

export function LabsSection(): React.JSX.Element {
  const labs = useCollection('labEvents');
  const results = useCollection('biomarkerResults');
  const biomarkers = useCollection('biomarkers');
  const sorted = useMemo(() => labs.toSorted((a, b) => b.date.localeCompare(a.date)), [labs]);
  const latestByBiomarker = useMemo(() => {
    const labDate = new Map(labs.map((l) => [l.id, l.date]));
    const latest = new Map<string, { value: number; unit: string; date: string }>();
    for (const r of results) {
      const date = labDate.get(r.labEventId);
      if (date && (!latest.has(r.biomarkerId) || date > latest.get(r.biomarkerId)!.date)) {
        latest.set(r.biomarkerId, { value: r.value, unit: r.unit, date });
      }
    }
    return [...latest.entries()]
      .map(([id, v]) => ({ biomarker: biomarkers.find((b) => b.id === id), ...v }))
      .filter((x) => x.biomarker)
      .toSorted((a, b) => a.biomarker!.name.localeCompare(b.biomarker!.name));
  }, [labs, results, biomarkers]);

  return (
    <section aria-labelledby="labs-heading" className="grid gap-3">
      <div className="flex items-center justify-between">
        <h2 id="labs-heading" className="font-medium">
          Labs
        </h2>
        <LabDialog
          trigger={
            <Button variant="outline" size="sm">
              New lab results
            </Button>
          }
        />
      </div>
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">No lab results yet.</p>
      ) : (
        <>
          <ul className="divide-y rounded-xl border text-sm">
            {sorted.map((lab) => (
              <li key={lab.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-28 shrink-0 text-muted-foreground">
                  {format(parseISO(lab.date), 'd MMM yyyy')}
                </span>
                <span className="min-w-0 flex-1">
                  {lab.name}{' '}
                  <span className="text-muted-foreground">
                    · {results.filter((r) => r.labEventId === lab.id).length} results
                  </span>
                </span>
                <LabDialog
                  lab={lab}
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
                      <AlertDialogTitle>Delete “{lab.name}”?</AlertDialogTitle>
                      <AlertDialogDescription>
                        The lab and all its results are removed from this device.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => void deleteLab(lab)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </li>
            ))}
          </ul>
          <h3 className="text-sm font-medium text-muted-foreground">Latest by biomarker</h3>
          <ul className="divide-y rounded-xl border text-sm">
            {latestByBiomarker.map(({ biomarker, value, unit, date }) => (
              <li key={biomarker!.id}>
                <Link
                  to={`/progress/biomarkers/${biomarker!.id}`}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent"
                >
                  <span className="min-w-0 flex-1">{biomarker!.name}</span>
                  <span className="tabular-nums">
                    {formatNumber(value, 2)} {unit}
                  </span>
                  <span className="w-20 text-right text-xs text-muted-foreground">
                    {format(parseISO(date), 'd MMM yy')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
