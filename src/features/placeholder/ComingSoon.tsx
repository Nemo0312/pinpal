import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent } from '@/components/ui/card';

export interface ComingSoonProps {
  title: string;
  phase: number;
  summary: string;
}

export function ComingSoon({ title, phase, summary }: ComingSoonProps): React.JSX.Element {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <CardContent className="text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Coming in phase {phase}</p>
          <p className="mt-1">{summary}</p>
        </CardContent>
      </Card>
    </>
  );
}
