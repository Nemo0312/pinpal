import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { toast } from 'sonner';
import { appStore } from '@/store';
import { discardDraft, registerDraft } from './drafts';

/**
 * Keeps a form's typing safe across a lock. While `active` (usually: the dialog is open and the
 * user has changed something) the value is registered and saved as an encrypted draft just
 * before the app locks. Returns the value saved last time, once, when this form mounts after
 * unlocking; the caller opens itself with it.
 */
export function useLockDraft<T extends object>(
  key: string,
  label: string,
  value: T,
  active: boolean,
): T | undefined {
  const { pathname } = useLocation();
  const [restored] = useState<T | undefined>(() => {
    const draft = appStore.getState().data.drafts[key];
    return draft && typeof draft.value === 'object' && draft.value !== null
      ? (draft.value as T)
      : undefined;
  });

  const latest = useRef({ value, active });
  useEffect(() => {
    latest.current = { value, active };
  });

  useEffect(
    () =>
      registerDraft(key, {
        label,
        route: pathname,
        read: () => (latest.current.active ? latest.current.value : undefined),
      }),
    [key, label, pathname],
  );

  // Once picked up (or once the form is closed), the saved copy isn't needed any more.
  useEffect(() => {
    if (restored) toast.success(`Brought back what you were typing: ${label}`);
  }, [restored, label]);
  useEffect(() => {
    if (!active) void discardDraft(key);
  }, [active, key]);

  return restored;
}

/**
 * Open state and form state for a dialog, kept safe across a lock: replaces
 * `useState(false)` + `useState(() => initial())`. After unlocking, the dialog reopens with what
 * was typed. Only a form that differs from how it opened counts as worth keeping.
 */
export function useDraftDialog<T extends object>(
  key: string,
  label: string,
  initial: () => T,
): {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  draft: T;
  setDraft: React.Dispatch<React.SetStateAction<T>>;
} {
  const [pristine] = useState(initial);
  const [draft, setDraft] = useState<T>(pristine);
  const [open, setOpen] = useState(false);
  const [baseline, setBaseline] = useState(() => JSON.stringify(pristine));
  const [wasOpen, setWasOpen] = useState(false);
  const serialized = JSON.stringify(draft);
  // The form as it was when the dialog opened (the caller resets it in onOpenChange).
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setBaseline(serialized);
  }
  const restored = useLockDraft(key, label, draft, open && serialized !== baseline);
  const [applied, setApplied] = useState(false);
  if (restored && !applied) {
    setApplied(true);
    setDraft({ ...pristine, ...restored });
    setOpen(true);
    setWasOpen(true);
    setBaseline(JSON.stringify(pristine));
  }
  return { open, setOpen, draft, setDraft };
}
