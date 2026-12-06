import { ChevronLeftIcon } from 'lucide-react';
import { Link } from 'react-router';

export interface PageHeaderProps {
  title: string;
  description?: string;
  /** Shows a back link, e.g. to "/more". */
  backTo?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  backTo,
  actions,
}: PageHeaderProps): React.JSX.Element {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div className="min-w-0">
        {backTo && (
          <Link
            to={backTo}
            className="-my-2 mb-0 inline-flex items-center gap-1 py-2 pr-3 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeftIcon className="size-4" />
            Back
          </Link>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </header>
  );
}
