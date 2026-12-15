import { HandHeart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { copy } from "@/lib/copy";
import type { CampaignFundType } from "@/services/generated/api.schemas";

export function CampaignFundBadge({ fundType }: { fundType: CampaignFundType }) {
  return (
    <Badge className="bg-accent text-accent-foreground">
      <HandHeart strokeWidth={1.75} aria-hidden /> {copy.fundLabel[fundType]}
    </Badge>
  );
}
