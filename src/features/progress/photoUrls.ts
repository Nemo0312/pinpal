// Decrypted photos are shown through object URLs. They are cached while unlocked and all
// revoked the moment the app locks, so no image stays reachable after locking.
import { useEffect, useState } from 'react';
import { appStore } from '@/store';

const pending = new Map<string, Promise<string>>();
const resolved = new Map<string, string>();

function clearAll(): void {
  for (const url of resolved.values()) {
    URL.revokeObjectURL(url);
  }
  resolved.clear();
  pending.clear();
}

appStore.subscribe((state, previous) => {
  if (previous.status === 'unlocked' && state.status !== 'unlocked') {
    clearAll();
  }
});

function photoUrl(blobId: string, mimeType: string): Promise<string> {
  let promise = pending.get(blobId);
  if (!promise) {
    promise = appStore
      .getState()
      .readBlob(blobId)
      .then((bytes) => {
        if (!bytes) {
          throw new Error('Photo not found');
        }
        const url = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
        resolved.set(blobId, url);
        return url;
      });
    promise.catch(() => pending.delete(blobId));
    pending.set(blobId, promise);
  }
  return promise;
}

/** Forgets a deleted photo's URL. */
export function releasePhotoUrl(blobId: string): void {
  const url = resolved.get(blobId);
  if (url) {
    URL.revokeObjectURL(url);
  }
  resolved.delete(blobId);
  pending.delete(blobId);
}

/** Object URL for an encrypted photo, or undefined while it's being decrypted. */
export function usePhotoUrl(blobId: string | undefined, mimeType: string): string | undefined {
  const [url, setUrl] = useState<string | undefined>(() =>
    blobId ? resolved.get(blobId) : undefined,
  );

  useEffect(() => {
    if (!blobId) {
      return;
    }
    let alive = true;
    photoUrl(blobId, mimeType)
      .then((u) => alive && setUrl(u))
      .catch(() => alive && setUrl(undefined));
    return () => {
      alive = false;
    };
  }, [blobId, mimeType]);

  return blobId ? url : undefined;
}
