import { z } from 'zod';
import { WeakPassphraseError, WrongPassphraseError } from '@/crypto/vault';

/** A short, user-facing message for any error thrown by the store or domain. */
export function errorMessage(error: unknown): string {
  if (error instanceof WrongPassphraseError) {
    return 'That passphrase is not right.';
  }
  if (error instanceof WeakPassphraseError) {
    return error.message;
  }
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    if (!issue) {
      return 'Some values are not valid.';
    }
    const field = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
    return `${field}${issue.message}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong.';
}
