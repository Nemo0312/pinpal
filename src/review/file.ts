// Review files: a request (the user's records for a coach) and a response (the coach's comments
// and suggestions). Either can be sealed with a share password: PBKDF2-SHA256 → AES-GCM.
import { z } from 'zod';
import {
  base64ToBytes,
  bytesToBase64,
  randomBytes,
  utf8Decode,
  utf8Encode,
} from '@/crypto/encoding';
import {
  blockTypeSchema,
  checkInSchema,
  dayTypeSchema,
  exerciseSchema,
  foodSchema,
  idSchema,
  isoDateSchema,
  isoDateTimeSchema,
  itemSchema,
  mealTemplateSchema,
  photoSchema,
  regimenSchema,
  reviewCommentSchema,
  scheduleTemplateSchema,
  suggestedChangeSchema,
  trackingFieldSchema,
  workoutTemplateSchema,
} from '@/domain';
import { BRAND, brandFileName, brandStorageName } from '@/lib/brand';

export const REVIEW_FORMAT = brandStorageName('review');
export const REVIEW_KDF_ITERATIONS = 600_000;
const AAD = utf8Encode(`${REVIEW_FORMAT}/1`);

const tableSchema = z.object({
  section: z.enum(['plan', 'logs', 'checkIns', 'labs', 'photos']),
  title: z.string().max(200),
  columns: z.array(z.string().max(200)).max(50),
  rows: z.array(z.array(z.string().max(10_000)).max(50)).max(20_000),
});

export const reviewRequestSchema = z.object({
  format: z.literal(REVIEW_FORMAT),
  version: z.literal(1),
  kind: z.literal('request'),
  id: idSchema,
  createdAt: isoDateTimeSchema,
  range: z.object({ from: isoDateSchema, to: isoDateSchema }),
  sections: z.array(tableSchema.shape.section),
  message: z.string().trim().max(5000).optional(),
  /** Readable tables for everything in range, as in the export. */
  tables: z.array(tableSchema),
  /** The records a coach can comment on or suggest edits to, plus the names they refer to. */
  records: z.object({
    regimens: z.array(regimenSchema),
    items: z.array(itemSchema),
    workoutTemplates: z.array(workoutTemplateSchema),
    mealTemplates: z.array(mealTemplateSchema),
    scheduleTemplates: z.array(scheduleTemplateSchema),
    dayTypes: z.array(dayTypeSchema),
    blockTypes: z.array(blockTypeSchema),
    exercises: z.array(exerciseSchema),
    foods: z.array(foodSchema),
    checkIns: z.array(checkInSchema),
    trackingFields: z.array(trackingFieldSchema),
    photos: z.array(photoSchema),
  }),
  images: z.array(
    z.object({
      photoId: idSchema,
      mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      base64: z.string(),
    }),
  ),
});
export type ReviewRequest = z.infer<typeof reviewRequestSchema>;

export const reviewResponseSchema = z.object({
  format: z.literal(REVIEW_FORMAT),
  version: z.literal(1),
  kind: z.literal('response'),
  id: idSchema,
  requestId: idSchema,
  createdAt: isoDateTimeSchema,
  range: z.object({ from: isoDateSchema, to: isoDateSchema }),
  reviewer: z.string().trim().max(80).optional(),
  note: z.string().trim().max(5000).optional(),
  comments: z.array(reviewCommentSchema).max(2000),
  suggestions: z.array(z.object({ id: idSchema, change: suggestedChangeSchema })).max(2000),
});
export type ReviewResponse = z.infer<typeof reviewResponseSchema>;

const sealedSchema = z.object({
  format: z.literal(REVIEW_FORMAT),
  version: z.literal(1),
  kind: z.literal('sealed'),
  kdf: z.object({
    name: z.literal('PBKDF2'),
    hash: z.literal('SHA-256'),
    iterations: z.int().min(100_000).max(10_000_000),
    salt: z.string(),
  }),
  iv: z.string(),
  data: z.string(),
});

export class ReviewFileError extends Error {
  constructor(message = `This isn’t a review file from ${BRAND.name}`) {
    super(message);
    this.name = 'ReviewFileError';
  }
}

export class PasswordNeededError extends Error {
  constructor() {
    super('This review file is protected with a share password');
    this.name = 'PasswordNeededError';
  }
}

export class WrongPasswordError extends Error {
  constructor() {
    super('That share password is not right');
    this.name = 'WrongPasswordError';
  }
}

async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const material = await crypto.subtle.importKey('raw', utf8Encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** The file's text: plain JSON, or sealed with the share password when one is given. */
export async function sealReviewFile(
  payload: ReviewRequest | ReviewResponse,
  password?: string,
  iterations = REVIEW_KDF_ITERATIONS,
): Promise<string> {
  if (!password) {
    return JSON.stringify(payload);
  }
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await keyFor(password, salt, iterations);
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: AAD },
    key,
    utf8Encode(JSON.stringify(payload)),
  );
  return JSON.stringify({
    format: REVIEW_FORMAT,
    version: 1,
    kind: 'sealed',
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: bytesToBase64(salt) },
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(data)),
  } satisfies z.infer<typeof sealedSchema>);
}

export interface OpenedReviewFile {
  payload: ReviewRequest | ReviewResponse;
  /** The password it was sealed with, so a response can be sealed the same way. */
  password?: string;
}

/**
 * Reads a review file. Throws PasswordNeededError when it's sealed and no password was given,
 * WrongPasswordError for a bad password, and ReviewFileError for anything else.
 */
export async function openReviewFile(text: string, password?: string): Promise<OpenedReviewFile> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ReviewFileError();
  }
  const sealed = sealedSchema.safeParse(json);
  if (sealed.success) {
    if (!password) throw new PasswordNeededError();
    const { kdf, iv, data } = sealed.data;
    const key = await keyFor(password, base64ToBytes(kdf.salt), kdf.iterations);
    let plain: ArrayBuffer;
    try {
      plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: base64ToBytes(iv), additionalData: AAD },
        key,
        base64ToBytes(data),
      );
    } catch {
      throw new WrongPasswordError();
    }
    return { payload: parsePayload(JSON.parse(utf8Decode(plain)) as unknown), password };
  }
  return { payload: parsePayload(json) };
}

function parsePayload(json: unknown): ReviewRequest | ReviewResponse {
  const kind = (json as { kind?: unknown } | null)?.kind;
  const result =
    kind === 'request'
      ? reviewRequestSchema.safeParse(json)
      : kind === 'response'
        ? reviewResponseSchema.safeParse(json)
        : undefined;
  if (!result?.success) {
    const version = (json as { version?: unknown } | null)?.version;
    throw new ReviewFileError(
      typeof version === 'number' && version > 1
        ? 'This review file was made by a newer version of the app'
        : undefined,
    );
  }
  return result.data;
}

export function reviewFileName(kind: 'request' | 'response', from: string, to: string): string {
  return brandFileName(`review-${kind}-${from}-to-${to}.json`);
}
