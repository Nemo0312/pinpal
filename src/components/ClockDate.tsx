import { useEffect, useState } from 'react';

const TIME = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const DATE = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** The time, updated on the minute, in the device's own 12- or 24-hour style. */
function useMinuteClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    // Line up with the start of the next minute, then tick every minute.
    const timeout = setTimeout(
      () => {
        setNow(new Date());
        interval = setInterval(() => setNow(new Date()), 60_000);
      },
      60_000 - (Date.now() % 60_000),
    );
    const refresh = (): void => setNow(new Date());
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return now;
}

/** A small digital clock and date for the top bar. */
export function ClockDate({ className }: { className?: string }): React.JSX.Element {
  const now = useMinuteClock();
  return (
    <time
      dateTime={now.toISOString()}
      className={className}
      aria-label={`${DATE.format(now)}, ${TIME.format(now)}`}
    >
      <span className="font-medium text-foreground tabular-nums">{TIME.format(now)}</span>
      <span className="text-muted-foreground"> · {DATE.format(now)}</span>
    </time>
  );
}
