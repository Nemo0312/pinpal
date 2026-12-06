import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Settings } from '@/domain';
import { DEFAULT_AI_MODEL } from '@/lib/ai/shoppingAssistant';
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';

async function saveAi(ai: Settings['ai']): Promise<void> {
  const current = selectSettings(appStore.getState());
  const next: Settings = { ...current, updatedAt: new Date().toISOString() };
  if (ai) {
    next.ai = ai;
  } else {
    delete next.ai;
  }
  await appStore.getState().save('settings', next);
}

export function AiSettingsCard(): React.JSX.Element {
  const ai = useAppStore((s) => selectSettings(s).ai);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(ai?.model ?? DEFAULT_AI_MODEL);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    try {
      await saveAi({
        provider: 'anthropic',
        apiKey: apiKey.trim() || ai!.apiKey,
        model: model.trim() || DEFAULT_AI_MODEL,
      });
      setApiKey('');
      toast.success('AI helper saved');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI shopping helper (optional)</CardTitle>
        <CardDescription>
          Uses Claude, with your own Anthropic API key, to turn the week’s grocery totals into a
          store-ready list. Only food names and amounts are sent, and only when you press the button
          and confirm. Nothing else leaves this device. The key is stored encrypted in your vault
          and included in encrypted backups.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3" onSubmit={(e) => void submit(e)}>
          <p className="text-sm">
            {ai ? 'Connected. The key is saved; enter a new one to replace it.' : 'Not connected.'}
          </p>
          <div className="grid gap-2">
            <Label htmlFor="ai-key">Anthropic API key</Label>
            <Input
              id="ai-key"
              type="password"
              autoComplete="off"
              placeholder={ai ? '••••••••' : 'sk-ant-…'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ai-model">Model</Label>
            <Input id="ai-model" value={model} onChange={(e) => setModel(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || (!ai && !apiKey.trim())}>
              {ai ? 'Save' : 'Connect'}
            </Button>
            {ai && (
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  void saveAi(undefined)
                    .then(() => toast.success('AI helper removed'))
                    .catch((e: unknown) => toast.error(errorMessage(e)))
                }
              >
                Remove key
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
