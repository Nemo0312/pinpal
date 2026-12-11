// The welcome tour: one short step per part of the app. Each step opens its screen and, when it
// has a target, outlines the element marked with that data-tour value.
import { BRAND } from '@/lib/brand';

export interface TourStep {
  id: string;
  route: string;
  /** A `data-tour` value to outline; none for steps that only talk. */
  target?: string;
  title: string;
  body: string;
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'welcome',
    route: '/',
    title: `Welcome to ${BRAND.name}`,
    body: 'A quick look around, about a minute. Everything you enter stays on this device, encrypted with your passphrase.',
  },
  {
    id: 'today',
    route: '/',
    target: 'nav-today',
    title: 'Today',
    body: 'Your day at a glance: doses that are due, meals on your timeline, and sleep and energy. Tap a dose or meal to log it.',
  },
  {
    id: 'week',
    route: '/week',
    target: 'nav-week',
    title: 'Week',
    body: 'What’s planned for each day. Change a single day, copy the week forward, read the review of how it went, or export it.',
  },
  {
    id: 'protocol',
    route: '/protocol',
    target: 'nav-protocol',
    title: 'Protocol',
    body: 'Compounds, medications and supplements, with their schedules and stock. The app works out volumes from strength; it never suggests amounts.',
  },
  {
    id: 'training',
    route: '/training',
    target: 'nav-training',
    title: 'Training',
    body: 'Build workouts, plan the week, log sets as you go, and see records and history for every exercise.',
  },
  {
    id: 'nutrition',
    route: '/nutrition',
    target: 'nav-nutrition',
    title: 'Nutrition',
    body: 'Foods, meals and daily targets. Grocery lists and prep sessions are worked out from the meals on your timeline.',
  },
  {
    id: 'progress',
    route: '/progress',
    target: 'nav-progress',
    title: 'Progress',
    body: 'Check-ins, progress photos, lab results and trends over time. Photos are encrypted like everything else.',
  },
  {
    id: 'backup',
    route: '/more',
    target: 'backup',
    title: 'Back up',
    body: 'Your data lives only on this device, so make backups. They’re encrypted with your passphrase, and can be saved automatically whenever the app locks.',
  },
  {
    id: 'lock',
    route: '/more',
    target: 'lock',
    title: 'Lock',
    body: 'Lock when you’re done. The app also locks itself after a few minutes, and keeps anything half-typed for when you’re back.',
  },
  {
    id: 'done',
    route: '/',
    title: 'You’re set',
    body: 'Start with an item under Protocol or a workout under Training. Help and this tour are under More whenever you want them.',
  },
];
