import type { AuthUser } from "./types";

/**
 * Renewing a session, for the dashboard and the patient web app: both refresh
 * routes and both providers decide here. An answer that refuses the refresh
 * token ends the session. An answer that says nothing about the token (the API
 * restarting, busy or out of reach) does not: the person stays signed in and
 * asks again. Type imports only, so `npm test` runs it as it is.
 */

export type Renewal =
  | { outcome: "renewed"; accessToken: string; user: AuthUser | null }
  /** The API refused the refresh token: the session is over. */
  | { outcome: "refused" }
  /** Nobody could say, even after the retries: the session is probably still good. */
  | { outcome: "unreachable" };

/**
 * How the API refuses a refresh token: 401 when it is unknown, expired, used
 * or revoked, 422 when the cookie holds none it can read. Asking again with
 * the same cookie cannot change either.
 */
const REFUSALS = [401, 422];

/** Does this answer to a renewal end the session? `null` is no answer at all (a network error). */
export function endsSession(status: number | null): boolean {
  return status !== null && REFUSALS.includes(status);
}

type Options = { sleep?: (ms: number) => Promise<void>; now?: () => number };

const RETRY_WAITS_MS = [1_000, 3_000];

/** A server that has taken this long is not asked again: a page is waiting. */
const GIVE_UP_AFTER_MS = 10_000;

/**
 * Asks for a renewal, and asks again after a short wait while the server gives
 * no usable answer. One request at a time, always: the refresh token is
 * single-use. The retries stay well inside the 30 seconds in which the API
 * gives the same token the same new pair, so they also recover an answer that
 * was lost on the way. `send` waits out a 429 itself (`withRateLimitRetry`),
 * so one that still arrives here is final.
 */
export async function renewSession(
  send: () => Promise<Response>,
  { sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = Date.now }: Options = {}
): Promise<Renewal> {
  const startedAt = now();

  for (let attempt = 0; ; attempt++) {
    const response = await send().catch(() => null);
    if (endsSession(response?.status ?? null)) return { outcome: "refused" };

    const body = response?.ok ? await response.json().catch(() => null) : null;
    if (body?.access_token) return { outcome: "renewed", accessToken: body.access_token, user: body.user ?? null };

    const wait = RETRY_WAITS_MS[attempt];
    if (wait === undefined || response?.status === 429 || now() - startedAt > GIVE_UP_AFTER_MS) return { outcome: "unreachable" };
    await sleep(wait);
  }
}
