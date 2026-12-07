// Forms register what's typed in them; before the app locks (or goes to the background) the
// registered values are saved as encrypted drafts, and the form picks them up after unlocking.
import { toast } from 'sonner';
import { draftSchema } from '@/domain';
import { appStore } from '@/store';

interface Registration {
  label: string;
  route: string;
  /** The current value, or undefined when there's nothing worth keeping. */
  read: () => unknown;
}

const registry = new Map<string, Registration>();

export function registerDraft(key: string, registration: Registration): () => void {
  registry.set(key, registration);
  return () => {
    if (registry.get(key) === registration) registry.delete(key);
  };
}

/** Saves every open form that has something in it. Needs the vault to be unlocked. */
export async function saveOpenDrafts(): Promise<number> {
  const state = appStore.getState();
  if (state.status !== 'unlocked') return 0;
  let saved = 0;
  for (const [key, { label, route, read }] of registry) {
    const value = read();
    if (value === undefined) continue;
    const draft = draftSchema.safeParse({
      id: key,
      route,
      label,
      value,
      savedAt: new Date().toISOString(),
    });
    if (draft.success) {
      await state.save('drafts', draft.data);
      saved++;
    }
  }
  return saved;
}

export async function discardDraft(key: string): Promise<void> {
  const state = appStore.getState();
  if (state.status === 'unlocked' && state.data.drafts[key]) {
    await state.remove('drafts', key);
  }
}

/** Drafts older than this are dropped on unlock rather than offered back. */
export const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * After unlocking: drops drafts older than a week, and for forms on another page than the one
 * opened, shows a note with a link back. (A form on the current page reopens by itself.)
 */
export async function offerSavedDrafts(goTo: (route: string) => void): Promise<void> {
  const state = appStore.getState();
  const here =
    window.location.pathname.replace(import.meta.env.BASE_URL.replace(/\/$/, ''), '') || '/';
  for (const draft of Object.values(state.data.drafts)) {
    if (Date.now() - Date.parse(draft.savedAt) > DRAFT_MAX_AGE_MS) {
      await state.remove('drafts', draft.id);
    } else if (draft.route !== here) {
      toast(`Unsaved changes kept: ${draft.label}`, {
        action: { label: 'Open', onClick: () => goTo(draft.route) },
        duration: 10_000,
      });
    }
  }
}

/** The saved draft for a form, if any, for forms that set their first state from it. */
export function peekDraft<T extends object>(key: string): T | undefined {
  const value = appStore.getState().data.drafts[key]?.value;
  return typeof value === 'object' && value !== null ? (value as T) : undefined;
}
