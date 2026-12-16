/**
 * Mirrors `GET /alerts` / `PATCH /alerts/{id}/read` in
 * Backend/HealthyLife-Laravel/API_CONTRACT.md — that file is the binding
 * contract; keep this in sync with it, never the other way around.
 */

export type AlertType = "no_log" | "calories_exceeded" | "milestone" | "measurement_overdue" | "quick_request" | "checkin_flag" | "report_uploaded";

/** Phase 1, C: decided by the server when the alert opens. */
export type AlertSeverity = "normal" | "important";

export type Alert = {
  id: number;
  subscriber_id: number;
  subscriber_name: string;
  subscriber_code: string;
  /** The patient's number as stored; absent (older API) or null when there is none. */
  subscriber_phone?: string | null;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  is_read: boolean;
  /**
   * `false`, never `null`, for a `milestone` alert too — it has no
   * ongoing condition to resolve. An open/resolved tag must key off
   * `type`, not this field, or a one-shot positive event reads as a
   * still-open problem.
   */
  is_resolved: boolean;
  created_at: string;
  /**
   * The request a `quick_request` alert is about. Absent (older API) or null
   * (other types): link to the requests list instead of one request.
   */
  quick_request_id?: number | null;
};

export type AlertListResponse = {
  data: Alert[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
  };
};
