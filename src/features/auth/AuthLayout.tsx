// Deliberately neutral: the lock screens never show any plan or protocol details.
export function AuthLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <img src="/favicon.svg" alt="" className="mx-auto mb-3 size-12" />
        <p className="text-lg font-semibold">RowSpam&apos;s Planner</p>
      </div>
      {children}
    </main>
  );
}
