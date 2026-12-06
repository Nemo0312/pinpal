import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { LibraryPicker } from '@/components/LibraryPicker';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  dayTypeSchema,
  scheduleTemplateSchema,
  timeBlockSchema,
  type BlockType,
  type DayType,
  type ScheduleTemplate,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';

const COLORS = [
  { value: '#2563eb', label: 'Blue' },
  { value: '#16a34a', label: 'Green' },
  { value: '#d97706', label: 'Amber' },
  { value: '#dc2626', label: 'Red' },
  { value: '#7c3aed', label: 'Violet' },
  { value: '#64748b', label: 'Slate' },
];

async function createBlockType(name: string): Promise<BlockType> {
  const now = new Date().toISOString();
  return appStore.getState().save('blockTypes', {
    id: crypto.randomUUID(),
    name,
    category: 'other',
    isCustom: true,
    createdAt: now,
    updatedAt: now,
  });
}

function NewDayTypeDialog(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[2]!.value);
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    try {
      await appStore.getState().save(
        'dayTypes',
        dayTypeSchema.parse({
          id: crypto.randomUUID(),
          name: name.trim(),
          color,
          isCustom: true,
          createdAt: now,
          updatedAt: now,
        }),
      );
      toast.success(`Added ${name.trim()}`);
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setName('');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button>New day type</Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>New day type</DialogTitle>
            <DialogDescription>For example “Refeed day” or “Travel day”.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="day-type-name">Name</Label>
            <Input id="day-type-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <Button
                  key={c.value}
                  type="button"
                  size="sm"
                  variant={color === c.value ? 'default' : 'outline'}
                  aria-pressed={color === c.value}
                  onClick={() => setColor(c.value)}
                >
                  <span className="size-3 rounded-full" style={{ backgroundColor: c.value }} />
                  {c.label}
                </Button>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!name.trim()}>
              Add day type
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddBlockDialog({
  dayType,
  template,
  blockTypes,
}: {
  dayType: DayType;
  template: ScheduleTemplate | undefined;
  blockTypes: BlockType[];
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [blockTypeId, setBlockTypeId] = useState<string>();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    try {
      const block = timeBlockSchema.parse({
        id: crypto.randomUUID(),
        blockTypeId,
        start,
        ...(end ? { end } : {}),
        ...(label.trim() ? { label: label.trim() } : {}),
      });
      const next = scheduleTemplateSchema.parse(
        template
          ? { ...template, blocks: [...template.blocks, block], updatedAt: now }
          : {
              id: crypto.randomUUID(),
              name: `${dayType.name} schedule`,
              isCustom: true,
              dayTypeId: dayType.id,
              blocks: [block],
              createdAt: now,
              updatedAt: now,
            },
      );
      await appStore.getState().save('scheduleTemplates', next);
      toast.success('Time block added');
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setBlockTypeId(undefined);
          setStart('');
          setEnd('');
          setLabel('');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Add time block
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>Add to {dayType.name}</DialogTitle>
            <DialogDescription>
              Doses linked to this block show at its time on Today.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label>Block</Label>
            <LibraryPicker
              label="Block"
              options={blockTypes}
              value={blockTypeId}
              onChange={setBlockTypeId}
              onCreateCustom={createBlockType}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="block-start">Starts</Label>
              <Input
                id="block-start"
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="block-end">Ends (optional)</Label>
              <Input
                id="block-end"
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="block-label">Note (optional)</Label>
            <Input
              id="block-label"
              placeholder="e.g. weekdays only"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!blockTypeId || !start}>
              Add
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const NO_MEAL = 'none';

async function setBlockMeal(
  template: ScheduleTemplate,
  blockId: string,
  mealTemplateId: string,
): Promise<void> {
  const blocks = template.blocks.map((b) => {
    if (b.id !== blockId) {
      return b;
    }
    const next = { ...b };
    if (mealTemplateId === NO_MEAL) {
      delete next.mealTemplateId;
    } else {
      next.mealTemplateId = mealTemplateId;
    }
    return next;
  });
  try {
    await appStore
      .getState()
      .save('scheduleTemplates', { ...template, blocks, updatedAt: new Date().toISOString() });
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function removeBlock(template: ScheduleTemplate, blockId: string): Promise<void> {
  try {
    const blocks = template.blocks.filter((b) => b.id !== blockId);
    if (blocks.length === 0) {
      await appStore.getState().remove('scheduleTemplates', template.id);
    } else {
      await appStore
        .getState()
        .save('scheduleTemplates', { ...template, blocks, updatedAt: new Date().toISOString() });
    }
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function setDayTypeArchived(dayType: DayType, archived: boolean): Promise<void> {
  const now = new Date().toISOString();
  const next: DayType = { ...dayType, updatedAt: now };
  if (archived) {
    next.archivedAt = now;
  } else {
    delete next.archivedAt;
  }
  try {
    await appStore.getState().save('dayTypes', next);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

export function ScheduleScreen(): React.JSX.Element {
  const dayTypes = useCollection('dayTypes');
  const blockTypes = useCollection('blockTypes');
  const templates = useCollection('scheduleTemplates');
  const meals = useCollection('mealTemplates').filter((m) => !m.archivedAt);
  const blockName = useMemo(() => new Map(blockTypes.map((b) => [b.id, b.name])), [blockTypes]);
  const sorted = useMemo(
    () =>
      dayTypes.toSorted(
        (a, b) => Number(!!a.archivedAt) - Number(!!b.archivedAt) || a.name.localeCompare(b.name),
      ),
    [dayTypes],
  );

  return (
    <>
      <PageHeader
        title="Day types & timeline"
        description="Each day type has its own timeline of time blocks. Which day is which comes from your plan block's weekly pattern."
        backTo="/more"
        actions={<NewDayTypeDialog />}
      />
      <div className="grid gap-4">
        {sorted.map((dayType) => {
          const template = templates.find((t) => t.dayTypeId === dayType.id && !t.archivedAt);
          const blocks = template?.blocks.toSorted((a, b) => a.start.localeCompare(b.start)) ?? [];
          return (
            <section
              key={dayType.id}
              aria-labelledby={`day-type-${dayType.id}`}
              className="rounded-xl border p-4"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className="size-3 rounded-full"
                  style={{ backgroundColor: dayType.color ?? '#64748b' }}
                />
                <h2 id={`day-type-${dayType.id}`} className="font-medium">
                  {dayType.name}
                </h2>
                {dayType.isCustom && <Badge variant="secondary">Custom</Badge>}
                {dayType.archivedAt && <Badge variant="outline">Archived</Badge>}
                <span className="ml-auto flex gap-2">
                  {!dayType.archivedAt && (
                    <AddBlockDialog dayType={dayType} template={template} blockTypes={blockTypes} />
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void setDayTypeArchived(dayType, !dayType.archivedAt)}
                  >
                    {dayType.archivedAt ? 'Restore' : 'Archive'}
                  </Button>
                </span>
              </div>
              {blocks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No time blocks yet.</p>
              ) : (
                <ul className="divide-y text-sm">
                  {blocks.map((block) => (
                    <li key={block.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                      <span className="w-24 shrink-0 text-muted-foreground tabular-nums">
                        {block.start}
                        {block.end && `–${block.end}`}
                      </span>
                      <span className="min-w-0 flex-1">
                        {blockName.get(block.blockTypeId) ?? 'Unknown block'}
                        {block.label && (
                          <span className="text-muted-foreground"> · {block.label}</span>
                        )}
                        {template && (
                          <CoachNoteBubble
                            className="ml-2 align-middle"
                            targets={[
                              { type: 'timeBlock', templateId: template.id, blockId: block.id },
                            ]}
                          />
                        )}
                      </span>
                      {template && (meals.length > 0 || block.mealTemplateId) && (
                        <Select
                          value={block.mealTemplateId ?? NO_MEAL}
                          onValueChange={(v) => void setBlockMeal(template, block.id, v)}
                        >
                          <SelectTrigger
                            size="sm"
                            className="w-40"
                            aria-label={`Meal at ${block.start}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NO_MEAL}>No meal</SelectItem>
                            {meals.map((m) => (
                              <SelectItem key={m.id} value={m.id}>
                                {m.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => template && void removeBlock(template, block.id)}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
