// The dashboard widgets. Each fills its tile and scrolls inside it when the tile is small; the
// content comes from the same pieces as the Today, Nutrition and Progress screens.
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { checkInSeries, type WidgetKind } from '@/domain';
import { MacroTable } from '@/features/nutrition/MacroTable';
import { targetTotals } from '@/features/nutrition/macros';
import { useDayNutrition } from '@/features/nutrition/useDayNutrition';
import { setDayOverride } from '@/features/plans/dayOverrides';
import { TrendChart } from '@/features/progress/TrendChart';
import { DailyLogCard } from '@/features/today/DailyLogCard';
import { DoseRow } from '@/features/today/DoseRow';
import { MealRow } from '@/features/today/MealRow';
import { useWorkoutName } from '@/features/training/useWorkoutName';
import { selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import type { TodayPlan } from './useTodayPlan';

interface WidgetProps {
  plan: TodayPlan;
}

function Empty({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function PlanBlockWidget({ plan }: WidgetProps): React.JSX.Element {
  const dayTypes = useCollection('dayTypes');
  const { block, progress, dayTypeId, override, today } = plan;
  if (!block) {
    return (
      <Empty>
        No plan block today.{' '}
        <Link to="/more/plans" className="underline underline-offset-4">
          Plan blocks
        </Link>
      </Empty>
    );
  }
  return (
    <div className="grid gap-2">
      <p className="truncate">
        <span className="font-medium">{block.name}</span>
        {progress?.status === 'active' && (
          <span className="text-sm text-muted-foreground">
            {' '}
            · Week {progress.week} of {progress.totalWeeks}
          </span>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={dayTypeId ?? ''}
          onValueChange={(v) => void setDayOverride(today, block.id, { dayTypeId: v })}
        >
          <SelectTrigger aria-label="Today’s day type" size="sm" className="w-40">
            <SelectValue placeholder="No day type" />
          </SelectTrigger>
          <SelectContent>
            {dayTypes
              .filter((d) => !d.archivedAt)
              .map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        {override?.dayTypeId && (
          <Button
            variant="link"
            size="sm"
            className="px-0"
            onClick={() => void setDayOverride(today, block.id, { dayTypeId: null })}
          >
            Use weekly pattern
          </Button>
        )}
      </div>
    </div>
  );
}

function WorkoutWidget({ plan }: WidgetProps): React.JSX.Element {
  const workoutName = useWorkoutName();
  if (!plan.workoutId) return <Empty>No workout planned today.</Empty>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="min-w-0 flex-1 font-medium">{workoutName(plan.workoutId)}</p>
      <Button asChild size="sm" variant={plan.workoutLogged ? 'outline' : 'default'}>
        <Link to="/training/log/today">
          {plan.workoutLogged ? 'Continue logging' : 'Log workout'}
        </Link>
      </Button>
    </div>
  );
}

function DosesWidget({ plan }: WidgetProps): React.JSX.Element {
  if (plan.doses.length === 0) {
    return (
      <Empty>
        Nothing scheduled today.{' '}
        <Link to="/protocol" className="underline underline-offset-4">
          Protocol
        </Link>
      </Empty>
    );
  }
  const done = plan.doses.filter((r) => r.log).length;
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">
        {done} of {plan.doses.length} done
      </p>
      <ul className="-mx-4 divide-y border-y">
        {plan.doses.map((row) => (
          <DoseRow key={`${row.dose.regimenId}-${row.dose.slot}`} row={row} />
        ))}
      </ul>
    </div>
  );
}

function MacrosWidget({ plan }: WidgetProps): React.JSX.Element {
  const nutrition = useDayNutrition(plan.today);
  const targets = targetTotals(nutrition.dayType);
  if (nutrition.planned.length === 0 && !targets) {
    return <Empty>No meals or targets for today.</Empty>;
  }
  return (
    <MacroTable target={targets} planned={nutrition.plannedTotals} eaten={nutrition.eatenTotals} />
  );
}

function MealsWidget({ plan }: WidgetProps): React.JSX.Element {
  const nutrition = useDayNutrition(plan.today);
  if (nutrition.planned.length === 0) {
    return (
      <Empty>
        No meals planned today.{' '}
        <Link to="/nutrition" className="underline underline-offset-4">
          Nutrition
        </Link>
      </Empty>
    );
  }
  return (
    <ul className="-mx-4 divide-y border-y">
      {nutrition.planned.map((planned) => (
        <MealRow
          key={planned.timeBlockId}
          date={plan.today}
          planned={planned}
          log={nutrition.logs.find((l) => l.timeBlockId === planned.timeBlockId)}
        />
      ))}
    </ul>
  );
}

function DailyLogWidget({ plan }: WidgetProps): React.JSX.Element {
  // The card brings its own border and heading; the tile already has both.
  return (
    <div className="[&>section]:border-0 [&>section]:p-0 [&_h2]:sr-only">
      <DailyLogCard date={plan.today} />
    </div>
  );
}

function WeightTrendWidget(): React.JSX.Element {
  const checkIns = useCollection('checkIns');
  const unit = useAppStore((s) => selectSettings(s).massUnit);
  const points = checkInSeries(checkIns, { kind: 'weight', unit });
  if (points.length < 2) {
    return <Empty>The trend shows once two check-ins have a weight.</Empty>;
  }
  return <TrendChart label="Weight" unit={unit} points={points} />;
}

const WIDGETS: Record<WidgetKind, (props: WidgetProps) => React.JSX.Element> = {
  planBlock: PlanBlockWidget,
  workout: WorkoutWidget,
  doses: DosesWidget,
  macros: MacrosWidget,
  meals: MealsWidget,
  dailyLog: DailyLogWidget,
  weightTrend: WeightTrendWidget,
};

/** The content of one dashboard tile. */
export function WidgetBody({ kind, plan }: { kind: WidgetKind } & WidgetProps): React.JSX.Element {
  const Widget = WIDGETS[kind];
  return <Widget plan={plan} />;
}
