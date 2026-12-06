import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MIN_PASSPHRASE_LENGTH } from '@/crypto/vault';
import type { Settings } from '@/domain';
import { errorMessage } from '@/lib/errors';
import {
  getPersistenceStatus,
  requestPersistentStorage,
  type PersistenceStatus,
} from '@/lib/persistentStorage';
import { appStore, selectSettings, useAppStore } from '@/store';
import { AiSettingsCard } from './AiSettingsCard';
import { AppearanceCard } from './AppearanceCard';

const AUTO_LOCK_OPTIONS = [1, 2, 5, 10, 15, 30, 60];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

async function updateSettings(patch: Partial<Settings>): Promise<void> {
  const current = selectSettings(appStore.getState());
  try {
    await appStore
      .getState()
      .save('settings', { ...current, ...patch, updatedAt: new Date().toISOString() });
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

interface SettingSelectProps {
  id: string;
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

function SettingSelect({
  id,
  label,
  value,
  options,
  onChange,
}: SettingSelectProps): React.JSX.Element {
  return (
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ChangePassphraseCard(): React.JSX.Element {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const valid = current.length > 0 && next.length >= MIN_PASSPHRASE_LENGTH && next === confirm;

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await appStore.getState().changePassphrase(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      toast.success('Passphrase changed. Older backups still use the old passphrase.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change passphrase</CardTitle>
        <CardDescription>
          Backups made before the change keep needing the passphrase they were made with.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3" onSubmit={(e) => void submit(e)}>
          <div className="grid gap-2">
            <Label htmlFor="current-passphrase">Current passphrase</Label>
            <Input
              id="current-passphrase"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-passphrase">New passphrase</Label>
            <Input
              id="new-passphrase"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm-new-passphrase">Confirm new passphrase</Label>
            <Input
              id="confirm-new-passphrase"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={!valid || busy} className="justify-self-start">
            {busy ? 'Changing…' : 'Change passphrase'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

const PERSISTENCE_TEXT: Record<PersistenceStatus, string> = {
  persisted: 'This browser has agreed not to clear your data automatically.',
  notPersisted:
    'This browser may clear your data if it runs low on space. Installing the app (Add to Home Screen) usually helps. Keep backups either way.',
  unsupported: 'This browser can’t guarantee your data is kept. Keep regular backups.',
};

function StorageCard(): React.JSX.Element {
  const [status, setStatus] = useState<PersistenceStatus>();

  useEffect(() => {
    void getPersistenceStatus().then(setStatus);
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Storage</CardTitle>
        <CardDescription>{status ? PERSISTENCE_TEXT[status] : 'Checking…'}</CardDescription>
      </CardHeader>
      {status === 'notPersisted' && (
        <CardContent>
          <Button variant="outline" onClick={() => void requestPersistentStorage().then(setStatus)}>
            Ask to keep my data
          </Button>
        </CardContent>
      )}
    </Card>
  );
}

export function SettingsScreen(): React.JSX.Element {
  const settings = useAppStore(selectSettings);

  return (
    <>
      <PageHeader title="Settings" backTo="/more" />
      <div className="grid gap-4">
        <AppearanceCard />
        <Card>
          <CardHeader>
            <CardTitle>Units and calendar</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <SettingSelect
              id="mass-unit"
              label="Body weight and lifts"
              value={settings.massUnit}
              options={[
                { value: 'lb', label: 'Pounds (lb)' },
                { value: 'kg', label: 'Kilograms (kg)' },
              ]}
              onChange={(v) => void updateSettings({ massUnit: v as Settings['massUnit'] })}
            />
            <SettingSelect
              id="food-unit"
              label="Food amounts"
              value={settings.foodMassUnit}
              options={[
                { value: 'g', label: 'Grams (g)' },
                { value: 'oz', label: 'Ounces (oz)' },
              ]}
              onChange={(v) => void updateSettings({ foodMassUnit: v as Settings['foodMassUnit'] })}
            />
            <SettingSelect
              id="week-start"
              label="Week starts on"
              value={String(settings.weekStartsOn)}
              options={WEEKDAYS.map((day, i) => ({ value: String(i), label: day }))}
              onChange={(v) => void updateSettings({ weekStartsOn: Number(v) })}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Security</CardTitle>
          </CardHeader>
          <CardContent>
            <SettingSelect
              id="auto-lock"
              label="Lock after inactivity"
              value={String(settings.autoLockMinutes)}
              options={AUTO_LOCK_OPTIONS.map((m) => ({
                value: String(m),
                label: m === 1 ? '1 minute' : `${m} minutes`,
              }))}
              onChange={(v) => void updateSettings({ autoLockMinutes: Number(v) })}
            />
          </CardContent>
        </Card>
        <ChangePassphraseCard />
        <StorageCard />
        <AiSettingsCard />
      </div>
    </>
  );
}
