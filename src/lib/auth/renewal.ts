import type { AuthUser } from "@/lib/auth/types";

/** `unreachable`: the page was opened while the server could not say whose session this is. The session is still there. */
export type SessionStatus = "loading" | "authenticated" | "unauthenticated" | "unreachable";

/** How asking for a new access token ended. Only "refused" ends the session. */
export type Renewal = { kind: "renewed"; accessToken: string; user: AuthUser | null } | { kind: "refused" } | { kind: "unreachable" };

/**
 * The API's own "no" to a refresh token (422: the value is no token at all).
 * Every other answer (an error, a gateway's page during a release, a throttle)
 * says nothing about the session, so it must not end it.
 */
export const isRefusal = (status: number) => status === 401 || status === 422;

/** Short: the API may have swapped the token and its answer got lost, and it takes the old one for only 30 more seconds (`refresh_grace_seconds`). */
const WAITS = [1000, 3000];

/** A server that takes this long to fail is not asked again here: a page is waiting. */
const PATIENCE = 10_000;

/** Asks for a new access token, and twice more when the server stumbles. `ask` waits out a throttle itself (FE-16). */
export async function renew(
  ask: () => Promise<Response>,
  sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms)),
  now = Date.now
): Promise<Renewal> {
  const started = now();
  for (let tries = 0; ; tries++) {
    const res = await ask().catch(() => null);
    if (res && isRefusal(res.status)) return { kind: "refused" };

    const data = res?.ok ? await res.json().catch(() => null) : null;
    if (data?.access_token) return { kind: "renewed", accessToken: data.access_token, user: data.user ?? null };

    if (res?.status === 429 || tries === WAITS.length || now() - started > PATIENCE) return { kind: "unreachable" };
    await sleep(WAITS[tries]);
  }
}

/** What a page's call gets when the session could not be renewed just now. Many pages show the message as it is, so it comes in their language. */
export const notReached = (message: string) => Response.json({ message }, { status: 503 });

type Session = {
  /** The token in hand, read again after each wait: another call may have renewed it. */
  token: () => string | null;
  renew: () => Promise<Renewal>;
  refused: () => void;
  unreachable: () => Response;
};

/** One call of a page to the API. When the API rejects the token as expired it is renewed once and the call sent again. */
export async function sendWithSession(send: (token: string) => Promise<Response>, session: Session): Promise<Response> {
  const used = session.token();
  const first = used ? await send(used) : null;
  if (first && first.status !== 401) return first;

  const current = session.token();
  if (current && current !== used) return send(current);

  const result = await session.renew();
  if (result.kind === "renewed") return send(result.accessToken);
  if (result.kind === "unreachable") return session.unreachable();

  session.refused();
  return first ?? Response.json({ message: "Unauthenticated." }, { status: 401 });
}
