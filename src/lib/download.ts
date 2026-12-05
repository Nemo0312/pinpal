/** Saves a file through the browser's normal download flow. */
export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Saves text as a file through the browser's normal download flow. */
export function downloadTextFile(
  fileName: string,
  content: string,
  type = 'application/json',
): void {
  downloadBlob(fileName, new Blob([content], { type }));
}
