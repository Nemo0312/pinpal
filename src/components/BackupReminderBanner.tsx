import { Link } from 'react-router';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { backupReminder } from '@/lib/backupReminder';
import { useNow } from '@/lib/useToday';
import { selectSettings, useAppStore } from '@/store';

export function BackupReminderBanner(): React.JSX.Element | null {
  const lastBackupAt = useAppStore((s) => selectSettings(s).lastBackupAt);
  // Made-up sample data doesn't need backing up.
  const sample = useAppStore((s) => selectSettings(s).sampleData === true);
  const reminder = backupReminder(lastBackupAt, useNow());
  if (reminder.kind === 'ok' || sample) {
    return null;
  }
  return (
    <Alert className="mb-6">
      <AlertTitle>
        {reminder.kind === 'never'
          ? 'You haven’t made a backup yet'
          : `Your last backup was ${reminder.days} days ago`}
      </AlertTitle>
      <AlertDescription>
        <p>Your data only lives in this browser. A backup file is the only way to recover it.</p>
        <Button asChild size="sm" className="mt-2">
          <Link to="/more/backup">Back up now</Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}
