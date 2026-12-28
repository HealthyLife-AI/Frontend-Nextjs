import { refreshRoute } from "@/lib/auth/refreshRoute";
import { PATIENT_REFRESH_COOKIE } from "@/lib/patient/access";

/** The cookie is only ever set for a patient account, by `/api/patient/auth/login`. */
export const POST = refreshRoute(PATIENT_REFRESH_COOKIE);
