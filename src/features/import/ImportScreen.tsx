import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { buildImport, type ImportOptions, type ImportPlan } from '@/import/trainingRepo/build';
import { loadTrainingFolder, type LoadedFolder } from '@/import/trainingRepo/load';
import {
  COLLECTION_LABELS,
  SAVE_ORDER,
  saveImport,
  type ImportResult,
} from '@/import/trainingRepo/save';
import { errorMessage } from '@/lib/errors';
import { processPhoto } from '@/lib/images';
import { appStore, selectSettings } from '@/store';

const DETAIL_OPTIONS: Array<{ value: ImportOptions['detail']; label: string; hint: string }> = [
  {
    value: 'essentials',
    label: 'Essentials',
    hint: 'Compounds and supplements with their schedules, weigh-ins and photos.',
  },
  {
    value: 'full',
    label: 'Full detail',
    hint: 'Also workouts, exercises, day timelines, the day-by-day calendar and each week’s notes.',
  },
];

function weekLabel(week: LoadedFolder['weeks'][number]): string {
  const start = parseISO(week.range.start);
  const end = parseISO(week.range.end);
  return `Week ${week.number} · ${format(start, 'd MMM')} – ${format(end, 'd MMM yyyy')}`;
}

interface Choices {
  from: number;
  to: number;
  detail: ImportOptions['detail'];
  photos: boolean;
}

function planFor(folder: LoadedFolder, choices: Choices): ImportPlan {
  const state = appStore.getState();
  const weeks = folder.weeks.filter((w) => w.number >= choices.from && w.number <= choices.to);
  const plan = buildImport(weeks, state.data, {
    detail: choices.detail,
    massUnit: selectSettings(state).massUnit,
    now: new Date().toISOString(),
    newId: () => crypto.randomUUID(),
  });
  return choices.photos ? plan : { ...plan, photos: [] };
}

/** Imports weeks from the old Markdown training log, after a preview. */
export function ImportScreen(): React.JSX.Element {
  const [folder, setFolder] = useState<LoadedFolder>();
  const [reading, setReading] = useState(false);
  const [choices, setChoices] = useState<Choices>({
    from: 0,
    to: 0,
    detail: 'full',
    photos: true,
  });
  const [preview, setPreview] = useState<ImportPlan>();
  const [progress, setProgress] = useState<string>();
  const [result, setResult] = useState<ImportResult>();

  function choose(next: Partial<Choices>): void {
    setChoices((c) => ({ ...c, ...next }));
    setPreview(undefined);
    setResult(undefined);
  }

  async function pickFolder(files: FileList | null): Promise<void> {
    if (!files || files.length === 0) {
      return;
    }
    setReading(true);
    setPreview(undefined);
    setResult(undefined);
    try {
      const loaded = await loadTrainingFolder(files);
      setFolder(loaded);
      const numbers = loaded.weeks.map((w) => w.number);
      setChoices((c) => ({
        ...c,
        from: numbers[0] ?? 0,
        to: numbers.at(-1) ?? 0,
      }));
      if (loaded.weeks.length === 0) {
        toast.error(
          'No week folders found. Choose the folder that holds week-01, week-02 and so on.',
        );
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setReading(false);
    }
  }

  async function runImport(): Promise<void> {
    if (!folder) {
      return;
    }
    try {
      const plan = planFor(folder, choices);
      const done = await saveImport(plan, appStore.getState(), {
        files: folder.files,
        processPhoto,
        now: new Date().toISOString(),
        onProgress: setProgress,
      });
      setResult(done);
      setPreview(undefined);
      toast.success('Import finished');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setProgress(undefined);
    }
  }

  const weeks = folder?.weeks ?? [];
  const selectedWeeks = weeks.filter((w) => w.number >= choices.from && w.number <= choices.to);
  const counts = preview
    ? SAVE_ORDER.map((c) => ({ label: COLLECTION_LABELS[c], count: preview[c].length })).filter(
        (c) => c.count > 0,
      )
    : [];

  return (
    <>
      <PageHeader
        title="Import training log"
        description="Bring in weeks from the old Markdown log (folders named week-01, week-02 …). Files are read on this device only."
        backTo="/more"
      />
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>1. Choose the folder</CardTitle>
            <CardDescription>
              Pick the log’s top folder. Each week folder’s Markdown pages and its pictures folder
              are read.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Label htmlFor="import-folder">Training log folder</Label>
            <input
              id="import-folder"
              type="file"
              multiple
              ref={(el) => el?.setAttribute('webkitdirectory', '')}
              className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm"
              onChange={(e) => void pickFolder(e.target.files)}
            />
            {reading && <p className="text-sm text-muted-foreground">Reading files…</p>}
            {folder && weeks.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Found {weeks.length} {weeks.length === 1 ? 'week' : 'weeks'}: {weekLabel(weeks[0]!)}{' '}
                to {weekLabel(weeks.at(-1)!)}.
              </p>
            )}
            {folder && folder.skipped.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Skipped (no dated title): {folder.skipped.join(', ')}
              </p>
            )}
          </CardContent>
        </Card>

        {weeks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>2. Pick what to bring in</CardTitle>
              <CardDescription>
                Schedules come from the last week you pick. Anything that already exists by name or
                date is left as it is, so importing twice adds nothing new.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-3 sm:grid-cols-2">
                {(['from', 'to'] as const).map((end) => (
                  <div key={end} className="grid gap-2">
                    <Label htmlFor={`import-${end}`}>{end === 'from' ? 'From' : 'To'}</Label>
                    <Select
                      value={String(choices[end])}
                      onValueChange={(v) => {
                        const n = Number(v);
                        choose(
                          end === 'from'
                            ? { from: n, to: Math.max(n, choices.to) }
                            : { to: n, from: Math.min(n, choices.from) },
                        );
                      }}
                    >
                      <SelectTrigger id={`import-${end}`} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {weeks.map((w) => (
                          <SelectItem key={w.number} value={String(w.number)}>
                            {weekLabel(w)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <fieldset className="grid gap-2">
                <legend className="mb-2 text-sm font-medium">Detail</legend>
                <RadioGroup
                  value={choices.detail}
                  onValueChange={(v) => choose({ detail: v as ImportOptions['detail'] })}
                >
                  {DETAIL_OPTIONS.map((o) => (
                    <div key={o.value} className="flex items-start gap-2">
                      <RadioGroupItem id={`detail-${o.value}`} value={o.value} className="mt-0.5" />
                      <Label htmlFor={`detail-${o.value}`} className="grid gap-0.5 font-normal">
                        <span className="font-medium">{o.label}</span>
                        <span className="text-muted-foreground">{o.hint}</span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </fieldset>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="import-photos"
                  checked={choices.photos}
                  onCheckedChange={(v) => choose({ photos: v === true })}
                />
                <Label htmlFor="import-photos" className="font-normal">
                  Include progress photos ({selectedWeeks.reduce((n, w) => n + w.photos.length, 0)})
                </Label>
              </div>
              <Button
                className="justify-self-start"
                variant="outline"
                onClick={() => {
                  setResult(undefined);
                  setPreview(planFor(folder!, choices));
                }}
              >
                Preview
              </Button>
            </CardContent>
          </Card>
        )}

        {preview && (
          <Card>
            <CardHeader>
              <CardTitle>3. Check and import</CardTitle>
              <CardDescription>
                {selectedWeeks.length} {selectedWeeks.length === 1 ? 'week' : 'weeks'} selected.
                Nothing is saved until you import.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {counts.length === 0 && preview.photos.length === 0 ? (
                <p className="text-sm">Nothing new to add from these weeks.</p>
              ) : (
                <table className="text-sm">
                  <caption className="sr-only">New records</caption>
                  <tbody>
                    {counts.map((c) => (
                      <tr key={c.label} className="border-b last:border-0">
                        <th scope="row" className="py-1.5 text-left font-normal">
                          {c.label}
                        </th>
                        <td className="py-1.5 text-right tabular-nums">{c.count}</td>
                      </tr>
                    ))}
                    {preview.photos.length > 0 && (
                      <tr>
                        <th scope="row" className="py-1.5 text-left font-normal">
                          Photos
                        </th>
                        <td className="py-1.5 text-right tabular-nums">{preview.photos.length}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
              {preview.items.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  New items: {preview.items.map((i) => i.name).join(', ')}
                </p>
              )}
              {preview.exercises.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  Exercises not in the library, added as custom:{' '}
                  {preview.exercises.map((e) => e.name).join(', ')}
                </p>
              )}
              {[...preview.summary, ...preview.warnings].length > 0 && (
                <section aria-labelledby="import-notes" className="grid gap-1">
                  <h3 id="import-notes" className="text-sm font-medium">
                    Notes
                  </h3>
                  <ul className="list-disc pl-5 text-sm text-muted-foreground">
                    {[...preview.summary, ...preview.warnings].map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </section>
              )}
              <Button
                className="justify-self-start"
                disabled={progress !== undefined}
                onClick={() => void runImport()}
              >
                {progress ?? 'Import'}
              </Button>
            </CardContent>
          </Card>
        )}

        {result && (
          <Card role="status">
            <CardHeader>
              <CardTitle>Import finished</CardTitle>
              <CardDescription>
                {result.saved} {result.saved === 1 ? 'record' : 'records'} and {result.photos}{' '}
                {result.photos === 1 ? 'photo' : 'photos'} saved.
              </CardDescription>
            </CardHeader>
            {result.failedPhotos.length > 0 && (
              <CardContent className="text-sm text-muted-foreground">
                These pictures couldn’t be read by the browser and were skipped:{' '}
                {result.failedPhotos.join(', ')}. Convert them to JPEG and add them under Progress.
              </CardContent>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
