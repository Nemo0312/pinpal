import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
  blockProgress,
  endBlockEarly,
  endDate,
  extendBlock,
  MAX_PLAN_WEEKS,
  overlappingBlocks,
  PLAN_LENGTH_PRESETS,
  plannedEndDate,
  type BlockProgress,
  type PlanBlock,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { cn } from '@/lib/utils';
import { appStore, useAppStore } from '@/store';
import { WeekPatternDialog } from './WeekPatternDialog';

function formatDate(iso: string): string {
  return format(parseISO(iso), 'd MMM yyyy');
}

function statusBadge(progress: BlockProgress): React.JSX.Element {
  switch (progress.status) {
    case 'upcoming':
      return <Badge variant="outline">Starts in {progress.startsInDays} d</Badge>;
    case 'active':
      return (
        <Badge>
          Week {progress.week} of {progress.totalWeeks}
        </Badge>
      );
    case 'finished':
      return <Badge variant="secondary">{progress.endedEarly ? 'Ended early' : 'Finished'}</Badge>;
  }
}

async function saveBlock(block: PlanBlock, message: string): Promise<boolean> {
  try {
    await appStore.getState().save('planBlocks', block);
    toast.success(message);
    return true;
  } catch (e) {
    toast.error(errorMessage(e));
    return false;
  }
}

function NewBlockDialog({ blocks }: { blocks: PlanBlock[] }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const today = useToday();
  const [startDate, setStartDate] = useState(today);
  const [weeks, setWeeks] = useState<number>(12);
  const [custom, setCustom] = useState(false);

  const validWeeks = Number.isInteger(weeks) && weeks >= 1 && weeks <= MAX_PLAN_WEEKS;
  // Only while open: after saving, the new block would otherwise "overlap" itself as the
  // dialog animates closed.
  const overlaps =
    open && startDate && validWeeks
      ? overlappingBlocks(blocks, { id: '', startDate, lengthWeeks: weeks, endedOn: undefined })
      : [];
  const canSubmit =
    name.trim().length > 0 && startDate.length > 0 && validWeeks && overlaps.length === 0;

  function reset(): void {
    setName('');
    setStartDate(today);
    setWeeks(12);
    setCustom(false);
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const saved = await saveBlock(
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        startDate,
        lengthWeeks: weeks,
        createdAt: now,
        updatedAt: now,
      },
      'Plan block created',
    );
    if (saved) {
      setOpen(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          reset();
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button>New block</Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>New plan block</DialogTitle>
            <DialogDescription>Choose when it starts and how many weeks it runs.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="block-name">Name</Label>
            <Input
              id="block-name"
              placeholder="e.g. Winter block"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="block-start">Start date</Label>
            <Input
              id="block-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Length</legend>
            <div className="flex flex-wrap gap-2">
              {PLAN_LENGTH_PRESETS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant={!custom && weeks === preset ? 'default' : 'outline'}
                  aria-pressed={!custom && weeks === preset}
                  onClick={() => {
                    setCustom(false);
                    setWeeks(preset);
                  }}
                >
                  {preset} weeks
                </Button>
              ))}
              <Button
                type="button"
                variant={custom ? 'default' : 'outline'}
                aria-pressed={custom}
                onClick={() => setCustom(true)}
              >
                Custom
              </Button>
            </div>
            {custom && (
              <div className="flex items-center gap-2">
                <Input
                  aria-label="Number of weeks"
                  type="number"
                  min={1}
                  max={MAX_PLAN_WEEKS}
                  className="w-24"
                  value={Number.isNaN(weeks) ? '' : weeks}
                  onChange={(e) => setWeeks(e.target.valueAsNumber)}
                />
                <span className="text-sm text-muted-foreground">weeks (1–{MAX_PLAN_WEEKS})</span>
              </div>
            )}
          </fieldset>
          {startDate && validWeeks && (
            <p className="text-sm text-muted-foreground">
              Runs {formatDate(startDate)} –{' '}
              {formatDate(plannedEndDate({ startDate, lengthWeeks: weeks }))}
            </p>
          )}
          {overlaps.length > 0 && (
            <p role="alert" className="text-sm text-destructive">
              Overlaps with “{overlaps[0]!.name}”. End that block early or pick other dates.
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!canSubmit}>
              Create block
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExtendDialog({ block }: { block: PlanBlock }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [weeks, setWeeks] = useState(4);
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    try {
      const extended = extendBlock(block, weeks, new Date().toISOString());
      if (await saveBlock(extended, `Extended to ${extended.lengthWeeks} weeks`)) {
        setOpen(false);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Extend
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>Extend “{block.name}”</DialogTitle>
            <DialogDescription>Currently {block.lengthWeeks} weeks.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input
              aria-label="Weeks to add"
              type="number"
              min={1}
              className="w-24"
              value={Number.isNaN(weeks) ? '' : weeks}
              onChange={(e) => setWeeks(e.target.valueAsNumber)}
            />
            <span className="text-sm text-muted-foreground">more weeks</span>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit">Extend</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EndEarlyDialog({ block }: { block: PlanBlock }): React.JSX.Element {
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(today < block.startDate ? block.startDate : today);
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    try {
      const ended = endBlockEarly(block, on, new Date().toISOString());
      if (await saveBlock(ended, 'Block ended')) {
        setOpen(false);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          End early
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>End “{block.name}” early</DialogTitle>
            <DialogDescription>The chosen day is the block’s last day.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="end-on">Last day</Label>
            <Input
              id="end-on"
              type="date"
              min={block.startDate}
              max={plannedEndDate(block)}
              value={on}
              onChange={(e) => setOn(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit">End block</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteBlockButton({ block }: { block: PlanBlock }): React.JSX.Element {
  async function remove(): Promise<void> {
    try {
      await appStore.getState().remove('planBlocks', block.id);
      toast.success('Block deleted');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive">
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{block.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the block. Your logs are not affected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void remove()}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PlanBlocksScreen(): React.JSX.Element {
  const blockMap = useAppStore((s) => s.data.planBlocks);
  const blocks = useMemo(
    () => Object.values(blockMap).toSorted((a, b) => b.startDate.localeCompare(a.startDate)),
    [blockMap],
  );
  const today = useToday();

  return (
    <>
      <PageHeader
        title="Plan blocks"
        description="A block is the period you plan for. You choose its length."
        backTo="/more"
        actions={<NewBlockDialog blocks={blocks} />}
      />
      {blocks.length === 0 ? (
        <p className="text-sm text-muted-foreground">No blocks yet.</p>
      ) : (
        <ul className="grid gap-3">
          {blocks.map((block) => {
            const progress = blockProgress(block, today);
            return (
              <li key={block.id}>
                <Card className={cn(progress.status === 'finished' && 'opacity-75')}>
                  <CardHeader>
                    <CardTitle>{block.name}</CardTitle>
                    <CardDescription>
                      {formatDate(block.startDate)} – {formatDate(endDate(block))} ·{' '}
                      {block.lengthWeeks} weeks
                    </CardDescription>
                    <CardAction>{statusBadge(progress)}</CardAction>
                  </CardHeader>
                  <CardFooter className="flex-wrap gap-2">
                    {progress.status !== 'finished' && block.endedOn === undefined && (
                      <>
                        <WeekPatternDialog block={block} />
                        <ExtendDialog block={block} />
                        <EndEarlyDialog block={block} />
                      </>
                    )}
                    <DeleteBlockButton block={block} />
                  </CardFooter>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
