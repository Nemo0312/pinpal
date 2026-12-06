// A countdown between sets. Based on a target timestamp, so it stays correct even if the
// browser throttles timers in the background.
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { RestTimerState } from './useRestTimer';

const PRESETS = [60, 90, 120, 180];

function formatSeconds(total: number): string {
  const s = Math.max(0, Math.ceil(total));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function RestTimer({ timer }: { timer: RestTimerState }): React.JSX.Element | null {
  const [now, setNow] = useState(() => Date.now());
  const { endsAt } = timer;

  useEffect(() => {
    if (endsAt === undefined) {
      return;
    }
    const update = (): void => setNow(Date.now());
    const first = setTimeout(update, 0);
    const tick = setInterval(update, 250);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
    };
  }, [endsAt]);

  const remaining = endsAt === undefined ? 0 : (endsAt - now) / 1000;
  const done = endsAt !== undefined && remaining <= 0;

  useEffect(() => {
    if (done) {
      navigator.vibrate?.(300);
    }
  }, [done]);

  if (endsAt === undefined) {
    return null;
  }
  return (
    <div
      role="timer"
      aria-live={done ? 'assertive' : 'off'}
      className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-xl border bg-background p-3 shadow-lg md:bottom-6"
    >
      <span className="min-w-20 text-lg font-semibold tabular-nums">
        {done ? 'Rest over' : formatSeconds(remaining)}
      </span>
      <span className="flex flex-1 flex-wrap gap-1">
        {PRESETS.map((s) => (
          <Button key={s} variant="ghost" size="sm" onClick={() => timer.start(s)}>
            {formatSeconds(s)}
          </Button>
        ))}
      </span>
      <Button variant="outline" size="sm" onClick={timer.stop}>
        {done ? 'Close' : 'Stop'}
      </Button>
    </div>
  );
}
