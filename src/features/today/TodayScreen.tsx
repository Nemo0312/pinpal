import { useMemo } from 'react';
import { format } from 'date-fns';
import { Link } from 'react-router';
import { BackupReminderBanner } from '@/components/BackupReminderBanner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { blockProgress, toIsoDate } from '@/domain';
import { useNow } from '@/lib/useToday';
import { useAppStore } from '@/store';

export function TodayScreen(): React.JSX.Element {
  const planBlocks = useAppStore((s) => s.data.planBlocks);
  const now = useNow();
  const today = toIsoDate(now);

  const active = useMemo(
    () =>
      Object.values(planBlocks)
        .map((block) => ({ block, progress: blockProgress(block, today) }))
        .find(({ progress }) => progress.status === 'active'),
    [planBlocks, today],
  );

  return (
    <>
      <PageHeader title="Today" description={format(now, 'EEEE d MMMM')} />
      <BackupReminderBanner />
      <Card>
        {active && active.progress.status === 'active' ? (
          <CardHeader>
            <CardDescription>{active.block.name}</CardDescription>
            <CardTitle>
              Week {active.progress.week} of {active.progress.totalWeeks}
            </CardTitle>
            <CardDescription>Day {active.progress.dayOfBlock}</CardDescription>
          </CardHeader>
        ) : (
          <>
            <CardHeader>
              <CardTitle>No active plan block</CardTitle>
              <CardDescription>
                Start a block to choose how many weeks you’re planning for.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link to="/more/plans">Plan blocks</Link>
              </Button>
            </CardContent>
          </>
        )}
      </Card>
      <p className="mt-6 text-sm text-muted-foreground">
        Your daily timeline, doses and check-offs arrive in phase 2.
      </p>
    </>
  );
}
