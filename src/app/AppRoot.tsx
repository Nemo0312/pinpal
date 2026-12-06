import { lazy, Suspense, useEffect } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { SetupScreen } from '@/features/auth/SetupScreen';
import { UnlockScreen } from '@/features/auth/UnlockScreen';
import { useCoachMode } from '@/features/coach/coachMode';
import { appStore, useAppStore } from '@/store';
import { ThemeColorSync } from './ThemeColorSync';
import { UpdatePrompt } from './UpdatePrompt';

const UnlockedApp = lazy(() => import('./UnlockedApp'));
const CoachApp = lazy(() => import('@/features/coach/CoachApp'));

function Blank(): React.JSX.Element {
  return <div className="min-h-dvh" aria-busy="true" />;
}

export function AppRoot(): React.JSX.Element {
  const status = useAppStore((s) => s.status);
  const coachMode = useCoachMode();

  useEffect(() => {
    void appStore.getState().init();
  }, []);

  return (
    <>
      {coachMode && status !== 'unlocked' ? (
        <Suspense fallback={<Blank />}>
          <CoachApp />
        </Suspense>
      ) : (
        <>
          {status === 'loading' && <Blank />}
          {status === 'setup' && <SetupScreen />}
          {status === 'locked' && <UnlockScreen />}
        </>
      )}
      {status === 'unlocked' && (
        <Suspense fallback={<Blank />}>
          <UnlockedApp />
        </Suspense>
      )}
      <ThemeColorSync />
      <Toaster position="top-center" />
      <UpdatePrompt />
    </>
  );
}
