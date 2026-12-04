import {
  CalendarRangeIcon,
  ChevronRightIcon,
  HardDriveDownloadIcon,
  InfoIcon,
  ListChecksIcon,
  SettingsIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import { BackupReminderBanner } from '@/components/BackupReminderBanner';
import { PageHeader } from '@/components/PageHeader';

const LINKS = [
  {
    to: '/more/plans',
    label: 'Plan blocks',
    description: 'Start, extend or end a planning block',
    icon: CalendarRangeIcon,
  },
  {
    to: '/more/tracking-fields',
    label: 'Tracking fields',
    description: 'Your own fields for check-ins and daily logs',
    icon: ListChecksIcon,
  },
  {
    to: '/more/backup',
    label: 'Backup & restore',
    description: 'Encrypted backup files',
    icon: HardDriveDownloadIcon,
  },
  {
    to: '/more/settings',
    label: 'Settings',
    description: 'Units, auto-lock, passphrase, storage',
    icon: SettingsIcon,
  },
  { to: '/more/about', label: 'About', description: 'Credits and disclaimer', icon: InfoIcon },
] as const;

export function MoreScreen(): React.JSX.Element {
  return (
    <>
      <PageHeader title="More" />
      <BackupReminderBanner />
      <ul className="divide-y rounded-xl border">
        {LINKS.map(({ to, label, description, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
              <Icon className="size-5 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{label}</span>
                <span className="block text-sm text-muted-foreground">{description}</span>
              </span>
              <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
