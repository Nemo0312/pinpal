// Estimated amount in the body over time. Solid: from logged doses up to now. Dashed: what the
// current schedule would add from now on. One y-axis (the dose unit); lab dates are marked on
// the time axis only, never plotted against it, because they're a different measurement.
import { format } from 'date-fns';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNumber } from '@/domain';

export interface EstimateRow {
  t: number;
  logged?: number;
  projected?: number;
}

interface TooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  unit: string;
}

function EstimateTooltip({ active, payload, unit }: TooltipProps): React.JSX.Element | null {
  const row = payload?.[0]?.payload as EstimateRow | undefined;
  if (!active || !row) {
    return null;
  }
  const value = row.logged ?? row.projected;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{format(row.t, 'd MMM, HH:mm')}</p>
      {value !== undefined && (
        <p>
          Estimate: {formatNumber(value, 1)} {unit}
          {row.logged === undefined && ' (if the schedule is followed)'}
        </p>
      )}
    </div>
  );
}

export function EstimateChart({
  rows,
  unit,
  now,
  labDates,
  label,
}: {
  rows: EstimateRow[];
  unit: string;
  now: number;
  labDates: number[];
  label: string;
}): React.JSX.Element {
  return (
    <figure className="grid gap-2">
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-foreground" />
          From logged doses
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-muted-foreground" />
          If the schedule is followed
        </span>
        {labDates.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="h-3 border-l border-dotted border-muted-foreground" />
            Lab test
          </span>
        )}
      </div>
      <div role="img" aria-label={label} className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(t: number) => format(t, 'd MMM')}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={32}
            />
            <YAxis
              width={48}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              tickFormatter={(v: number) => formatNumber(v, 0)}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ stroke: 'var(--border)' }}
              content={(props) => (
                <EstimateTooltip active={props.active} payload={props.payload} unit={unit} />
              )}
            />
            {labDates.map((d) => (
              <ReferenceLine key={d} x={d} stroke="var(--muted-foreground)" strokeDasharray="1 3" />
            ))}
            <ReferenceLine
              x={now}
              stroke="var(--border)"
              label={{
                value: 'Now',
                position: 'insideTopRight',
                fill: 'var(--muted-foreground)',
                fontSize: 11,
              }}
            />
            <Line
              dataKey="logged"
              stroke="var(--foreground)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="projected"
              stroke="var(--muted-foreground)"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
