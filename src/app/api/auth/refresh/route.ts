import { refreshRoute } from "@/lib/auth/refreshRoute";
import { REFRESH_TOKEN_COOKIE } from "@/lib/auth/session";

export const POST = refreshRoute(REFRESH_TOKEN_COOKIE);
