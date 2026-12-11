import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { BRAND } from '@/lib/brand';
import {
  installPlatform,
  isStandalone,
  runInstallPrompt,
  useInstallPrompt,
  useJustInstalled,
  type InstallPlatform,
} from '@/lib/install';

const STEPS: Record<InstallPlatform, { title: string; steps: string[] }> = {
  iosSafari: {
    title: 'iPhone or iPad, in Safari',
    steps: [
      'Tap the Share button: the square with an arrow pointing up, in the toolbar at the bottom (at the top on iPad).',
      'Scroll down the list and tap “Add to Home Screen”. If you don’t see it, tap “Edit Actions” at the bottom to add it.',
      'Keep “Open as Web App” switched on if it’s shown, then tap “Add”.',
      `Open ${BRAND.shortName} from its new icon on your home screen.`,
    ],
  },
  iosOther: {
    title: 'iPhone or iPad, in Chrome, Firefox or Edge',
    steps: [
      'Tap the Share button next to the address bar (in Chrome, it’s in the address bar; in Firefox, open the menu first).',
      'Tap “Add to Home Screen”, then “Add”.',
      'If it isn’t there, open this page in Safari and follow the Safari steps.',
    ],
  },
  android: {
    title: 'Android, in Chrome',
    steps: [
      'Tap the menu: the three dots at the top right.',
      'Tap “Add to Home screen” or “Install app”, then “Install”.',
      `Open ${BRAND.shortName} from your home screen or app list.`,
    ],
  },
  desktop: {
    title: 'Computer, in Chrome or Edge',
    steps: [
      `Click the install button at the right end of the address bar, or open the browser menu and choose “Install ${BRAND.name}” (in Chrome, under “Cast, save and share”).`,
      'It opens in its own window and appears with your other apps.',
    ],
  },
};

const ORDER: InstallPlatform[] = ['iosSafari', 'iosOther', 'android', 'desktop'];

function Steps({ platform }: { platform: InstallPlatform }): React.JSX.Element {
  const { title, steps } = STEPS[platform];
  return (
    <section aria-label={title} className="grid gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <ol className="list-decimal space-y-1.5 pl-5 text-sm">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </section>
  );
}

/** The steps for adding the app to the home screen, for this device first. */
function InstallGuideDialog({
  platform,
  trigger,
}: {
  platform: InstallPlatform;
  trigger: React.ReactNode;
}): React.JSX.Element {
  const ios = platform === 'iosSafari' || platform === 'iosOther';
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add {BRAND.shortName} to your home screen</DialogTitle>
          <DialogDescription>
            It opens full screen like an app, works offline, and stays one tap away. Nothing is
            downloaded from an app store.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5">
          <Steps platform={platform} />
          {ios && (
            <Alert>
              <AlertTitle>Do this before you start, or bring your data across</AlertTitle>
              <AlertDescription>
                <p>
                  On iPhone and iPad the home-screen app keeps its own storage, separate from
                  Safari. If you already set up a planner here, make a backup first (More, Backup &
                  restore), then choose “Restore from a backup instead” when you open the
                  home-screen app.
                </p>
                <p className="mt-2">
                  It’s worth it: Safari can clear a website’s data after a week without a visit, but
                  not a home-screen app’s.
                </p>
              </AlertDescription>
            </Alert>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground">
              Steps for other devices
            </summary>
            <div className="mt-3 grid gap-4">
              {ORDER.filter((p) => p !== platform).map((p) => (
                <Steps key={p} platform={p} />
              ))}
            </div>
          </details>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * How to put the planner on the home screen: the browser's install prompt where there is one,
 * otherwise steps for this device. Hidden when already opened from the home screen.
 */
export function InstallAppHelp(): React.JSX.Element | null {
  const prompt = useInstallPrompt();
  const installed = useJustInstalled();
  const [standalone] = useState(isStandalone);
  const [platform] = useState(() => installPlatform());

  if (standalone) return null;
  if (installed) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        Installed. Open {BRAND.shortName} from your home screen or app list.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-1">
      {prompt && (
        <Button variant="link" size="sm" onClick={() => void runInstallPrompt(prompt)}>
          Install the app
        </Button>
      )}
      <InstallGuideDialog
        platform={platform}
        trigger={
          <Button variant="link" size="sm">
            {prompt ? 'How it works' : 'Add to your home screen'}
          </Button>
        }
      />
    </div>
  );
}

/**
 * On iPhone and iPad, in the browser: the home-screen app has its own storage, separate from
 * Safari's, so say so before anything is entered (setup) or while data still lives only in
 * Safari (lock screen). Hidden once opened from the home screen, and on other devices.
 */
export function HomeScreenFirstNotice({
  hasPlanner,
}: {
  hasPlanner: boolean;
}): React.JSX.Element | null {
  const [standalone] = useState(isStandalone);
  const [platform] = useState(() => installPlatform());
  if (standalone || (platform !== 'iosSafari' && platform !== 'iosOther')) return null;
  return (
    <Alert className="mb-4">
      <AlertTitle>
        {hasPlanner
          ? 'This planner is stored in this browser only'
          : 'On iPhone or iPad? Add it to your home screen first'}
      </AlertTitle>
      <AlertDescription className="grid gap-2">
        {hasPlanner ? (
          <p>
            The home-screen app keeps its own storage, separate from the browser. To use the app,
            make a backup here (More, Backup &amp; restore), add {BRAND.shortName} to your home
            screen, open it from the icon and choose “Restore from a backup instead”. Safari can
            also clear a website’s data after a week without a visit.
          </p>
        ) : (
          <p>
            Then open it from the icon and set up your planner there. The home-screen app keeps its
            own storage, separate from the browser, so a planner set up here wouldn’t appear in it,
            and Safari can clear a website’s data after a week without a visit.
          </p>
        )}
        <InstallGuideDialog
          platform={platform}
          trigger={
            <Button size="sm" variant="outline" className="justify-self-start">
              Show me how
            </Button>
          }
        />
      </AlertDescription>
    </Alert>
  );
}
