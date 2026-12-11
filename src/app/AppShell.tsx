import { NavLink, Outlet, useMatch } from 'react-router';
import { ClockDate } from '@/components/ClockDate';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { useAutoLock } from '@/features/auth/useAutoLock';
import { cn } from '@/lib/utils';
import { lockApp } from '@/features/lock/lockApp';
import { TourOverlay } from '@/features/tour/TourOverlay';

const NAV_ITEMS = [
  { to: '/', label: 'Today' },
  { to: '/week', label: 'Week' },
  { to: '/protocol', label: 'Protocol' },
  { to: '/training', label: 'Training' },
  { to: '/nutrition', label: 'Nutrition' },
  { to: '/progress', label: 'Progress' },
  { to: '/more', label: 'More' },
] as const;

export function AppShell(): React.JSX.Element {
  useAutoLock();
  // The dashboard grid uses the extra width of a large screen; reading screens stay narrower.
  const wide = useMatch('/dashboard') !== null;

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:static md:w-56 md:shrink-0 md:border-t-0 md:border-r md:pb-0"
      >
        <div className="hidden items-center gap-2 px-4 py-5 md:flex">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-7" />
          <span className="font-semibold">RowSpam&apos;s Planner</span>
        </div>
        <ul className="grid grid-cols-7 md:flex md:flex-col md:gap-1 md:px-2">
          {NAV_ITEMS.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                data-tour={`nav-${label.toLowerCase()}`}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-center px-1 py-3.5 text-[11px] font-medium text-muted-foreground transition-colors md:justify-start md:rounded-md md:px-3 md:py-2 md:text-sm',
                    'hover:text-foreground md:hover:bg-accent',
                    isActive &&
                      'text-foreground shadow-[inset_0_2px_0_0_currentColor] md:bg-accent md:shadow-none',
                  )
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-end gap-1 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-8">
          <ClockDate className="mr-1 self-center text-sm whitespace-nowrap" />
          <ThemeToggle />
          <Button variant="ghost" size="sm" data-tour="lock" onClick={() => void lockApp()}>
            Lock
          </Button>
        </div>
        <main
          className={cn(
            'mx-auto w-full flex-1 px-4 pt-2 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:pb-10',
            wide ? 'max-w-6xl' : 'max-w-3xl',
          )}
        >
          <Outlet />
        </main>
        <TourOverlay />
      </div>
    </div>
  );
}
