import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { CampaignForm } from "@/components/campaigns/CampaignForm";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";
import { useCreateCampaign } from "@/services/campaigns";

function NewCampaignPage() {
  const create = useCreateCampaign();
  const navigate = useNavigate();

  return (
    <>
      <Link
        to="/admin/kampanye"
        className="mb-4 inline-flex h-11 items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> {copy.form.back}
      </Link>
      <h1 className="mb-5 font-display text-headline font-bold text-foreground">
        {copy.form.newHeading}
      </h1>
      <CampaignForm
        saving={create.isPending}
        error={create.error}
        saved={false}
        onSave={(body) =>
          create.mutate(body, {
            onSuccess: (campaign) =>
              navigate({ to: "/admin/kampanye/$id", params: { id: String(campaign.id) } }),
          })
        }
      >
        <Button variant="outline" asChild>
          <Link to="/admin/kampanye">{copy.form.cancel}</Link>
        </Button>
      </CampaignForm>
    </>
  );
}

export const Route = createFileRoute("/admin/_authed/kampanye/baru")({
  component: NewCampaignPage,
});
