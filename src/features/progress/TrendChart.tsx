// Line chart for one check-in measurement over time. A time-scaled x-axis keeps uneven gaps
// between check-ins honest; one y-axis; dots for each check-in plus a trailing average once
// there are enough points. Neutral ink only: the data isn't good or bad.
import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNumber, trailingAverage, type SeriesPoint } from '@/domain';

export const AVERAGE_WINDOW = 3;

interface Row {
  time: number;
  date: string;
  value: number;
  average?: number;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  unit: string;
}

function ChartTooltip({ active, payload, unit }: ChartTooltipProps): React.JSX.Element | null {
  const row = payload?.[0]?.payload as Row | undefined;
  if (!active || !row) {
    return null;
  }
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{format(parseISO(row.date), 'd MMM yyyy')}</p>
      <p>
        {formatNumber(row.value, 1)} {unit}
      </p>
      {row.average !== undefined && (
        <p className="text-muted-foreground">
          Average of last {AVERAGE_WINDOW}: {formatNumber(row.average, 1)} {unit}
        </p>
      )}
    </div>
  );
}

export interface TrendChartProps {
  label: string;
  unit: string;
  points: readonly SeriesPoint[];
  /** What each dot is, e.g. "Check-ins" or "Sessions". */
  pointLabel?: string;
}

export function TrendChart({
  label,
  unit,
  points,
  pointLabel = 'Check-ins',
}: TrendChartProps): React.JSX.Element {
  const rows: Row[] = useMemo(() => {
    const averages = trailingAverage(points, AVERAGE_WINDOW);
    return points.map((p, i) => {
      const average = averages[i];
      return {
        time: parseISO(p.date).getTime(),
        date: p.date,
        value: p.value,
        ...(average !== undefined ? { average } : {}),
      };
    });
  }, [points]);
  const showAverage = rows.some((r) => r.average !== undefined);
  const first = points[0];
  const last = points.at(-1);

  return (
    <figure className="grid gap-2">
      {showAverage && (
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground" aria-hidden>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-muted-foreground" />
            {pointLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-foreground" />
            Average of last {AVERAGE_WINDOW}
          </span>
        </div>
      )}
      <div
        role="img"
        aria-label={
          first && last
            ? `${label} from ${formatNumber(first.value, 1)} ${unit} on ${first.date} to ${formatNumber(last.value, 1)} ${unit} on ${last.date}, ${points.length} ${pointLabel.toLowerCase()}`
            : label
        }
        className="h-56 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(t: number) => format(t, 'd MMM')}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              domain={['auto', 'auto']}
              width={44}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              tickFormatter={(v: number) => formatNumber(v, 1)}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ stroke: 'var(--border)' }}
              content={(props) => (
                <ChartTooltip active={props.active} payload={props.payload} unit={unit} />
              )}
            />
            <Line
              dataKey="value"
              name={pointLabel}
              stroke="var(--muted-foreground)"
              strokeOpacity={0.35}
              strokeWidth={1.5}
              dot={{
                r: 4,
                fill: 'var(--muted-foreground)',
                stroke: 'var(--background)',
                strokeWidth: 2,
              }}
              activeDot={{
                r: 6,
                fill: 'var(--foreground)',
                stroke: 'var(--background)',
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
            {showAverage && (
              <Line
                dataKey="average"
                name={`Average of last ${AVERAGE_WINDOW}`}
                stroke="var(--foreground)"
                strokeWidth={2}
                dot={false}
                activeDot={false}
                connectNulls
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
