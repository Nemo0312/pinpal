import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { EXPORT_SECTIONS, SECTION_LABELS, type ExportSection } from '@/export/tables';
import { downloadBlob } from '@/lib/download';
import { BRAND } from '@/lib/brand';
import { errorMessage } from '@/lib/errors';
import { shareFile } from '@/lib/share';
import { EXPORT_FORMATS, FORMAT_INFO, makeExportFile, type ExportFormat } from './makeExportFile';

const SECTION_HINTS: Record<ExportSection, string> = {
  plan: 'Plan blocks, days, dose schedules, workouts, week notes',
  logs: 'Doses, workouts, cardio, meals, sleep and energy',
  checkIns: 'Weight, body fat and your check-in fields',
  labs: 'Lab results with the ranges from each report',
  photos: 'Progress photos (images only in PDF and JSON)',
};

const DEFAULT_SECTIONS: ExportSection[] = ['plan', 'logs', 'checkIns', 'labs'];

export interface ExportDialogProps {
  /** Initial range, inclusive. */
  from: string;
  to: string;
  triggerLabel?: string;
}

/** Quick export of a date range in a chosen format, downloaded or handed to the share sheet. */
export function ExportDialog({
  from,
  to,
  triggerLabel = 'Export',
}: ExportDialogProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState({ from, to });
  const [sections, setSections] = useState<Set<ExportSection>>(new Set(DEFAULT_SECTIONS));
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [understood, setUnderstood] = useState(false);
  const [progress, setProgress] = useState<string>();

  const isCalendar = format === 'ics';
  const rangeValid = range.from !== '' && range.to !== '' && range.from <= range.to;
  const ready = rangeValid && understood && (isCalendar || sections.size > 0);
  const withImages = !isCalendar && sections.has('photos') && FORMAT_INFO[format].images;

  function toggle(section: ExportSection, on: boolean): void {
    setSections((s) => {
      const next = new Set(s);
      if (on) next.add(section);
      else next.delete(section);
      return next;
    });
  }

  async function run(action: 'download' | 'share'): Promise<void> {
    setProgress('Preparing…');
    try {
      const ordered = new Set(EXPORT_SECTIONS.filter((s) => sections.has(s)));
      const file = await makeExportFile({
        format,
        sections: ordered,
        from: range.from,
        to: range.to,
        onProgress: setProgress,
      });
      if (action === 'download') {
        downloadBlob(file.name, file);
        toast.success('Export downloaded');
      } else {
        const outcome = await shareFile(file, {
          subject: `${BRAND.name} export`,
          body: `Export for ${range.from} to ${range.to}.`,
        });
        if (outcome === 'shared') toast.success('Export shared');
        if (outcome === 'downloaded') {
          toast.success('Export downloaded. Attach it to the email draft that opened.');
        }
      }
      if (action === 'download') setOpen(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setProgress(undefined);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setRange({ from, to });
          setSections(new Set(DEFAULT_SECTIONS));
          setFormat('pdf');
          setUnderstood(false);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Export</DialogTitle>
          <DialogDescription>
            Make a file of your records to keep, open elsewhere or send to someone.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="export-from">From</Label>
              <Input
                id="export-from"
                type="date"
                value={range.from}
                max={range.to || undefined}
                onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="export-to">To</Label>
              <Input
                id="export-to"
                type="date"
                value={range.to}
                min={range.from || undefined}
                onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
              />
            </div>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Format</legend>
            <RadioGroup value={format} onValueChange={(v) => setFormat(v as ExportFormat)}>
              {EXPORT_FORMATS.map((f) => (
                <div key={f} className="flex items-start gap-2">
                  <RadioGroupItem id={`format-${f}`} value={f} className="mt-0.5" />
                  <Label htmlFor={`format-${f}`} className="grid gap-0.5 font-normal">
                    <span className="font-medium">{FORMAT_INFO[f].label}</span>
                    <span className="text-muted-foreground">{FORMAT_INFO[f].hint}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </fieldset>

          {!isCalendar && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Sections</legend>
              {EXPORT_SECTIONS.map((s) => (
                <div key={s} className="flex items-start gap-2">
                  <Checkbox
                    id={`section-${s}`}
                    className="mt-0.5"
                    checked={sections.has(s)}
                    onCheckedChange={(v) => toggle(s, v === true)}
                  />
                  <Label htmlFor={`section-${s}`} className="grid gap-0.5 font-normal">
                    <span className="font-medium">{SECTION_LABELS[s]}</span>
                    <span className="text-muted-foreground">{SECTION_HINTS[s]}</span>
                  </Label>
                </div>
              ))}
            </fieldset>
          )}

          <Alert>
            <AlertTitle>This file is not encrypted</AlertTitle>
            <AlertDescription>
              {isCalendar
                ? 'The calendar only has neutral reminder titles and times, but anyone who gets it can see when they are.'
                : `Anyone who gets it can read everything in it${
                    withImages ? ', including the photos' : ''
                  }. Your encrypted backup is separate and unaffected.`}
            </AlertDescription>
          </Alert>
          <div className="flex items-start gap-2">
            <Checkbox
              id="export-understood"
              className="mt-0.5"
              checked={understood}
              onCheckedChange={(v) => setUnderstood(v === true)}
            />
            <Label htmlFor="export-understood" className="font-normal">
              I understand this file isn’t protected by my passphrase
            </Label>
          </div>
          {!rangeValid && (
            <p className="text-sm text-destructive">Pick a start date on or before the end date.</p>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            disabled={!ready || progress !== undefined}
            onClick={() => void run('share')}
          >
            Email or share
          </Button>
          <Button disabled={!ready || progress !== undefined} onClick={() => void run('download')}>
            {progress ?? 'Download'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
