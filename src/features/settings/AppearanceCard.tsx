import { useTheme } from 'next-themes';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { THEMES, type ThemeChoice } from '@/lib/theme';

const LABELS: Record<ThemeChoice, string> = {
  system: 'Match this device',
  light: 'Light',
  dark: 'Dark',
};

/** Light, dark, or following the device. Kept on this device, outside the encrypted data. */
export function AppearanceCard(): React.JSX.Element {
  const { theme = 'system', setTheme } = useTheme();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Saved on this device so the lock screen uses it too.</CardDescription>
      </CardHeader>
      <CardContent>
        <fieldset>
          <legend className="sr-only">Theme</legend>
          <RadioGroup value={theme} onValueChange={setTheme} className="flex flex-wrap gap-4">
            {THEMES.map((t) => (
              <div key={t} className="flex items-center gap-2">
                <RadioGroupItem id={`theme-${t}`} value={t} />
                <Label htmlFor={`theme-${t}`} className="font-normal">
                  {LABELS[t]}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </fieldset>
      </CardContent>
    </Card>
  );
}
