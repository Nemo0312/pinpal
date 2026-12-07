// Locks the app after a period without interaction, and when it comes back after
// having been in the background longer than that.
import { useEffect } from 'react';
import { lockApp } from '@/features/lock/lockApp';
import { selectSettings, useAppStore } from '@/store';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

export function useAutoLock(): void {
  const minutes = useAppStore((s) => selectSettings(s).autoLockMinutes);

  useEffect(() => {
    const timeoutMs = minutes * 60_000;
    let lastActivity = Date.now();
    let timer: ReturnType<typeof setTimeout>;

    // Keeps open forms and runs the automatic backup before locking.
    const lock = (): void => void lockApp();

    function schedule(): void {
      clearTimeout(timer);
      timer = setTimeout(lock, timeoutMs);
    }

    function onActivity(): void {
      lastActivity = Date.now();
      schedule();
    }

    function onVisibilityChange(): void {
      // Timers are throttled in background tabs, so check elapsed time on return.
      if (document.visibilityState === 'visible' && Date.now() - lastActivity >= timeoutMs) {
        lock();
      }
    }

    schedule();
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearTimeout(timer);
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [minutes]);
}
