// Browsers may clear site data under storage pressure (Safari also after 7 days of
// no use for non-installed sites). Asking for persistent storage opts out where supported.

export type PersistenceStatus = 'persisted' | 'notPersisted' | 'unsupported';

export async function getPersistenceStatus(): Promise<PersistenceStatus> {
  if (!navigator.storage?.persisted) {
    return 'unsupported';
  }
  return (await navigator.storage.persisted()) ? 'persisted' : 'notPersisted';
}

export async function requestPersistentStorage(): Promise<PersistenceStatus> {
  if (!navigator.storage?.persist) {
    return 'unsupported';
  }
  return (await navigator.storage.persist()) ? 'persisted' : 'notPersisted';
}
