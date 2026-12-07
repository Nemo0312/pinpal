import { Button } from '@/components/ui/button';
import { selectSettings, useAppStore } from '@/store';
import { endTour, startTour, useTourStep } from './tourStore';

/** Offers the tour once, on Today, until it's taken or turned down. */
export function TourInvite(): React.JSX.Element | null {
  const done = useAppStore((s) => selectSettings(s).tourDoneAt !== undefined);
  const running = useTourStep() !== null;
  if (done || running) return null;
  return (
    <section
      aria-labelledby="tour-invite"
      className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border p-4"
    >
      <div className="min-w-48 flex-1">
        <h2 id="tour-invite" className="font-medium">
          New here?
        </h2>
        <p className="text-sm text-muted-foreground">A one-minute tour of where things are.</p>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" onClick={() => void endTour()}>
          Not now
        </Button>
        <Button size="sm" onClick={startTour}>
          Take a quick tour
        </Button>
      </div>
    </section>
  );
}
