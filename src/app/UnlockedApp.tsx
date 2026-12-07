import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router';
import { requestPersistentStorage } from '@/lib/persistentStorage';
import { offerSavedDrafts, saveOpenDrafts } from '@/features/lock/drafts';
import { createAppRouter } from './router';

export default function UnlockedApp(): React.JSX.Element {
  // Created per unlock; it starts at the current URL, so unlocking returns to the same page.
  const [router] = useState(createAppRouter);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  // Phones may close a background app without warning: keep open forms when it goes there.
  useEffect(() => {
    const save = (): void => {
      if (document.visibilityState === 'hidden') void saveOpenDrafts();
    };
    document.addEventListener('visibilitychange', save);
    window.addEventListener('pagehide', save);
    return () => {
      document.removeEventListener('visibilitychange', save);
      window.removeEventListener('pagehide', save);
    };
  }, []);

  // Forms saved before the last lock that live on another page: offer the way back.
  useEffect(() => {
    void offerSavedDrafts((route) => void router.navigate(route));
  }, [router]);

  return <RouterProvider router={router} />;
}
