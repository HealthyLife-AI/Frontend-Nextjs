import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/auth/api";
import { clearRefreshCookie } from "@/lib/auth/session";
import { PATIENT_REFRESH_COOKIE } from "@/lib/patient/access";

/** Revokes the patient session's refresh token and always clears its cookie, also when the API cannot be reached. */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(PATIENT_REFRESH_COOKIE)?.value;

  if (refreshToken) {
    await laravelFetch("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    }).catch(() => null);
  }

  const response = NextResponse.json({ message: "Logged out." });
  clearRefreshCookie(response, PATIENT_REFRESH_COOKIE);

  return response;
}
