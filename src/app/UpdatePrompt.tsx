// Asks before activating a new version: reloading would lock the app and drop
// anything half-typed, so updates are never applied silently.
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { lockApp } from '@/features/lock/lockApp';

export function UpdatePrompt(): React.JSX.Element | null {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) {
    return null;
  }
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-sm items-center gap-3 rounded-xl border bg-background p-3 shadow-lg md:bottom-6"
    >
      <p className="flex-1 text-sm">A new version is available. Updating will lock the app.</p>
      <Button variant="ghost" size="sm" onClick={() => setNeedRefresh(false)}>
        Later
      </Button>
      <Button
        size="sm"
        onClick={() => {
          // Keep half-typed forms (and back up, if that's on) before the reload locks the app.
          void lockApp().finally(() => updateServiceWorker(true));
        }}
      >
        Update
      </Button>
    </div>
  );
}
