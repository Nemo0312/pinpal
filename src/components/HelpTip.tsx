import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

/**
 * A short explanation behind a text link. Opens on hover with a mouse, and on tap or click
 * everywhere (hover doesn't exist on phones).
 */
export function HelpTip({
  label,
  title,
  children,
}: {
  /** The link text, e.g. "How dosing works". */
  label: string;
  title?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A short delay lets the pointer travel from the link into the bubble without closing it.
  function hover(next: boolean, event: React.PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(closeTimer.current);
    if (next) setOpen(true);
    else closeTimer.current = setTimeout(() => setOpen(false), 150);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto px-0 text-xs text-muted-foreground"
          onPointerEnter={(e) => hover(true, e)}
          onPointerLeave={(e) => hover(false, e)}
        >
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 text-sm"
        align="end"
        onPointerEnter={(e) => hover(true, e)}
        onPointerLeave={(e) => hover(false, e)}
      >
        {title && <p className="mb-2 font-medium">{title}</p>}
        <div className="grid gap-2 text-muted-foreground">{children}</div>
      </PopoverContent>
    </Popover>
  );
}
