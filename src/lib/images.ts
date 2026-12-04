// Prepares photos for storage: re-encodes to JPEG at a sensible size. Re-encoding also drops
// the original file's metadata (EXIF), including any GPS location the camera embedded.

export const FULL_MAX_EDGE = 1600;
export const THUMB_MAX_EDGE = 400;
const JPEG_QUALITY = 0.85;

/** Scales width/height down (never up) so the longer edge is at most `maxEdge`. */
export function fitWithin(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function encode(
  bitmap: ImageBitmap,
  maxEdge: number,
): Promise<{ bytes: Uint8Array<ArrayBuffer>; width: number; height: number }> {
  const size = fitWithin(bitmap.width, bitmap.height, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('This browser can’t process images');
  }
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
  );
  if (!blob) {
    throw new Error('Couldn’t process this image');
  }
  return { bytes: new Uint8Array(await blob.arrayBuffer()), ...size };
}

export interface ProcessedImage {
  image: Uint8Array<ArrayBuffer>;
  thumbnail: Uint8Array<ArrayBuffer>;
  width: number;
  height: number;
}

export async function processPhoto(file: Blob): Promise<ProcessedImage> {
  let bitmap: ImageBitmap;
  try {
    // Applies the camera's rotation so portrait photos stay upright.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This file isn’t an image the browser can read');
  }
  try {
    const full = await encode(bitmap, FULL_MAX_EDGE);
    const thumb = await encode(bitmap, THUMB_MAX_EDGE);
    return { image: full.bytes, thumbnail: thumb.bytes, width: full.width, height: full.height };
  } finally {
    bitmap.close();
  }
}
