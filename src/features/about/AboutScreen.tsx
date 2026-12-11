import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PK_REFERENCE } from '@/domain';
import { BRAND } from '@/lib/brand';

const LINK_CLASS = 'underline underline-offset-4 hover:text-foreground';

export function AboutScreen(): React.JSX.Element {
  return (
    <>
      <PageHeader title="About" backTo="/more" />
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{BRAND.name}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-muted-foreground">
            <p>
              A private, offline planner. Your data is encrypted with your passphrase and never
              leaves this browser unless you export it.
            </p>
            <p>Version {import.meta.env.VITE_APP_VERSION ?? 'dev'}</p>
            {BRAND.links.map(({ url, label }) => (
              <p key={url}>
                <a href={url} target="_blank" rel="noreferrer noopener" className={LINK_CLASS}>
                  {label}
                </a>
              </p>
            ))}
          </CardContent>
        </Card>
        {PK_REFERENCE.entries.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Credits</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Pharmacokinetic reference values (half-lives, Tmax, Cmax, bioavailability and their
              sources) come from{' '}
              {PK_REFERENCE.url ? (
                <a
                  href={PK_REFERENCE.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={LINK_CLASS}
                >
                  {PK_REFERENCE.title}
                </a>
              ) : (
                PK_REFERENCE.title
              )}{' '}
              by {PK_REFERENCE.author}.
            </CardContent>
          </Card>
        )}
        {BRAND.license && (
          <Card>
            <CardHeader>
              <CardTitle>License</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm text-muted-foreground">
              <p>{BRAND.license.text}</p>
              {BRAND.license.url && (
                <p>
                  <a
                    href={BRAND.license.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={LINK_CLASS}
                  >
                    Full license text
                  </a>
                </p>
              )}
            </CardContent>
          </Card>
        )}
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
