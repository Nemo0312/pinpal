import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { endTour, moveTour, useTourStep } from './tourStore';
import { TOUR_STEPS } from './tourSteps';

interface Box {
  target: string;
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Finds the step's target and keeps its outline in place while the page moves. */
function useTargetBox(target: string | undefined, route: string): Box | undefined {
  const { pathname } = useLocation();
  const [box, setBox] = useState<Box>();
  useEffect(() => {
    if (!target || pathname !== route) return;
    let frame = 0;
    let scrolled = false;
    const measure = (): void => {
      // The nav has a copy for phones and one for wide screens; use the one that's showing.
      const element = [...document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)].find(
        (el) => el.getClientRects().length > 0,
      );
      if (element) {
        if (!scrolled) {
          element.scrollIntoView({ block: 'nearest' });
          scrolled = true;
        }
        const r = element.getBoundingClientRect();
        setBox((old) =>
          old?.target === target &&
          old.top === r.top &&
          old.left === r.left &&
          old.width === r.width
            ? old
            : { target, top: r.top, left: r.left, width: r.width, height: r.height },
        );
      }
      frame = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(frame);
  }, [target, route, pathname]);
  // Only an outline measured for this step's target, on its screen.
  return target && pathname === route && box?.target === target ? box : undefined;
}

/** The welcome tour: a card with the step's text and an outline around what it's about. */
export function TourOverlay(): React.JSX.Element | null {
  const stepIndex = useTourStep();
  const step = stepIndex === null ? undefined : TOUR_STEPS[stepIndex];
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const box = useTargetBox(step?.target, step?.route ?? '');
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (step && pathname !== step.route) void navigate(step.route);
  }, [step, pathname, navigate]);

  useEffect(() => {
    if (!step) return;
    cardRef.current?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') void endTour();
      if (e.key === 'ArrowRight') moveTour(1);
      if (e.key === 'ArrowLeft') moveTour(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  if (!step || stepIndex === null) return null;
  const last = stepIndex === TOUR_STEPS.length - 1;
  const pad = 4;

  return (
    <>
      {box && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 rounded-lg border-2 border-primary shadow-[0_0_0_4px_var(--background)] transition-all duration-200"
          style={{
            top: box.top - pad,
            left: box.left - pad,
            width: box.width + pad * 2,
            height: box.height + pad * 2,
          }}
        />
      )}
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 mx-auto grid max-w-md gap-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg outline-none md:inset-x-auto md:right-6 md:bottom-6 md:w-96"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="tour-title" className="font-medium">
            {step.title}
          </h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {stepIndex + 1} of {TOUR_STEPS.length}
          </span>
        </div>
        <p id="tour-body" className="text-sm text-muted-foreground">
          {step.body}
        </p>
        <div className="flex items-center gap-2">
          {!last && (
            <Button variant="ghost" size="sm" className="mr-auto" onClick={() => void endTour()}>
              Skip tour
            </Button>
          )}
          {stepIndex > 0 && (
            <Button
              variant="outline"
              size="sm"
              className={last ? 'mr-auto' : ''}
              onClick={() => moveTour(-1)}
            >
              Back
            </Button>
          )}
          <Button size="sm" onClick={() => moveTour(1)}>
            {last ? 'Finish' : 'Next'}
          </Button>
        </div>
      </div>
    </>
  );
}
