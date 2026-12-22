/**
 * What each dashboard screen last showed, so coming back to one paints at once
 * while it loads again behind. Memory only (health data is never written to
 * the device). Emptied when the session changes and by every write, so a
 * deleted patient never reappears. No imports, for `npm test`.
 */
const values = new Map<string, unknown>();

export const remembered = {
  has: (key: string) => values.has(key),
  get: <T>(key: string, fallback: T): T => (values.has(key) ? (values.get(key) as T) : fallback),
  set: (key: string, value: unknown) => void values.set(key, value),
  clear: () => values.clear(),
};
