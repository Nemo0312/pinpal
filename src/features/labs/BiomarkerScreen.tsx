import { format, parseISO } from 'date-fns';
import { Navigate, useParams } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { biomarkerSeries, formatNumber } from '@/domain';
import { TrendChart } from '@/features/progress/TrendChart';
import { useCollection, useRecord } from '@/store/hooks';

export function BiomarkerScreen(): React.JSX.Element {
  const { biomarkerId } = useParams();
  const biomarker = useRecord('biomarkers', biomarkerId);
  const results = useCollection('biomarkerResults');
  const labs = useCollection('labEvents');

  if (!biomarker) {
    return <Navigate to="/progress" replace />;
  }
  const series = biomarkerSeries(results, labs, biomarker.id);
  const unit = series.unit ?? biomarker.unit;

  return (
    <>
      <PageHeader
        title={biomarker.name}
        description="Values as reported by each lab. Ranges are the lab’s own, shown as printed."
        backTo="/progress"
      />
      <div className="grid gap-6">
        {series.points.length >= 2 && (
          <TrendChart
            label={biomarker.name}
            unit={unit}
            points={series.points}
            pointLabel="Results"
          />
        )}
        {series.otherUnits > 0 && (
          <p className="text-sm text-muted-foreground">
            {series.otherUnits} result{series.otherUnits === 1 ? ' is' : 's are'} in a different
            unit and not charted.
          </p>
        )}
        <ul className="divide-y rounded-xl border text-sm">
          {series.points.toReversed().map(({ result, lab }) => (
            <li key={result.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
              <span className="w-28 shrink-0 text-muted-foreground">
                {format(parseISO(lab.date), 'd MMM yyyy')}
              </span>
              <span className="min-w-0 flex-1">{lab.name}</span>
              <span className="font-medium tabular-nums">
                {formatNumber(result.value, 2)} {result.unit}
              </span>
              {(result.refRangeMin !== undefined || result.refRangeMax !== undefined) && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  Lab range {result.refRangeMin ?? '–'} to {result.refRangeMax ?? '–'}
                </span>
              )}
            </li>
          ))}
        </ul>
        {series.points.length === 0 && (
          <p className="text-sm text-muted-foreground">No results in this unit yet.</p>
        )}
      </div>
    </>
  );
}
