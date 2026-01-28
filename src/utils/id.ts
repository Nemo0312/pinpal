let cachedUuid: (() => string) | null | undefined;

const loadUuid = (): (() => string) | null => {
  if (cachedUuid !== undefined) {
    return cachedUuid;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { v4 } = require('uuid') as { v4: () => string };
    cachedUuid = v4;
  } catch {
    cachedUuid = null;
  }

  return cachedUuid;
};

export const createId = (): string => {
  const uuidFn = loadUuid();
  if (uuidFn) {
    return uuidFn();
  }

  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }

  return `pinpal-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
};
