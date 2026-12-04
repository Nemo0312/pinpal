// Today's date that stays correct if the app is left open past midnight.
import { useEffect, useState } from 'react';
import { toIsoDate } from '@/domain';

const CHECK_EVERY_MS = 60_000;

/** The current moment, refreshed every minute and when the tab becomes visible again. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const refresh = (): void => setNow(new Date());
    const timer = setInterval(refresh, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return now;
}

/** Today's local date as YYYY-MM-DD. */
export function useToday(): string {
  return toIsoDate(useNow());
}
