import { useState } from 'react';

export interface RestTimerState {
  endsAt: number | undefined;
  start: (seconds?: number) => void;
  stop: () => void;
}

export function useRestTimer(defaultSeconds = 90): RestTimerState {
  const [endsAt, setEndsAt] = useState<number>();
  return {
    endsAt,
    start: (seconds = defaultSeconds) => setEndsAt(Date.now() + seconds * 1000),
    stop: () => setEndsAt(undefined),
  };
}
