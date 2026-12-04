// AES-GCM encryption of JSON values. Each record gets a fresh 96-bit IV, and the
// record's location (collection + id) is bound in as additional authenticated data,
// so ciphertext copied onto another record fails to decrypt.
import { randomBytes, utf8Decode, utf8Encode } from './encoding';

export interface Ciphertext {
  iv: Uint8Array<ArrayBuffer>;
  data: Uint8Array<ArrayBuffer>;
}

const IV_BYTES = 12;

export async function encryptJson(
  key: CryptoKey,
  value: unknown,
  aad: string,
): Promise<Ciphertext> {
  const iv = randomBytes(IV_BYTES);
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8Encode(aad) },
    key,
    utf8Encode(JSON.stringify(value)),
  );
  return { iv, data: new Uint8Array(data) };
}

/** Encrypts raw bytes, e.g. a photo. */
export async function encryptBytes(
  key: CryptoKey,
  bytes: Uint8Array<ArrayBuffer>,
  aad: string,
): Promise<Ciphertext> {
  const iv = randomBytes(IV_BYTES);
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8Encode(aad) },
    key,
    bytes,
  );
  return { iv, data: new Uint8Array(data) };
}

export async function decryptBytes(
  key: CryptoKey,
  ciphertext: Ciphertext,
  aad: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ciphertext.iv, additionalData: utf8Encode(aad) },
    key,
    ciphertext.data,
  );
  return new Uint8Array(plain);
}

export async function decryptJson(
  key: CryptoKey,
  ciphertext: Ciphertext,
  aad: string,
): Promise<unknown> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ciphertext.iv, additionalData: utf8Encode(aad) },
    key,
    ciphertext.data,
  );
  return JSON.parse(utf8Decode(plain)) as unknown;
}
