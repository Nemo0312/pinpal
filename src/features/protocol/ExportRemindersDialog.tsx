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
import { buildReminderCalendar, REMINDER_TITLE, scheduleForRange } from '@/domain';
import { brandFileName } from '@/lib/brand';
import { downloadTextFile } from '@/lib/download';
import { useToday } from '@/lib/useToday';
import { usePlanContext } from './usePlanContext';

const WEEK_OPTIONS = [1, 2, 4, 8, 12];

export function ExportRemindersDialog(): React.JSX.Element {
  const context = usePlanContext();
  const today = useToday();
  const [weeks, setWeeks] = useState(4);

  const doses = scheduleForRange(context, today, weeks * 7);
  const timed = new Set(doses.flatMap((d) => (d.time ? [`${d.date} ${d.time}`] : []))).size;
  const untimed = doses.filter((d) => !d.time).length;

  function download(): void {
    const ics = buildReminderCalendar(doses, new Date().toISOString());
    downloadTextFile(brandFileName('reminders.ics'), ics, 'text/calendar');
    toast.success('Calendar file downloaded. Open it to add the reminders.');
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Calendar reminders</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export reminders to your calendar</DialogTitle>
          <DialogDescription>
            Web apps can’t send reminders while closed, so your calendar app does it instead. Every
            event is titled “{REMINDER_TITLE}” with no names or doses, because calendars sync to
            other services and show on lock screens.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="ics-weeks">Cover the next</Label>
          <Select value={String(weeks)} onValueChange={(v) => setWeeks(Number(v))}>
            <SelectTrigger id="ics-weeks" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WEEK_OPTIONS.map((w) => (
                <SelectItem key={w} value={String(w)}>
                  {w === 1 ? '1 week' : `${w} weeks`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground">
          {timed === 0
            ? 'Nothing with a set time is scheduled in this period.'
            : `${timed} reminder${timed === 1 ? '' : 's'}.`}
          {untimed > 0 &&
            ` ${untimed} dose${untimed === 1 ? ' has' : 's have'} no set time and won’t get a reminder.`}{' '}
          Re-export after changing schedules; importing again updates existing events in most
          calendar apps.
        </p>
        <DialogFooter>
          <Button disabled={timed === 0} onClick={download}>
            Download .ics file
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
