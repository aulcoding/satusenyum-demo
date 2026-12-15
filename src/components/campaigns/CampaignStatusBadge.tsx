import { CheckCircle2, Clock, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { copy } from "@/lib/copy";
import type { CampaignStatus } from "@/services/generated/api.schemas";

const tone = {
  draft: { className: "bg-muted text-muted-foreground", Icon: Clock },
  open: { className: "bg-success text-success-foreground", Icon: CheckCircle2 },
  closed: { className: "border-border bg-secondary text-secondary-foreground", Icon: Layers },
} satisfies Record<CampaignStatus, { className: string; Icon: typeof Clock }>;

/** Icon, words and colour together: never colour alone (DESIGN.md §6). */
export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const { className, Icon } = tone[status];

  return (
    <Badge className={className}>
      <Icon strokeWidth={1.75} aria-hidden /> {copy.statusLabel[status]}
    </Badge>
  );
}
