import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SOURCE_CODE_URL } from '@/lib/links';

export const STEROIDPLOTTER_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1Hrbw5eXb8bw1YfZZmBHHS3IY_j95V5DJsc6-piO__Ns';

export function AboutScreen(): React.JSX.Element {
  return (
    <>
      <PageHeader title="About" backTo="/more" />
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>RowSpam&apos;s Planner</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-muted-foreground">
            <p>
              A private, offline planner. Your data is encrypted with your passphrase and never
              leaves this browser unless you export it.
            </p>
            <p>Version {import.meta.env.VITE_APP_VERSION ?? 'dev'}</p>
            <p>
              Source code, releases and issue reports:{' '}
              <a
                href={SOURCE_CODE_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="underline underline-offset-4 hover:text-foreground"
              >
                GitHub
              </a>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Credits</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Pharmacokinetic reference values (half-lives, Tmax, Cmax, bioavailability and their
            sources) come from the{' '}
            <a
              href={STEROIDPLOTTER_SHEET_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="underline underline-offset-4 hover:text-foreground"
            >
              SteroidPlotter Data
            </a>{' '}
            sheet by gregbarnhurst (SteroidPlotter).
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>License</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Free for personal and other non-commercial use under the{' '}
            <a
              href="https://polyformproject.org/licenses/noncommercial/1.0.0"
              target="_blank"
              rel="noreferrer noopener"
              className="underline underline-offset-4 hover:text-foreground"
            >
              PolyForm Noncommercial License 1.0.0
            </a>
            . Commercial use needs the author’s permission. Copyright 2026 Nima Najafian.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Disclaimer</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            This is a personal tracking tool. It records what you enter and shows your data; it does
            not give medical advice. Estimates are estimates. Talk to a healthcare professional for
            medical guidance.
          </CardContent>
        </Card>
      </div>
    </>
  );
}
