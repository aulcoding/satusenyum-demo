import {
  HandCoins,
  HandHeart,
  HeartHandshake,
  Landmark,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";
import type { CampaignFundType } from "@/services/generated/api.schemas";

/** The four fund types in the order the home page lists them, Zakat first. */
export const FUND_ORDER: CampaignFundType[] = ["zakat", "infaq_sedekah", "wakaf", "general"];

/** One icon per fund type, and `all` for the "Semua" chip. */
export const FUND_ICON: Record<CampaignFundType | "all", LucideIcon> = {
  all: LayoutGrid,
  zakat: HandCoins,
  infaq_sedekah: HeartHandshake,
  wakaf: Landmark,
  general: HandHeart,
};
