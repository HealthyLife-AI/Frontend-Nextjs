import { CircleHelp, Cookie, HeartCrack, PartyPopper, ShoppingBasket, type LucideIcon } from "lucide-react";
import type { RequestReason } from "@/lib/patient/care";

export const REASON_ICONS: Record<RequestReason, LucideIcon> = {
  special_occasion: PartyPopper,
  food_unavailable: ShoppingBasket,
  craving: Cookie,
  cannot_continue: HeartCrack,
  other: CircleHelp,
};
