// Saves the sample data into a freshly created vault, with placeholder progress photos.
import type { CollectionName, RecordOf } from '@/db/collections';
import { localTimeOfDay, photoSchema, toIsoDate } from '@/domain';
import { buildSampleData, type SamplePhoto } from '@/demo/sampleData';
import { processPhoto } from '@/lib/images';
import { appStore, selectSettings } from '@/store';

/** Records are saved so that everything a record points at already exists. */
const ORDER: CollectionName[] = [
  'dayTypes',
  'trackingFields',
  'mealTemplates',
  'scheduleTemplates',
  'workoutTemplates',
  'planBlocks',
  'plannedDays',
  'items',
  'regimens',
  'stocks',
  'doseLogs',
  'mealLogs',
  'workoutLogs',
  'cardioLogs',
  'dailyLogs',
  'checkIns',
  'labEvents',
  'biomarkerResults',
  'weekNotes',
  'coachReviews',
];

/** A plain figure on a grey background, clearly a placeholder. */
async function placeholderPhoto({ pose, takenOn, shade }: SamplePhoto): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const grey = Math.round(200 + shade * 40);
  ctx.fillStyle = `rgb(${grey},${grey},${grey})`;
  ctx.fillRect(0, 0, 600, 800);
  ctx.fillStyle = `rgb(${Math.round(110 - shade * 60)},${Math.round(110 - shade * 60)},${Math.round(120 - shade * 60)})`;
  const width = pose === 'Side' ? 0.55 : 1;
  ctx.beginPath();
  ctx.ellipse(300, 170, 60 * Math.max(width, 0.8), 75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(
    300 - 150 * width * (1 - shade * 0.15),
    260,
    300 * width * (1 - shade * 0.15),
    420,
    60,
  );
  ctx.fill();
  ctx.fillStyle = 'rgb(60,60,60)';
  ctx.font = '28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Sample photo · ${pose} · ${takenOn}`, 300, 760);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No image'))), 'image/png'),
  );
}

export async function loadSampleData(onProgress?: (message: string) => void): Promise<void> {
  const state = appStore.getState();
  const settings = selectSettings(state);
  const now = new Date();
  const { records, photos } = buildSampleData(state.data, {
    today: toIsoDate(now),
    nowTime: localTimeOfDay(now),
    now: now.toISOString(),
    weekStartsOn: settings.weekStartsOn,
    newId: () => crypto.randomUUID(),
  });
  const total = ORDER.reduce((n, c) => n + (records[c]?.length ?? 0), 0);
  let saved = 0;
  for (const collection of ORDER) {
    for (const record of (records[collection] ?? []) as Array<RecordOf<typeof collection>>) {
      await appStore.getState().save(collection, record);
      saved++;
      if (saved % 25 === 0) onProgress?.(`Adding sample data… ${saved} of ${total}`);
    }
  }
  for (const photo of photos) {
    try {
      const processed = await processPhoto(await placeholderPhoto(photo));
      await appStore.getState().savePhoto(
        photoSchema.parse({
          id: crypto.randomUUID(),
          takenOn: photo.takenOn,
          pose: photo.pose,
          blobId: crypto.randomUUID(),
          thumbBlobId: crypto.randomUUID(),
          mimeType: 'image/jpeg',
          width: processed.width,
          height: processed.height,
          notes: 'Sample photo',
          createdAt: now.toISOString(),
        }),
        processed.image,
        processed.thumbnail,
      );
    } catch {
      // Photos are a nice extra; the rest of the sample works without them.
    }
  }
  await appStore.getState().save('settings', {
    ...selectSettings(appStore.getState()),
    sampleData: true,
    updatedAt: new Date().toISOString(),
  });
}
