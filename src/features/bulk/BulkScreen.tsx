import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  EXAMPLE_YAML,
  EXERCISE_FIELDS,
  exampleJson,
  FOOD_FIELDS,
  ITEM_FIELDS,
  MEAL_FIELDS,
  WORKOUT_FIELDS,
  parseBulkText,
  toBulkText,
  type FieldDoc,
} from '@/bulk/format';
import { libraryToBulk, planBulk, type BulkPlan } from '@/bulk/plan';
import { downloadTextFile } from '@/lib/download';
import { errorMessage } from '@/lib/errors';
import { MAX_BULK_FILE_BYTES, tooLarge } from '@/lib/fileLimits';
import { appStore } from '@/store';

const TYPES = [
  { key: 'foods', label: 'Foods' },
  { key: 'meals', label: 'Meals' },
  { key: 'exercises', label: 'Exercises' },
  { key: 'items', label: 'Compounds & supplements' },
  { key: 'workouts', label: 'Workouts' },
] as const;

function FieldTable({ title, fields }: { title: string; fields: FieldDoc[] }): React.JSX.Element {
  return (
    <div className="grid gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <dl className="divide-y rounded-md border text-sm">
        {fields.map((f) => (
          <div key={f.field} className="grid gap-1 px-3 py-2 sm:grid-cols-[13rem_1fr] sm:gap-4">
            <dt>
              <code className="text-xs">{f.field}</code>
              <span className="block text-xs text-muted-foreground">
                {f.type} ·{' '}
                {f.required === 'No' ? 'optional' : `required: ${f.required.toLowerCase()}`}
              </span>
            </dt>
            <dd>{f.description}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Preview({ plan }: { plan: BulkPlan }): React.JSX.Element {
  const names = TYPES.flatMap(({ key, label }) => [
    { label: `New ${label.toLowerCase()}`, list: plan[key].added.map((r) => r.name) },
    { label: `Changed ${label.toLowerCase()}`, list: plan[key].updated.map((r) => r.name) },
  ]).filter((n) => n.list.length > 0);
  return (
    <div className="grid gap-3">
      <table className="text-sm">
        <caption className="sr-only">What the file changes</caption>
        <thead className="text-left text-muted-foreground">
          <tr>
            <th scope="col" className="py-1 font-normal" />
            <th scope="col" className="py-1 text-right font-normal">
              New
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              Changed
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              Unchanged
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              Skipped
            </th>
          </tr>
        </thead>
        <tbody>
          {TYPES.map(({ key, label }) => (
            <tr key={key} className="border-t">
              <th scope="row" className="py-1.5 text-left font-normal">
                {label}
              </th>
              <td className="py-1.5 text-right tabular-nums">{plan[key].added.length}</td>
              <td className="py-1.5 text-right tabular-nums">{plan[key].updated.length}</td>
              <td className="py-1.5 text-right tabular-nums">{plan[key].unchanged}</td>
              <td className="py-1.5 text-right tabular-nums">{plan[key].skipped}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {names.map((n) => (
        <p key={n.label} className="text-sm text-muted-foreground">
          {n.label}: {n.list.join(', ')}
        </p>
      ))}
      {plan.errors.length > 0 && (
        <div role="alert" className="grid gap-1 text-sm">
          <p className="font-medium">
            {plan.errors.length === 1 ? 'One entry is' : `${plan.errors.length} entries are`} left
            out:
          </p>
          <ul className="list-disc pl-5 text-destructive">
            {plan.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Bulk add or edit foods, meals and exercises from a YAML or JSON file, with its format guide. */
export function BulkScreen(): React.JSX.Element {
  const [text, setText] = useState('');
  const [updateExisting, setUpdateExisting] = useState(true);
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [plan, setPlan] = useState<BulkPlan>();
  const [busy, setBusy] = useState(false);
  const [exampleFormat, setExampleFormat] = useState<'yaml' | 'json'>('yaml');

  function reset(): void {
    setPlan(undefined);
    setErrors([]);
  }

  function check(): void {
    const result = parseBulkText(text);
    if (!result.ok) {
      setPlan(undefined);
      setErrors(result.errors);
      return;
    }
    setErrors([]);
    setPlan(
      planBulk(result.file, appStore.getState().data, {
        now: new Date().toISOString(),
        newId: () => crypto.randomUUID(),
        updateExisting,
      }),
    );
  }

  async function apply(): Promise<void> {
    if (!plan) return;
    setBusy(true);
    let saved = 0;
    try {
      const { save } = appStore.getState();
      // Foods first: new meals refer to them.
      for (const f of [...plan.foods.added, ...plan.foods.updated]) {
        await save('foods', f);
        saved++;
      }
      for (const m of [...plan.meals.added, ...plan.meals.updated]) {
        await save('mealTemplates', m);
        saved++;
      }
      // Exercises before workouts, which refer to them.
      for (const e of [...plan.exercises.added, ...plan.exercises.updated]) {
        await save('exercises', e);
        saved++;
      }
      for (const item of [...plan.items.added, ...plan.items.updated]) {
        await save('items', item);
        saved++;
      }
      for (const w of [...plan.workouts.added, ...plan.workouts.updated]) {
        await save('workoutTemplates', w);
        saved++;
      }
      toast.success(`${saved} ${saved === 1 ? 'entry' : 'entries'} saved`);
      setPlan(undefined);
      setText('');
    } catch (e) {
      toast.error(`${saved > 0 ? `${saved} saved, then: ` : ''}${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  }

  function downloadLibrary(format: 'yaml' | 'json'): void {
    const content = toBulkText(libraryToBulk(appStore.getState().data, { onlyCustom }), format);
    downloadTextFile(
      `rowspams-planner-library.${format === 'yaml' ? 'yaml' : 'json'}`,
      content,
      format === 'yaml' ? 'application/yaml' : 'application/json',
    );
  }

  const changes = plan
    ? TYPES.reduce((n, { key }) => n + plan[key].added.length + plan[key].updated.length, 0)
    : 0;
  const example = exampleFormat === 'yaml' ? EXAMPLE_YAML : exampleJson();

  return (
    <>
      <PageHeader
        title="Bulk add & edit"
        description="Add or change many foods, meals, exercises, compounds and supplements, and workouts at once with a YAML or JSON file."
        backTo="/more"
      />
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>1. Get a file to start from</CardTitle>
            <CardDescription>
              Download the example, or your current library to edit it. Open it in any text editor,
              change or add entries, save, and import it below.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadTextFile(
                    'rowspams-planner-example.yaml',
                    EXAMPLE_YAML,
                    'application/yaml',
                  )
                }
              >
                Example (YAML)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadTextFile(
                    'rowspams-planner-example.json',
                    exampleJson(),
                    'application/json',
                  )
                }
              >
                Example (JSON)
              </Button>
            </div>
            <div className="grid gap-2">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => downloadLibrary('yaml')}>
                  My library (YAML)
                </Button>
                <Button variant="outline" size="sm" onClick={() => downloadLibrary('json')}>
                  My library (JSON)
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="bulk-only-custom"
                  checked={onlyCustom}
                  onCheckedChange={(v) => setOnlyCustom(v === true)}
                />
                <Label htmlFor="bulk-only-custom" className="font-normal">
                  Only entries I added (leave out the built-in foods and exercises)
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Import it</CardTitle>
            <CardDescription>
              Nothing is saved until you check the file and apply the changes. Entries are matched
              by name.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="bulk-file">File</Label>
              <input
                id="bulk-file"
                type="file"
                accept=".yaml,.yml,.json,application/json,application/yaml,text/yaml,text/plain"
                className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  const problem = file && tooLarge(file, MAX_BULK_FILE_BYTES);
                  if (problem) {
                    setErrors([problem]);
                  } else if (file) {
                    void file.text().then((t) => {
                      setText(t);
                      reset();
                    });
                  }
                }}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bulk-text">Or paste it here</Label>
              <Textarea
                id="bulk-text"
                rows={10}
                spellCheck={false}
                className="font-mono text-xs"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  reset();
                }}
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-update"
                checked={updateExisting}
                onCheckedChange={(v) => {
                  setUpdateExisting(v === true);
                  reset();
                }}
              />
              <Label htmlFor="bulk-update" className="font-normal">
                Change entries that already exist (otherwise they are skipped)
              </Label>
            </div>
            <Button
              variant="outline"
              className="justify-self-start"
              disabled={!text.trim()}
              onClick={check}
            >
              Check file
            </Button>
            {errors.length > 0 && (
              <div role="alert" className="grid gap-1 text-sm">
                <p className="font-medium">The file can’t be read yet:</p>
                <ul className="list-disc pl-5 text-destructive">
                  {errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
            {plan && (
              <>
                <Preview plan={plan} />
                <Button
                  className="justify-self-start"
                  disabled={changes === 0 || busy}
                  onClick={() => void apply()}
                >
                  {busy
                    ? 'Saving…'
                    : changes === 0
                      ? 'Nothing to change'
                      : `Apply ${changes} ${changes === 1 ? 'change' : 'changes'}`}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <section aria-labelledby="bulk-format" className="grid gap-4 rounded-xl border p-4">
          <h2 id="bulk-format" className="font-medium">
            File format
          </h2>
          <div className="grid gap-2 text-sm">
            <p>
              A bulk file is YAML or JSON with up to five lists: <code>foods</code>,{' '}
              <code>meals</code>, <code>exercises</code>, <code>items</code> (compounds, medications
              and supplements) and <code>workouts</code>. Any of them can be left out. Start the
              file with <code>version: 1</code>.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Names decide what happens.</strong> If an entry’s name matches one you
                already have (ignoring capitals and extra spaces), it is changed. Otherwise a new
                one is added.
              </li>
              <li>
                <strong>Changing keeps what you leave out.</strong> Only the fields you write are
                changed. <code>per100g</code>, <code>strength</code>, a meal’s <code>items</code>{' '}
                and a workout’s <code>exercises</code> are replaced as a whole.
              </li>
              <li>
                <strong>Meals refer to foods, and workouts to exercises, by name</strong>: ones
                already in the app or ones in the same file. In a workout, a list of exercise names
                means the first is planned and the rest are accepted alternatives.
              </li>
              <li>
                Field names are case-sensitive. A misspelt field is reported, not ignored, so
                nothing is half-imported by mistake.
              </li>
              <li>
                In YAML, indent with spaces (not tabs), and put names containing a colon in quotes,
                for example <code>name: "Shake: post-workout"</code>.
              </li>
              <li>Nothing is deleted by a bulk file. Archive entries in the app instead.</li>
              <li>
                Level estimate settings and dose schedules aren’t part of bulk files; set them up on
                each item.
              </li>
            </ul>
          </div>
          <FieldTable title="foods" fields={FOOD_FIELDS} />
          <FieldTable title="meals" fields={MEAL_FIELDS} />
          <FieldTable title="exercises" fields={EXERCISE_FIELDS} />
          <FieldTable title="items (compounds, medications, supplements)" fields={ITEM_FIELDS} />
          <FieldTable title="workouts" fields={WORKOUT_FIELDS} />
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="flex-1 text-sm font-medium">Example</h3>
              <div role="group" aria-label="Example format" className="flex gap-1">
                {(['yaml', 'json'] as const).map((f) => (
                  <Button
                    key={f}
                    size="sm"
                    variant={exampleFormat === f ? 'secondary' : 'ghost'}
                    aria-pressed={exampleFormat === f}
                    onClick={() => setExampleFormat(f)}
                  >
                    {f.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>
            <pre className="max-h-[70vh] overflow-auto rounded-md bg-muted/50 p-3 text-xs">
              <code>{example}</code>
            </pre>
            <Button
              variant="ghost"
              size="sm"
              className="justify-self-start"
              onClick={() => {
                setText(example);
                reset();
                toast.success('Example copied into the import box');
              }}
            >
              Use this example in the import box
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
