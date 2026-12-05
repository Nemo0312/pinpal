// Hands a file to the device's share sheet (mail, messages, files), or downloads it and opens an
// email draft where sharing files isn't supported. The app never sends anything itself.
import { downloadBlob } from './download';

export type ShareOutcome = 'shared' | 'cancelled' | 'downloaded';

export interface ShareMessage {
  subject: string;
  body: string;
}

/** A `mailto:` link with only the subject and body; browsers can't attach files to it. */
export function mailtoUrl({ subject, body }: ShareMessage): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function canShareFile(file: File): boolean {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function shareFile(file: File, message: ShareMessage): Promise<ShareOutcome> {
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file], title: message.subject, text: message.body });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') {
        return 'cancelled';
      }
      // Some browsers claim support and then refuse; fall back to download + draft.
    }
  }
  downloadBlob(file.name, file);
  const link = document.createElement('a');
  link.href = mailtoUrl({
    ...message,
    body: `${message.body}\n\nAttach the downloaded file: ${file.name}`,
  });
  link.click();
  return 'downloaded';
}
