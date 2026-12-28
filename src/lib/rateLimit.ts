/**
 * FE-16: a dashboard page fans out to many API calls, and a 429 used to come
 * back to the page as a plain failure that most pages render as an empty
 * state ("no alerts"). Every authorized call now goes through
 * `withRateLimitRetry`: a 429 is retried after the server's `Retry-After`
 * (capped), and each step is announced so the shell can say what is happening
 * (`RateLimitBanner`). Any other answer passes through untouched.
 *
 * No imports and no React, so it runs under `node --test` as it is.
 */

/** `unreachable` is not throttling: a call failed because the session could not be renewed (AuthProvider). */
export type ThrottleEvent = "retrying" | "recovered" | "failed" | "unreachable";

type Options = {
  retries?: number;
  sleep?: (ms: number) => Promise<void>;
  onThrottle?: (event: ThrottleEvent) => void;
};

const MAX_WAIT_MS = 10_000;
const DEFAULT_WAIT_MS = 2_000;

/** The wait a `Retry-After` header asks for, in ms: capped, with a default. */
export function retryAfterMs(header: string | null): number {
  const seconds = Number(header);
  if (header === null || !Number.isFinite(seconds) || seconds < 0) return DEFAULT_WAIT_MS;
  return Math.min(seconds * 1000, MAX_WAIT_MS);
}

const listeners = new Set<(event: ThrottleEvent) => void>();

/** For the shell's banner. Returns the unsubscribe function. */
export function subscribeThrottle(listener: (event: ThrottleEvent) => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function announce(event: ThrottleEvent) {
  for (const listener of listeners) listener(event);
}

export async function withRateLimitRetry(
  send: () => Promise<Response>,
  { retries = 2, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), onThrottle = announce }: Options = {}
): Promise<Response> {
  let response = await send();
  if (response.status !== 429) return response;

  for (let attempt = 0; attempt < retries && response.status === 429; attempt++) {
    onThrottle("retrying");
    await sleep(retryAfterMs(response.headers.get("Retry-After")));
    response = await send();
  }

  onThrottle(response.status === 429 ? "failed" : "recovered");
  return response;
}
