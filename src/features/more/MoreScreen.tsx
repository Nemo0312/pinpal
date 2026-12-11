import { Link } from 'react-router';
import { BackupReminderBanner } from '@/components/BackupReminderBanner';
import { PageHeader } from '@/components/PageHeader';
import { REPORT_PROBLEM_URL, SOURCE_CODE_URL } from '@/lib/links';
import { startTour } from '@/features/tour/tourStore';

const LINKS = [
  {
    to: '/dashboard',
    label: 'Dashboard (preview)',
    description: 'Today as a grid of widgets you can arrange and resize',
  },
  {
    to: '/more/plans',
    label: 'Plan blocks',
    description: 'Start, extend or end a planning block',
  },
  {
    to: '/more/schedule',
    label: 'Day types & timeline',
    description: 'Training and rest days, and the time blocks of each',
  },
  {
    to: '/more/tracking-fields',
    label: 'Tracking fields',
    description: 'Your own fields for check-ins and daily logs',
  },
  {
    to: '/more/reviews',
    label: 'Coach reviews',
    description: 'Send your plan for review and go through the response',
  },
  {
    to: '/more/bulk',
    label: 'Bulk add & edit',
    description: 'Foods, meals, exercises, supplements and workouts from a YAML or JSON file',
  },
  {
    to: '/more/import',
    label: 'Import training log',
    description: 'Bring in weeks from the old Markdown log',
  },
  {
    to: '/more/backup',
    label: 'Backup & restore',
    description: 'Encrypted backup files',
  },
  {
    to: '/more/settings',
    label: 'Settings',
    description: 'Units, auto-lock, passphrase, storage',
  },
  { to: '/more/about', label: 'About', description: 'Credits and disclaimer' },
] as const;

export function MoreScreen(): React.JSX.Element {
  return (
    <>
      <PageHeader title="More" />
      <BackupReminderBanner />
      <ul className="divide-y rounded-xl border">
        {LINKS.map(({ to, label, description }) => (
          <li key={to}>
            <Link
              to={to}
              data-tour={to === '/more/backup' ? 'backup' : undefined}
              className="flex items-center gap-3 px-4 py-3 hover:bg-accent"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{label}</span>
                <span className="block text-sm text-muted-foreground">{description}</span>
              </span>
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={startTour}
            className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Take the tour</span>
              <span className="block text-sm text-muted-foreground">
                A one-minute walk through where things are
              </span>
            </span>
          </button>
        </li>
        <li>
          <a
            href={REPORT_PROBLEM_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center gap-3 px-4 py-3 hover:bg-accent"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Report a problem or suggest something</span>
              <span className="block text-sm text-muted-foreground">
                On GitHub, which is public: leave out personal data. Opens in a new tab.
              </span>
            </span>
          </a>
        </li>
        <li>
          <a
            href={SOURCE_CODE_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center gap-3 px-4 py-3 hover:bg-accent"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Source code on GitHub</span>
              <span className="block text-sm text-muted-foreground">
                Releases, the changelog and issue reports. Opens in a new tab.
              </span>
            </span>
          </a>
        </li>
      </ul>
    </>
  );
}
