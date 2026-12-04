import { useState } from 'react';
import { toast } from 'sonner';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PlanBlock } from '@/domain';
import { orderedWeekdays, WEEKDAY_LONG } from '@/features/protocol/format';
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';

type Pattern = NonNullable<PlanBlock['weekPattern']>;
type WeekdayKey = keyof Pattern;
const NONE = 'none';

export function WeekPatternDialog({ block }: { block: PlanBlock }): React.JSX.Element {
  const weekStartsOn = useAppStore((s) => selectSettings(s).weekStartsOn);
  const dayTypes = useCollection('dayTypes').filter((d) => !d.archivedAt);
  const [open, setOpen] = useState(false);
  const [pattern, setPattern] = useState<Pattern>(block.weekPattern ?? {});

  async function save(): Promise<void> {
    try {
      await appStore.getState().save('planBlocks', {
        ...block,
        weekPattern: pattern,
        updatedAt: new Date().toISOString(),
      });
      toast.success('Weekly pattern saved');
      setOpen(false);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setPattern(block.weekPattern ?? {});
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Weekly pattern
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Weekly pattern for “{block.name}”</DialogTitle>
          <DialogDescription>
            The usual day type for each weekday. You can still change a single day from Today.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {orderedWeekdays(weekStartsOn).map((day) => {
            const key = String(day) as WeekdayKey;
            return (
              <div key={day} className="flex items-center justify-between gap-4">
                <Label htmlFor={`pattern-${day}`}>{WEEKDAY_LONG[day]}</Label>
                <Select
                  value={pattern[key] ?? NONE}
                  onValueChange={(v) =>
                    setPattern((p) => {
                      const next = { ...p };
                      if (v === NONE) {
                        delete next[key];
                      } else {
                        next[key] = v;
                      }
                      return next;
                    })
                  }
                >
                  <SelectTrigger id={`pattern-${day}`} className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>No day type</SelectItem>
                    {dayTypes.map((dt) => (
                      <SelectItem key={dt.id} value={dt.id}>
                        {dt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button onClick={() => void save()}>Save pattern</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
