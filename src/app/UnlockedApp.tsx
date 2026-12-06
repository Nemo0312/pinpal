import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router';
import { requestPersistentStorage } from '@/lib/persistentStorage';
import { createAppRouter } from './router';

export default function UnlockedApp(): React.JSX.Element {
  // Created per unlock; it starts at the current URL, so unlocking returns to the same page.
  const [router] = useState(createAppRouter);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  return <RouterProvider router={router} />;
}
