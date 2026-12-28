/**
 * Which messages each part of the site sends to the browser. Without this,
 * next-intl puts the whole message file (over 100 KB) into every page's HTML.
 * Server Components are not affected: they read any message on the server.
 *
 * `clientMessages.test.ts` follows each part's imports and fails when one of
 * its client components reads a namespace that is not listed here.
 */
export const CLIENT_MESSAGES = {
  home: ["common", "nav", "home.nav", "home.hero.visual", "home.howItWorks", "home.faq", "home.footer", "home.patientApp.mockup"],
  legal: ["common", "nav"],
  auth: ["common", "nav", "auth", "emailVerification", "connection"],
  patient: ["common", "nav", "patient", "healthRecords", "connection"],
} as const;

/** The dashboard uses nearly everything, so it lists what it leaves out. */
export const NOT_IN_DASHBOARD = ["home", "patient", "legal", "guides"] as const;

type Messages = Record<string, unknown>;

/** The messages at `paths` ("auth", "home.nav"), nested as they were. */
export function pickMessages(messages: Messages, paths: readonly string[]): Messages {
  const picked: Messages = {};

  for (const path of paths) {
    const keys = path.split(".");
    const last = keys.pop() as string;
    let from: Messages | undefined = messages;
    let to = picked;
    for (const key of keys) {
      from = from?.[key] as Messages | undefined;
      to = (to[key] ??= {}) as Messages;
    }
    if (from?.[last] === undefined) throw new Error(`No messages at "${path}"`);
    to[last] = from[last];
  }

  return picked;
}

export function omitMessages(messages: Messages, names: readonly string[]): Messages {
  return Object.fromEntries(Object.entries(messages).filter(([name]) => !names.includes(name)));
}
