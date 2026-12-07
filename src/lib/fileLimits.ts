// Upper bounds for files people load, so a huge or hostile file can't freeze the tab.
export const MAX_BULK_FILE_BYTES = 5 * 1024 * 1024;
/** Review files can carry photos. */
export const MAX_REVIEW_FILE_BYTES = 150 * 1024 * 1024;
/** Backups carry every photo. */
export const MAX_BACKUP_FILE_BYTES = 1024 * 1024 * 1024;

export function tooLarge(file: Blob, limit: number): string | undefined {
  return file.size > limit
    ? `That file is too large (${Math.round(file.size / 1024 / 1024)} MB; the limit is ${Math.round(limit / 1024 / 1024)} MB).`
    : undefined;
}
