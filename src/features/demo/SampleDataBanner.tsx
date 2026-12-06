import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';

/** Shown while the planner holds sample data, with a way to wipe it and start for real. */
export function SampleDataBanner(): React.JSX.Element | null {
  const sample = useAppStore((s) => selectSettings(s).sampleData === true);
  if (!sample) return null;

  async function startFresh(): Promise<void> {
    try {
      await appStore.getState().eraseEverything();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Alert className="mb-6">
      <AlertTitle>You’re looking at sample data</AlertTitle>
      <AlertDescription className="grid gap-3">
        <p>
          Everything here is made up so you can try the planner: a month of logs, a plan block,
          meals, workouts, labs and a coach review.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="justify-self-start">
              Start fresh
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Erase the sample and start fresh?</AlertDialogTitle>
              <AlertDialogDescription>
                This deletes everything in this planner, including anything you added yourself, and
                takes you back to creating a passphrase. It can’t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep exploring</AlertDialogCancel>
              <AlertDialogAction onClick={() => void startFresh()}>
                Erase and start
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </AlertDescription>
    </Alert>
  );
}
