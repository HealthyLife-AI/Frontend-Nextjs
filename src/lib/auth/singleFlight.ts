/**
 * One run at a time: calls made while one is running share its result. The
 * refresh token is single-use, so when several requests meet an expired access
 * token together, only one of them may spend it; the server treats a second
 * use as a stolen token and ends the session. No imports, for `npm test`.
 */
export function singleFlight<T>(run: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null;

  return () => {
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  };
}
