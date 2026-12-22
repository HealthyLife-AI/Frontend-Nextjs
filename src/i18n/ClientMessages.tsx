import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { CLIENT_MESSAGES, NOT_IN_DASHBOARD, omitMessages, pickMessages } from "./clientMessages";

/** Gives the client components below it the messages of their part of the site, and no others. */
export async function ClientMessages({ part, children }: { part: keyof typeof CLIENT_MESSAGES | "dashboard"; children: React.ReactNode }) {
  const all = (await getMessages()) as Record<string, unknown>;
  const messages = part === "dashboard" ? omitMessages(all, NOT_IN_DASHBOARD) : pickMessages(all, CLIENT_MESSAGES[part]);

  return <NextIntlClientProvider messages={messages as never}>{children}</NextIntlClientProvider>;
}
