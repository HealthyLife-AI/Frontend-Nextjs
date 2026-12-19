/**
 * Whether the nutritionist pressed "send on WhatsApp" for a new patient on
 * this device. The server cannot know (the message goes out through wa.me),
 * so it is remembered here and only feeds the first-run checklist.
 */
const KEY = "hl_credentials_shared";

export function markCredentialsShared(): void {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // Storage blocked (private window): the checklist step then ticks when the patient signs in.
  }
}

export function wasCredentialsShared(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
