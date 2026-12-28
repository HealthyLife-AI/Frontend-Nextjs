"use client";

import { ClientStatusBadge } from "@/components/clients/ClientStatusBadge";
import { LastActive } from "@/components/ui/LastActive";
import type { Client } from "@/lib/clients/types";

/**
 * Where a patient stands with the app: not signed in yet, or when they last
 * used it. That says more than «مفعّل», which stays only for a server that does
 * not send the time yet.
 */
export function ClientActivity({ client, align }: { client: Client; align?: string }) {
  if (client.status === "pending" || !client.activity) return <ClientStatusBadge status={client.status} />;

  return <LastActive activity={client.activity} at={client.last_active_at} align={align} />;
}
