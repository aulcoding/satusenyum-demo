import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { UpdatePhotos } from "@/components/campaigns/UpdatePhotos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fieldRefusals, refusalFor } from "@/lib/api-errors";
import { copy } from "@/lib/copy";
import { usePostUpdate } from "@/services/campaign-updates";
import { useGetAdminCampaign } from "@/services/generated/admin/admin";
import type { Campaign } from "@/services/generated/api.schemas";

const formCopy = copy.updates.form;

/** "Tulis kabar": a text and up to five photos, public the moment it is published. */
function UpdateForm({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate();
  const post = usePostUpdate(campaign);
  const [photos, setPhotos] = useState<File[]>([]);
  const refusals = fieldRefusals(post.error);
  const bodyRefusal = refusalFor(refusals, "body");
  const photosRefusal = refusalFor(refusals, "photos");
  // Anything not placed under a field (the network, a 500) is one line above.
  const unplaced = refusals?.some((detail) => !["body", "photos"].includes(detail.field));
  const failed = (post.isError && refusals === null) || unplaced;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = String(new FormData(event.currentTarget).get("body"));
    post.mutate(
      { body, photos },
      {
        onSuccess: () =>
          navigate({ to: "/admin/kampanye/$id", params: { id: String(campaign.id) } }),
      },
    );
  }

  function described() {
    if (!bodyRefusal) return {};

    return { "aria-invalid": true, "aria-describedby": "body-error" };
  }

  return (
    // noValidate: the API answers every refusal in the wireframe's words, under its field.
    <form className="max-w-[720px] space-y-5" onSubmit={submit} noValidate>
      <h1 className="font-display text-headline font-bold text-foreground">
        {formCopy.heading(campaign.title)}
      </h1>
      {failed && (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {formCopy.error}
        </Alert>
      )}
      <Field>
        <FieldLabel htmlFor="body">{formCopy.body}</FieldLabel>
        <Textarea
          id="body"
          name="body"
          rows={6}
          disabled={post.isPending}
          aria-describedby="body-note"
          {...described()}
        />
        <FieldDescription id="body-note">{formCopy.publishNote}</FieldDescription>
        {bodyRefusal && (
          <FieldError id="body-error" className="flex items-start gap-1.5 text-small">
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden /> {bodyRefusal}
          </FieldError>
        )}
      </Field>
      <UpdatePhotos
        photos={photos}
        onChange={setPhotos}
        disabled={post.isPending}
        refusal={photosRefusal}
      />
      <div className="flex flex-col gap-2 pt-2 sm:flex-row">
        <Button type="submit" disabled={post.isPending} aria-busy={post.isPending}>
          {post.isPending && <Loader2 className="busy-indicator animate-spin" aria-hidden />}
          {formCopy.publish}
        </Button>
        <Button type="button" variant="outline" disabled={post.isPending} asChild>
          <Link to="/admin/kampanye/$id" params={{ id: String(campaign.id) }}>
            {formCopy.cancel}
          </Link>
        </Button>
      </div>
    </form>
  );
}

function WriteUpdatePage() {
  const id = Number(Route.useParams().id);
  const campaign = useGetAdminCampaign(id);

  function body() {
    if (campaign.isPending) {
      return (
        <div className="space-y-4" aria-busy="true" aria-label={copy.loading}>
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-40 max-w-[720px]" />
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

    return <UpdateForm campaign={campaign.data} />;
  }

  return (
    <>
      <Link
        to="/admin/kampanye/$id"
        params={{ id: String(id) }}
        className="mb-4 inline-flex h-11 items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> {formCopy.back}
      </Link>
      {body()}
    </>
  );
}

export const Route = createFileRoute("/admin/_authed/kampanye/$id/kabar")({
  component: WriteUpdatePage,
});
