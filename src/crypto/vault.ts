// Passphrase handling with envelope encryption:
//   passphrase --PBKDF2--> key-encryption key (KEK) --wraps--> data-encryption key (DEK)
// Records are encrypted with the DEK, so changing the passphrase only re-wraps one key.
// Neither key is ever extractable once unlocked, and nothing secret is persisted unwrapped.
import { z } from 'zod';
import { base64ToBytes, bytesToBase64, randomBytes, utf8Encode } from './encoding';

/** OWASP's 2023 guidance for PBKDF2-HMAC-SHA256. Stored per vault so it can be raised later. */
export const DEFAULT_KDF_ITERATIONS = 600_000;
export const MIN_PASSPHRASE_LENGTH = 8;

const SALT_BYTES = 16;
const IV_BYTES = 12;
const WRAP_AAD = utf8Encode('rowspams:vault:dek');

export const vaultMetaSchema = z.object({
  version: z.literal(1),
  kdf: z.object({
    name: z.literal('PBKDF2'),
    hash: z.literal('SHA-256'),
    iterations: z.int().min(100_000),
    salt: z.base64(),
  }),
  wrappedKey: z.object({ iv: z.base64(), data: z.base64() }),
  createdAt: z.iso.datetime({ offset: true }),
});
export type VaultMeta = z.infer<typeof vaultMetaSchema>;

export class WrongPassphraseError extends Error {
  constructor() {
    super('Wrong passphrase');
    this.name = 'WrongPassphraseError';
  }
}

export class WeakPassphraseError extends Error {
  constructor() {
    super(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters`);
    this.name = 'WeakPassphraseError';
  }
}

async function deriveKek(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', utf8Encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
}

async function wrapDek(
  dek: CryptoKey,
  passphrase: string,
  iterations: number,
  now: string,
): Promise<VaultMeta> {
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const kek = await deriveKek(passphrase, salt, iterations);
  const wrapped = await crypto.subtle.wrapKey('raw', dek, kek, {
    name: 'AES-GCM',
    iv,
    additionalData: WRAP_AAD,
  });
  return {
    version: 1,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: bytesToBase64(salt) },
    wrappedKey: { iv: bytesToBase64(iv), data: bytesToBase64(new Uint8Array(wrapped)) },
    createdAt: now,
  };
}

async function unwrapDek(
  meta: VaultMeta,
  passphrase: string,
  extractable: boolean,
): Promise<CryptoKey> {
  const kek = await deriveKek(passphrase, base64ToBytes(meta.kdf.salt), meta.kdf.iterations);
  try {
    return await crypto.subtle.unwrapKey(
      'raw',
      base64ToBytes(meta.wrappedKey.data),
      kek,
      { name: 'AES-GCM', iv: base64ToBytes(meta.wrappedKey.iv), additionalData: WRAP_AAD },
      { name: 'AES-GCM', length: 256 },
      extractable,
      ['encrypt', 'decrypt'],
    );
  } catch {
    // AES-GCM authentication fails when the derived KEK is wrong.
    throw new WrongPassphraseError();
  }
}

function assertStrongEnough(passphrase: string): void {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new WeakPassphraseError();
  }
}

/** Creates a new vault: a random DEK wrapped under the passphrase. Returns a non-extractable DEK. */
export async function createVault(
  passphrase: string,
  options: { iterations?: number; now?: string } = {},
): Promise<{ meta: VaultMeta; key: CryptoKey }> {
  assertStrongEnough(passphrase);
  const iterations = options.iterations ?? DEFAULT_KDF_ITERATIONS;
  const now = options.now ?? new Date().toISOString();
  const exportable = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const meta = await wrapDek(exportable, passphrase, iterations, now);
  // Hand back a non-extractable copy so the raw key can't be read out later.
  const key = await unwrapDek(meta, passphrase, false);
  return { meta, key };
}

/** Unwraps the DEK. Throws WrongPassphraseError if the passphrase is wrong. */
export async function unlockVault(meta: VaultMeta, passphrase: string): Promise<CryptoKey> {
  return unwrapDek(meta, passphrase, false);
}

/** Re-wraps the same DEK under a new passphrase; existing records stay readable. */
export async function changePassphrase(
  meta: VaultMeta,
  currentPassphrase: string,
  newPassphrase: string,
  options: { iterations?: number } = {},
): Promise<VaultMeta> {
  assertStrongEnough(newPassphrase);
  const exportable = await unwrapDek(meta, currentPassphrase, true);
  return wrapDek(
    exportable,
    newPassphrase,
    options.iterations ?? meta.kdf.iterations,
    meta.createdAt,
  );
}
