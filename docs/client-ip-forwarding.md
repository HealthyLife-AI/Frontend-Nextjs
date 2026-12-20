# Spec: forward the real client IP from the dashboard to the API

Status: proposed, not built. No code changes in this document's PR.

## Problem

Web sign-ins (dashboard and patient web) go browser → Next.js BFF
(`/api/auth/*`, `/api/patient/auth/*`) → Laravel. Laravel therefore sees the
IP of the Vercel function, not the user's. Every web login, refresh and
logout shares the per-IP limits (`throttle` on login/refresh and the
account-deletion and register limiters). Today the traffic is small and the
limits are not reached. At scale one busy minute from many users can lock
everyone out of sign-in, and the limits stop protecting any single account
from a single attacker, because all attackers look like one IP.

Mobile apps call Laravel directly and are unaffected. Browser calls that go
straight to `NEXT_PUBLIC_LARAVEL_API_URL` (data calls after sign-in) are also
unaffected.

## Constraint

`TRUSTED_PROXIES` must list exact proxy addresses and refuses `*`
(`app/Support/TrustedProxies.php`). Vercel's outbound addresses are not fixed,
so "trust the proxy's `X-Forwarded-For`" is not an option and must not be
made one.

## Proposal (recommended): signed client-IP header

1. The BFF reads the client IP from Vercel's `x-forwarded-for` (first entry;
   Vercel sets it and strips client-supplied values) and sends it to Laravel
   on the auth calls only, as `X-HL-Client-IP`, together with
   `X-HL-Client-IP-Sig`: an HMAC-SHA256 over `ip + "." + unix_timestamp`
   with a secret shared by both sides, plus `X-HL-Client-IP-Ts`.
2. A small Laravel middleware, placed before the rate limiters, accepts the
   header only when all hold: the signature matches (constant-time compare),
   the timestamp is within 60 seconds, and the value is a valid IPv4/IPv6
   address. Then it sets the request's IP for rate-limiter keys (and the
   audit log) to that value. In every other case it ignores the header and
   the limiters use the connection address as today.
3. The secret lives in two env vars (one per side), is set in production only
   after both sides are deployed, and can be rotated by accepting two secrets
   for a day.

Why this and not the alternatives:

- Trust Vercel's IPs in `TRUSTED_PROXIES`: not possible without static
  egress (Vercel Secure Compute is paid and still a fixed-range trust).
- Move login calls from the BFF to the browser: breaks the design where the
  refresh token is an httpOnly cookie set by the BFF.
- Per-account limits only: already exist and stay, but do not stop one
  attacker rotating accounts.

## Rules

- Additive only: the header is optional, an old Laravel ignores it, an old
  BFF simply does not send it. No API response or request shape changes.
- The raw IP is used only as the limiter key and in the existing audit
  fields. It is not added to logs, Sentry or responses.
- A missing or invalid signature never rejects the request; it falls back to
  today's behaviour.

## Tests (write first)

Backend feature tests: a valid signed header changes the limiter key (two
different signed IPs do not share a bucket); a wrong signature, an old
timestamp, a malformed IP and a missing secret all fall back to the
connection address; the header never reaches a response. Dashboard tests: the
BFF sends the three headers on login, refresh and logout for both cookies
and never sends one when no client IP is available.

## Rollout

1. Ship the Laravel middleware with no secret configured (inert).
2. Ship the BFF change with no secret configured (sends nothing).
3. Set the secret on both sides; check that two browsers on different
   networks no longer share a limiter bucket.
4. Remove nothing; rollback is unsetting the secret.

Size: about 150 lines on each side plus tests.

## Moves with the domain change

None of this depends on the new domain, but both apps are redeployed then;
do this afterwards, not in the same window.
