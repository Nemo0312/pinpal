// Saves an ImportPlan through the store, in an order where every reference already exists.
import type { CollectionName, RecordOf } from '@/db/collections';
import { photoSchema, type Photo } from '@/domain';
import type { ProcessedImage } from '@/lib/images';
import type { ImportPlan, SavableCollection } from './build';

export const SAVE_ORDER = [
  'dayTypes',
  'blockTypes',
  'exercises',
  'items',
  'scheduleTemplates',
  'workoutTemplates',
  'regimens',
  'planBlocks',
  'plannedDays',
  'checkIns',
  'weekNotes',
] as const satisfies readonly SavableCollection[];

export const COLLECTION_LABELS: Record<SavableCollection, string> = {
  dayTypes: 'Day types',
  blockTypes: 'Timeline block types',
  exercises: 'Custom exercises',
  items: 'Compounds and supplements',
  scheduleTemplates: 'Timelines',
  workoutTemplates: 'Workouts',
  regimens: 'Dose schedules',
  planBlocks: 'Plan blocks',
  plannedDays: 'Planned days',
  checkIns: 'Check-ins',
  weekNotes: 'Week notes',
};

export interface ImportWriter {
  save<C extends CollectionName>(collection: C, record: RecordOf<C>): Promise<RecordOf<C>>;
  savePhoto(
    photo: Photo,
    image: Uint8Array<ArrayBuffer>,
    thumbnail?: Uint8Array<ArrayBuffer>,
  ): Promise<Photo>;
}

export interface ImportResult {
  saved: number;
  photos: number;
  /** Photos that couldn't be read, by file name. */
  failedPhotos: string[];
}

export async function saveImport(
  plan: ImportPlan,
  writer: ImportWriter,
  options: {
    files: ReadonlyMap<string, File>;
    processPhoto: (file: Blob) => Promise<ProcessedImage>;
    now: string;
    onProgress?: (message: string) => void;
  },
): Promise<ImportResult> {
  const result: ImportResult = { saved: 0, photos: 0, failedPhotos: [] };
  for (const collection of SAVE_ORDER) {
    const records = plan[collection] as Array<RecordOf<typeof collection>>;
    if (records.length > 0) {
      options.onProgress?.(`Saving ${COLLECTION_LABELS[collection].toLowerCase()}…`);
    }
    for (const record of records) {
      await writer.save(collection, record);
      result.saved++;
    }
  }
  for (const [index, entry] of plan.photos.entries()) {
    options.onProgress?.(`Encrypting photo ${index + 1} of ${plan.photos.length}…`);
    const file = options.files.get(entry.path);
    if (!file) {
      result.failedPhotos.push(entry.fileName);
      continue;
    }
    let processed: ProcessedImage;
    try {
      processed = await options.processPhoto(file);
    } catch {
      // Formats the browser can't decode (often HEIC) are reported, not fatal.
      result.failedPhotos.push(entry.fileName);
      continue;
    }
    const photo = photoSchema.parse({
      id: crypto.randomUUID(),
      takenOn: entry.takenOn,
      blobId: crypto.randomUUID(),
      thumbBlobId: crypto.randomUUID(),
      mimeType: 'image/jpeg',
      width: processed.width,
      height: processed.height,
      notes: `Imported: ${entry.fileName}`,
      createdAt: options.now,
    });
    await writer.savePhoto(photo, processed.image, processed.thumbnail);
    result.photos++;
  }
  return result;
}
