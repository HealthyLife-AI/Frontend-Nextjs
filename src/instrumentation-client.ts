/**
 * Browser error reports. The library is large, so it is not part of the first
 * load: it comes when the page is idle, and errors from before that are kept
 * and sent then. Without NEXT_PUBLIC_SENTRY_DSN nothing is downloaded at all.
 */
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  const early: unknown[] = [];
  const onError = (event: ErrorEvent) => early.push(event.error ?? event.message);
  const onRejection = (event: PromiseRejectionEvent) => early.push(event.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  const start = async () => {
    const { startSentry } = await import("@/lib/sentryClient");
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
    startSentry(early);
  };
  const whenIdle = () => ("requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 1500));
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
}
