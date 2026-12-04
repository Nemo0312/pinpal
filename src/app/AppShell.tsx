import {
  CalendarCheckIcon,
  DumbbellIcon,
  EllipsisIcon,
  FlaskConicalIcon,
  LockIcon,
  TrendingUpIcon,
  UtensilsIcon,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import { useAutoLock } from '@/features/auth/useAutoLock';
import { cn } from '@/lib/utils';
import { appStore } from '@/store';

const NAV_ITEMS = [
  { to: '/', label: 'Today', icon: CalendarCheckIcon },
  { to: '/protocol', label: 'Protocol', icon: FlaskConicalIcon },
  { to: '/training', label: 'Training', icon: DumbbellIcon },
  { to: '/nutrition', label: 'Nutrition', icon: UtensilsIcon },
  { to: '/progress', label: 'Progress', icon: TrendingUpIcon },
  { to: '/more', label: 'More', icon: EllipsisIcon },
] as const;

export function AppShell(): React.JSX.Element {
  useAutoLock();

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:static md:w-56 md:shrink-0 md:border-t-0 md:border-r md:pb-0"
      >
        <div className="hidden items-center gap-2 px-4 py-5 md:flex">
          <img src="/favicon.svg" alt="" className="size-7" />
          <span className="font-semibold">RowSpam&apos;s Planner</span>
        </div>
        <ul className="grid grid-cols-6 md:flex md:flex-col md:gap-1 md:px-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 px-1 py-2 text-[11px] text-muted-foreground transition-colors md:flex-row md:gap-3 md:rounded-md md:px-3 md:text-sm',
                    'hover:text-foreground md:hover:bg-accent',
                    isActive && 'text-foreground md:bg-accent',
                  )
                }
              >
                <Icon className="size-5 md:size-4" aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-end px-4 pt-3 md:px-8">
          <Button variant="ghost" size="sm" onClick={() => appStore.getState().lock()}>
            <LockIcon />
            Lock
          </Button>
        </div>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-2 pb-28 md:px-8 md:pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
