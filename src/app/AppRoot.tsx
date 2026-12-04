import { lazy, Suspense, useEffect } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { SetupScreen } from '@/features/auth/SetupScreen';
import { UnlockScreen } from '@/features/auth/UnlockScreen';
import { appStore, useAppStore } from '@/store';
import { UpdatePrompt } from './UpdatePrompt';

const UnlockedApp = lazy(() => import('./UnlockedApp'));

function Blank(): React.JSX.Element {
  return <div className="min-h-dvh" aria-busy="true" />;
}

export function AppRoot(): React.JSX.Element {
  const status = useAppStore((s) => s.status);

  useEffect(() => {
    void appStore.getState().init();
  }, []);

  return (
    <>
      {status === 'loading' && <Blank />}
      {status === 'setup' && <SetupScreen />}
      {status === 'locked' && <UnlockScreen />}
      {status === 'unlocked' && (
        <Suspense fallback={<Blank />}>
          <UnlockedApp />
        </Suspense>
      )}
      <Toaster position="top-center" />
      <UpdatePrompt />
    </>
  );
}
