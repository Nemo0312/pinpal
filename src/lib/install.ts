// Adding the app to the home screen. Chrome and Edge (Android, desktop) offer an install prompt
// the page can trigger; Safari on iPhone and iPad only has "Add to Home Screen" in its Share
// menu, so there the app shows steps instead.
import { createStore, useStore } from 'zustand';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const store = createStore<{ prompt?: InstallPromptEvent; installed: boolean }>(() => ({
  installed: false,
}));

/** Call once at start-up: the browser fires its event early, before any screen asks. */
export function captureInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    store.setState({ prompt: event as InstallPromptEvent });
  });
  window.addEventListener('appinstalled', () => {
    store.setState({ prompt: undefined, installed: true });
  });
}

/** The browser's own install prompt, when it has offered one. */
export function useInstallPrompt(): InstallPromptEvent | undefined {
  return useStore(store, (s) => s.prompt);
}

export function useJustInstalled(): boolean {
  return useStore(store, (s) => s.installed);
}

export async function runInstallPrompt(prompt: InstallPromptEvent): Promise<boolean> {
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  store.setState({ prompt: undefined, installed: outcome === 'accepted' });
  return outcome === 'accepted';
}

/** Already opened from the home screen (or as an installed app). */
export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export type InstallPlatform = 'iosSafari' | 'iosOther' | 'android' | 'desktop';

export function installPlatform(
  ua = navigator.userAgent,
  touchPoints = navigator.maxTouchPoints,
): InstallPlatform {
  // iPadOS reports itself as a Mac; touch support gives it away.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  if (ios) {
    return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'iosOther' : 'iosSafari';
  }
  return /Android/.test(ua) ? 'android' : 'desktop';
}
