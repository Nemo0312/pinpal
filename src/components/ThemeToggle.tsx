import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

/**
 * One-tap switch between light and dark, labelled with the mode it switches to. Picking a mode
 * here stops following the device; Settings → Appearance can switch that back on.
 */
export function ThemeToggle({ className }: { className?: string }): React.JSX.Element {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === 'dark';
  return (
    <Button
      variant="ghost"
      size="sm"
      className={className}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      {dark ? 'Light mode' : 'Dark mode'}
    </Button>
  );
}
