import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { CampaignForm } from "@/components/campaigns/CampaignForm";
import { CampaignProgress } from "@/components/campaigns/CampaignProgress";
import { CampaignStatusBadge } from "@/components/campaigns/CampaignStatusBadge";
import { CampaignUpdateList } from "@/components/campaigns/CampaignUpdateList";
import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { useUpdateCampaign } from "@/services/campaigns";
import { useGetAdminCampaign } from "@/services/generated/admin/admin";
import type { Campaign } from "@/services/generated/api.schemas";

function CloseCampaign({ onClose }: { onClose: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">{copy.form.close}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle className="sr-only">{copy.form.close}</AlertDialogTitle>
        <AlertDialogDescription className="text-body text-foreground">
          {copy.form.closeQuestion}
        </AlertDialogDescription>
        <AlertDialogFooter>
          {/* Cancel takes the focus: closing is the destructive answer (slots.md, Confirm dialog). */}
          <AlertDialogCancel autoFocus>{copy.form.cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onClose}>
            {copy.form.closeYes}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** The status moves the API allows (draft→open, open→closed, closed→open), as buttons. */
function StatusActions({
  campaign,
  onStatus,
}: {
  campaign: Campaign;
  onStatus: (status: "open" | "closed") => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {campaign.status === "draft" && (
        <Button variant="outline" onClick={() => onStatus("open")}>
          {copy.form.open}
        </Button>
      )}
      {campaign.status === "closed" && (
        <Button variant="outline" onClick={() => onStatus("open")}>
          {copy.form.reopen}
        </Button>
      )}
      {campaign.status !== "draft" && (
        <Button variant="outline" asChild>
          <Link to="/admin/kampanye/$id/kabar" params={{ id: String(campaign.id) }}>
            {copy.updates.write}
          </Link>
        </Button>
      )}
      {campaign.status === "open" && <CloseCampaign onClose={() => onStatus("closed")} />}
      {campaign.status !== "draft" && (
        <Button variant="ghost" asChild>
          <Link to="/kampanye/$slug" params={{ slug: campaign.slug }}>
            {copy.form.viewPage}
          </Link>
        </Button>
      )}
    </div>
  );
}

/** What the campaign has told its donors so far, newest first. */
function Updates({ slug }: { slug: string }) {
  return (
    <section className="space-y-3" aria-labelledby="updates-heading">
      <h2 id="updates-heading" className="font-display text-title font-bold text-foreground">
        {copy.updates.heading}
      </h2>
      <CampaignUpdateList
        slug={slug}
        compact
        none={
          <div className="rounded-lg border border-dashed border-input bg-card px-6 py-8 text-center text-body text-muted-foreground">
            {copy.updates.none}
          </div>
        }
      />
    </section>
  );
}

function EditCampaignPage() {
  const id = Number(Route.useParams().id);
  const campaign = useGetAdminCampaign(id);
  const update = useUpdateCampaign(id);

  function body() {
    if (campaign.isPending) {
      return (
        <div className="space-y-4" aria-busy="true" aria-label={copy.loading}>
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-11 max-w-[720px]" />
          <Skeleton className="h-11 max-w-[720px]" />
        </div>
      );
    }
    if (campaign.isError) {
      return (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.admin.error}
        </Alert>
      );
    }

    const shown = campaign.data;

    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="max-w-[720px] min-w-0 space-y-10">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-headline font-bold text-foreground">
                {shown.title}
              </h1>
              <CampaignStatusBadge status={shown.status} />
            </div>
            {/* Keyed by id so a saved slug or target resets the fields to what was stored. */}
            <CampaignForm
              key={shown.id}
              campaign={shown}
              saving={update.isPending}
              error={update.error}
              saved={update.isSuccess}
              onSave={(changes) => update.mutate({ ...changes, lock_version: shown.lock_version })}
            />
          </div>
          {/* A draft has no public page, so no updates: the API answers it 404. */}
          {shown.status !== "draft" && <Updates slug={shown.slug} />}
        </div>
        <aside>
          <div className="space-y-4 rounded-lg border border-border bg-card p-4">
            <CampaignProgress raised={shown.raised_amount} target={shown.target_amount} />
            <StatusActions
              campaign={shown}
              onStatus={(status) => update.mutate({ status, lock_version: shown.lock_version })}
            />
          </div>
        </aside>
      </div>
    );
  }

  return (
    <>
      <Link
        to="/admin/kampanye"
        className="mb-4 inline-flex h-11 items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> {copy.form.back}
      </Link>
      {body()}
    </>
  );
}

export const Route = createFileRoute("/admin/_authed/kampanye/$id/")({
  component: EditCampaignPage,
});
