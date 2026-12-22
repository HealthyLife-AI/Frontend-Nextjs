/** Where the browser loads data from, so a signed-in page can open the connection before it needs it. */
export const API_ORIGIN = originOf(process.env.NEXT_PUBLIC_LARAVEL_API_URL);

function originOf(url: string | undefined): string | null {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}
