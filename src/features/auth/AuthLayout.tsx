import { ThemeToggle } from '@/components/ThemeToggle';
import { BRAND } from '@/lib/brand';
import { InstallAppHelp } from './InstallAppHelp';

// Deliberately neutral: the lock screens never show any plan or protocol details.
export function AuthLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <ThemeToggle className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-4" />
      <div className="mb-6 text-center">
        <img
          src={`${import.meta.env.BASE_URL}favicon.svg`}
          alt=""
          className="mx-auto mb-3 size-12"
        />
        <p className="text-lg font-semibold">{BRAND.name}</p>
        {/* Near the top: on iPhone it's best done before setting up, as storage is separate. */}
        <InstallAppHelp />
      </div>
      {children}
    </main>
  );
}
