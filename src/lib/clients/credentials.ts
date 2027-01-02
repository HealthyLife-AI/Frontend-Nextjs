/** Which message to show for the API's 422 on `username` (it only ever says what is wrong, never whose name it is). */
export function usernameErrorKey(message: string | undefined): "usernameTaken" | "usernameArabic" | "usernameRequired" | "usernameInvalid" | null {
  if (!message) return null;
  if (/taken/i.test(message)) return "usernameTaken";
  if (/arabic/i.test(message)) return "usernameArabic";
  if (/required/i.test(message)) return "usernameRequired";
  return "usernameInvalid";
}
