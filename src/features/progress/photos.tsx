import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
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
import { photoSchema, type Photo } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { processPhoto } from '@/lib/images';
import { useToday } from '@/lib/useToday';
import { cn } from '@/lib/utils';
import { appStore } from '@/store';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';
import { releasePhotoUrl, usePhotoUrl } from './photoUrls';

const POSES = ['Front', 'Side', 'Back'];
const ALL = 'all';

function describePhoto(photo: Photo): string {
  return [photo.pose, format(parseISO(photo.takenOn), 'd MMM yyyy')].filter(Boolean).join(', ');
}

export function AddPhotosDialog(): React.JSX.Element {
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [date, setDate] = useState(today);
  const [pose, setPose] = useState('');
  const [progress, setProgress] = useState<string>();
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(undefined);
    let saved = 0;
    try {
      for (const [index, file] of files.entries()) {
        setProgress(`Encrypting ${index + 1} of ${files.length}…`);
        const processed = await processPhoto(file);
        const photo = photoSchema.parse({
          id: crypto.randomUUID(),
          takenOn: date,
          ...(pose.trim() ? { pose: pose.trim() } : {}),
          blobId: crypto.randomUUID(),
          thumbBlobId: crypto.randomUUID(),
          mimeType: 'image/jpeg',
          width: processed.width,
          height: processed.height,
          createdAt: new Date().toISOString(),
        });
        await appStore.getState().savePhoto(photo, processed.image, processed.thumbnail);
        saved++;
      }
      toast.success(saved === 1 ? 'Photo added' : `${saved} photos added`);
      setOpen(false);
    } catch (e) {
      setError(`${saved > 0 ? `${saved} saved, then: ` : ''}${errorMessage(e)}`);
    } finally {
      setProgress(undefined);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setFiles([]);
          setDate(today);
          setPose('');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">Add photos</Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>Add progress photos</DialogTitle>
            <DialogDescription>
              Photos are resized, re-saved and encrypted. Re-saving also removes hidden details from
              the original file, such as the location it was taken.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="photo-files">Photos</Label>
            <Input
              id="photo-files"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles([...(e.target.files ?? [])])}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="photo-date">Date</Label>
              <Input
                id="photo-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="photo-pose">Pose (optional)</Label>
              <Input
                id="photo-pose"
                list="photo-poses"
                placeholder="Front, Side, Back…"
                value={pose}
                onChange={(e) => setPose(e.target.value)}
              />
              <datalist id="photo-poses">
                {POSES.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
          </div>
          {progress && <p className="text-sm text-muted-foreground">{progress}</p>}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={files.length === 0 || !date || progress !== undefined}>
              {files.length > 1 ? `Add ${files.length} photos` : 'Add photo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PhotoImage({
  photo,
  full = false,
  className,
}: {
  photo: Photo;
  full?: boolean;
  className?: string;
}): React.JSX.Element {
  const blobId = full ? photo.blobId : (photo.thumbBlobId ?? photo.blobId);
  const url = usePhotoUrl(blobId, photo.mimeType);
  return url ? (
    <img src={url} alt={describePhoto(photo)} className={className} />
  ) : (
    <div className={cn('animate-pulse bg-muted', className)} aria-label="Decrypting photo" />
  );
}

function PhotoViewer({ photo }: { photo: Photo }): React.JSX.Element {
  async function remove(): Promise<void> {
    try {
      await appStore.getState().deletePhoto(photo.id);
      releasePhotoUrl(photo.blobId);
      if (photo.thumbBlobId) {
        releasePhotoUrl(photo.thumbBlobId);
      }
      toast.success('Photo deleted');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="overflow-hidden rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          aria-label={`Open photo: ${describePhoto(photo)}`}
        >
          <PhotoImage photo={photo} className="aspect-[3/4] w-full object-cover" />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{describePhoto(photo)}</DialogTitle>
        </DialogHeader>
        <PhotoImage photo={photo} full className="max-h-[70dvh] w-full rounded-lg object-contain" />
        <DialogFooter>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="text-destructive">
                Delete photo
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
                <AlertDialogDescription>
                  It is removed from this device. Backups made earlier still contain it.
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PhotoGallery({ photos }: { photos: readonly Photo[] }): React.JSX.Element {
  const byDate = useMemo(() => {
    const groups = new Map<string, Photo[]>();
    for (const p of photos.toSorted((a, b) => (a.pose ?? '').localeCompare(b.pose ?? ''))) {
      groups.set(p.takenOn, [...(groups.get(p.takenOn) ?? []), p]);
    }
    return [...groups.entries()].toSorted(([a], [b]) => b.localeCompare(a));
  }, [photos]);

  return (
    <div className="grid gap-4">
      {byDate.map(([date, group]) => (
        <div key={date} className="grid gap-2">
          <h3 className="text-sm text-muted-foreground">
            {format(parseISO(date), 'EEEE d MMM yyyy')}
          </h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {group.map((photo) => (
              <div key={photo.id} className="relative">
                <PhotoViewer photo={photo} />
                <CoachNoteBubble
                  className="absolute top-1 left-1 bg-background"
                  targets={[{ type: 'photo', id: photo.id }]}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ComparePane({
  label,
  dates,
  date,
  onDate,
  photo,
}: {
  label: string;
  dates: string[];
  date: string | undefined;
  onDate: (date: string) => void;
  photo: Photo | undefined;
}): React.JSX.Element {
  return (
    <div className="grid content-start gap-2">
      <Select value={date ?? ''} onValueChange={onDate}>
        <SelectTrigger aria-label={label} className="w-full">
          <SelectValue placeholder="Choose a date" />
        </SelectTrigger>
        <SelectContent>
          {dates.map((d) => (
            <SelectItem key={d} value={d}>
              {format(parseISO(d), 'd MMM yyyy')}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {photo ? (
        <PhotoImage photo={photo} full className="aspect-[3/4] w-full rounded-lg object-cover" />
      ) : (
        <div className="flex aspect-[3/4] items-center justify-center rounded-lg border border-dashed p-2 text-center text-xs text-muted-foreground">
          No photo for this date and pose
        </div>
      )}
    </div>
  );
}

export function CompareDialog({ photos }: { photos: readonly Photo[] }): React.JSX.Element {
  const poses = useMemo(
    () => [...new Set(photos.flatMap((p) => (p.pose ? [p.pose] : [])))].toSorted(),
    [photos],
  );
  const [pose, setPose] = useState<string>(ALL);
  const matching = photos.filter((p) => pose === ALL || p.pose === pose);
  const dates = [...new Set(matching.map((p) => p.takenOn))].toSorted();
  const [before, setBefore] = useState<string>();
  const [after, setAfter] = useState<string>();
  const beforeDate = before ?? dates[0];
  const afterDate = after ?? dates.at(-1);
  const pick = (date: string | undefined): Photo | undefined =>
    matching.find((p) => p.takenOn === date);

  return (
    <Dialog
      onOpenChange={(next) => {
        if (next) {
          setBefore(undefined);
          setAfter(undefined);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" disabled={new Set(photos.map((p) => p.takenOn)).size < 2}>
          Compare
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Compare photos</DialogTitle>
          <DialogDescription>Pick two dates to see them side by side.</DialogDescription>
        </DialogHeader>
        {poses.length > 0 && (
          <div className="flex items-center gap-3">
            <Label htmlFor="compare-pose">Pose</Label>
            <Select
              value={pose}
              onValueChange={(v) => {
                setPose(v);
                setBefore(undefined);
                setAfter(undefined);
              }}
            >
              <SelectTrigger id="compare-pose" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Any pose</SelectItem>
                {poses.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <ComparePane
            label="Before date"
            dates={dates}
            date={beforeDate}
            onDate={setBefore}
            photo={pick(beforeDate)}
          />
          <ComparePane
            label="After date"
            dates={dates}
            date={afterDate}
            onDate={setAfter}
            photo={pick(afterDate)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
