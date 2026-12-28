import type { Alert } from "@/lib/alerts/types";

/**
 * Where an alert is answered: the request, for a request alert (the requests
 * list when an older API leaves its id out), and the patient's page for the rest.
 */
export function alertHref(alert: Pick<Alert, "type" | "quick_request_id" | "subscriber_id">): string {
  if (alert.type !== "quick_request") return `/dashboard/patients/${alert.subscriber_id}`;
  return alert.quick_request_id ? `/dashboard/requests?request=${alert.quick_request_id}` : "/dashboard/requests";
}
