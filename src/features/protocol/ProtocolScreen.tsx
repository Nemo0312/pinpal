import { useMemo } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { regimenActiveOn, type Item } from '@/domain';
import { useToday } from '@/lib/useToday';
import { useCollection } from '@/store/hooks';
import { ExportRemindersDialog } from './ExportRemindersDialog';
import { describeFrequency, describeStrength, KIND_LABELS, ROUTE_LABELS } from './format';
import { ItemDialog } from './ItemDialog';
import { useNameLookup } from './usePlanContext';

const KIND_ORDER: Item['kind'][] = ['compound', 'medication', 'supplement'];
const KIND_HEADINGS: Record<Item['kind'], string> = {
  compound: 'Compounds',
  medication: 'Medications',
  supplement: 'Supplements',
};

export function ProtocolScreen(): React.JSX.Element {
  const items = useCollection('items');
  const regimens = useCollection('regimens');
  const dayTypeName = useNameLookup('dayTypes');
  const today = useToday();

  const active = useMemo(
    () => items.filter((i) => !i.archivedAt).toSorted((a, b) => a.name.localeCompare(b.name)),
    [items],
  );
  const archivedCount = items.length - active.length;

  return (
    <>
      <PageHeader
        title="Protocol"
        description="Compounds, medications and supplements, with their schedules and stock."
        actions={<ItemDialog trigger={<Button>New item</Button>} />}
      />
      {active.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Nothing here yet</p>
          <p className="mt-1">
            Add an item, then give it a schedule. Scheduled doses appear on Today, where you can
            tick them off.
          </p>
        </div>
      ) : (
        <div className="grid gap-6">
          {KIND_ORDER.map((kind) => {
            const ofKind = active.filter((i) => i.kind === kind);
            if (ofKind.length === 0) {
              return null;
            }
            return (
              <section key={kind} aria-labelledby={`kind-${kind}`}>
                <h2 id={`kind-${kind}`} className="mb-2 font-medium">
                  {KIND_HEADINGS[kind]}
                </h2>
                <ul className="divide-y rounded-xl border">
                  {ofKind.map((item) => {
                    const current = regimens.filter(
                      (r) => r.itemId === item.id && regimenActiveOn(r, today),
                    );
                    const strength = describeStrength(item);
                    return (
                      <li key={item.id}>
                        <Link
                          to={`/protocol/${item.id}`}
                          className="block px-4 py-3 hover:bg-accent"
                        >
                          <span className="flex items-center gap-2">
                            <span className="font-medium">{item.name}</span>
                            <Badge variant="outline">{ROUTE_LABELS[item.route]}</Badge>
                          </span>
                          <span className="mt-0.5 block text-sm text-muted-foreground">
                            {[
                              strength,
                              current.length === 0
                                ? 'No active schedule'
                                : current
                                    .map((r) => describeFrequency(r.frequency, dayTypeName))
                                    .join('; '),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <ExportRemindersDialog />
        {archivedCount > 0 && (
          <span className="text-sm text-muted-foreground">
            {archivedCount} archived {archivedCount === 1 ? 'item' : 'items'} hidden
          </span>
        )}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        {KIND_ORDER.map((k) => KIND_LABELS[k]).join(', ')} are recorded exactly as you enter them.
        Nothing here is advice.
      </p>
    </>
  );
}
