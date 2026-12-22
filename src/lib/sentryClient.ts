import { captureException, init } from "@sentry/nextjs";
import { sentryOptions } from "./sentry";

/** Starts browser error reports and sends the errors met before it was loaded. */
export function startSentry(early: unknown[]): void {
  init(sentryOptions);
  early.forEach((error) => captureException(error));
}
