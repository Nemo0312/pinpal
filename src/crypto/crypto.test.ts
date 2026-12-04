import { describe, expect, it } from 'vitest';
import { decryptJson, encryptJson } from './cipher';
import { base64ToBytes, bytesToBase64 } from './encoding';
import {
  changePassphrase,
  createVault,
  unlockVault,
  vaultMetaSchema,
  WeakPassphraseError,
  WrongPassphraseError,
} from './vault';

// Low iteration count keeps tests fast; production uses DEFAULT_KDF_ITERATIONS.
const FAST = { iterations: 100_000 };
const PASS = 'correct horse battery';

describe('encoding', () => {
  it('round-trips bytes through base64', () => {
    // Larger than the 32 KiB chunk size used by bytesToBase64.
    const bytes = Uint8Array.from({ length: 70_000 }, (_, i) => (i * 31) % 256);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
  });
});

describe('vault', () => {
  it('creates a valid vault whose key cannot be exported', async () => {
    const { meta, key } = await createVault(PASS, FAST);
    expect(vaultMetaSchema.safeParse(meta).success).toBe(true);
    expect(key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', key)).rejects.toThrow();
  });

  it('rejects short passphrases', async () => {
    await expect(createVault('short', FAST)).rejects.toBeInstanceOf(WeakPassphraseError);
  });

  it('unlocks with the right passphrase and decrypts data', async () => {
    const { meta, key } = await createVault(PASS, FAST);
    const ct = await encryptJson(key, { hello: 'world' }, 'items:1');
    const unlocked = await unlockVault(meta, PASS);
    expect(await decryptJson(unlocked, ct, 'items:1')).toEqual({ hello: 'world' });
  });

  it('throws WrongPassphraseError for the wrong passphrase', async () => {
    const { meta } = await createVault(PASS, FAST);
    await expect(unlockVault(meta, 'wrong passphrase')).rejects.toBeInstanceOf(
      WrongPassphraseError,
    );
  });

  it('changes the passphrase without re-encrypting data', async () => {
    const { meta, key } = await createVault(PASS, FAST);
    const ct = await encryptJson(key, [1, 2, 3], 'logs:a');
    const next = await changePassphrase(meta, PASS, 'a brand new passphrase');
    await expect(unlockVault(next, PASS)).rejects.toBeInstanceOf(WrongPassphraseError);
    const unlocked = await unlockVault(next, 'a brand new passphrase');
    expect(await decryptJson(unlocked, ct, 'logs:a')).toEqual([1, 2, 3]);
  });
});

describe('cipher', () => {
  it('uses a fresh IV for every encryption', async () => {
    const { key } = await createVault(PASS, FAST);
    const a = await encryptJson(key, 'same', 'x:1');
    const b = await encryptJson(key, 'same', 'x:1');
    expect(a.iv).not.toEqual(b.iv);
    expect(a.data).not.toEqual(b.data);
  });

  it('refuses ciphertext moved to a different record', async () => {
    const { key } = await createVault(PASS, FAST);
    const ct = await encryptJson(key, { dose: 1 }, 'doseLogs:1');
    await expect(decryptJson(key, ct, 'doseLogs:2')).rejects.toThrow();
  });

  it('refuses tampered ciphertext', async () => {
    const { key } = await createVault(PASS, FAST);
    const ct = await encryptJson(key, { dose: 1 }, 'doseLogs:1');
    ct.data[0] = (ct.data[0] ?? 0) ^ 0xff;
    await expect(decryptJson(key, ct, 'doseLogs:1')).rejects.toThrow();
  });
});
