import { AlertCircle, CheckCircle2, ImageIcon, Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { PrefixedInput } from "@/components/PrefixedInput";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { conflictMessage, fieldRefusals, refusalFor } from "@/lib/api-errors";
import { copy } from "@/lib/copy";
import { parseRupiah } from "@/lib/rupiah";
import { slugify } from "@/lib/slug";
import type { CampaignChanges } from "@/services/campaigns";
import type { Campaign } from "@/services/generated/api.schemas";
import { CampaignCover } from "./CampaignCover";
import { CampaignFundBadge } from "./CampaignFundBadge";

const fundTypes = ["zakat", "infaq_sedekah", "wakaf", "general"] as const;
// The fields that show their own refusal; one on any other (status, base) takes the form's line.
const shownFields = ["title", "slug", "fund_type", "target_amount", "story", "cover"];
const coverTypes = "image/jpeg,image/png,image/webp";

type CampaignFormProps = {
  /** The campaign being edited; absent on "Kampanye baru". */
  campaign?: Campaign;
  saving: boolean;
  /** The last save's error, if it failed. */
  error: unknown;
  saved: boolean;
  onSave: (body: CampaignChanges) => void;
  /** Buttons beside Save. */
  children?: ReactNode;
};

function digits(amount: number | undefined) {
  if (!amount) return "";

  return amount.toLocaleString("id-ID");
}

/** The fields of a campaign, new or edited; the routes own saving and what follows. */
export function CampaignForm({
  campaign,
  saving,
  error,
  saved,
  onSave,
  children,
}: CampaignFormProps) {
  const isNew = !campaign;
  const [slug, setSlug] = useState(campaign?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [target, setTarget] = useState(digits(campaign?.target_amount));
  const [preview, setPreview] = useState<string | null>(null);
  const refusals = fieldRefusals(error);

  useEffect(() => {
    if (!preview) return undefined;

    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function refusal(field: string) {
    return refusalFor(refusals, field);
  }

  // One error line under the field, tied to it by aria-describedby (slots.md, Field error).
  function errorFor(field: string) {
    const message = refusal(field);
    if (!message) return null;

    return (
      <FieldError id={`${field}-error`} className="flex items-start gap-1.5 text-small">
        <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden /> {message}
      </FieldError>
    );
  }

  function described(field: string) {
    if (!refusal(field)) return {};

    return { "aria-invalid": true, "aria-describedby": `${field}-error` };
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body: CampaignChanges = {
      title: String(form.get("title")),
      slug: String(form.get("slug")),
      story: String(form.get("story")),
      target_amount: parseRupiah(String(form.get("target_amount"))),
    };
    const fundType = form.get("fund_type");
    if (isNew && fundType) body.fund_type = String(fundType) as CampaignChanges["fund_type"];
    // An untouched file input still submits an empty File; keep the current cover.
    const cover = form.get("cover");
    if (cover instanceof File && cover.size > 0) body.cover = cover;
    onSave(body);
  }

  function notice() {
    const conflict = conflictMessage(error);
    if (conflict) {
      return (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {conflict}
        </Alert>
      );
    }
    const unplaced = refusals?.some((detail) => !shownFields.includes(detail.field));
    if ((refusals === null && error) || unplaced) {
      return (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.form.error}
        </Alert>
      );
    }
    if (!saved) return null;

    return (
      <Alert variant="success">
        <CheckCircle2 strokeWidth={1.75} aria-hidden /> {copy.form.saved}
      </Alert>
    );
  }

  function fundTypeField() {
    if (campaign) {
      return (
        <div className="space-y-1.5">
          <p className="text-small font-medium text-foreground">{copy.form.fundType}</p>
          <CampaignFundBadge fundType={campaign.fund_type} />
        </div>
      );
    }

    return (
      <FieldSet className="gap-1.5">
        <FieldLegend variant="label" className="mb-1.5 font-medium">
          {copy.form.fundType}
        </FieldLegend>
        <div className="grid grid-cols-2 gap-2">
          {fundTypes.map((type) => (
            <label
              key={type}
              className="flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-3 py-1.5 text-body leading-tight has-[:checked]:border-primary has-[:checked]:bg-accent has-[:checked]:text-accent-foreground has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
            >
              <input
                type="radio"
                name="fund_type"
                value={type}
                required
                className="size-4 accent-[var(--primary)]"
              />
              {copy.fundLabel[type]}
            </label>
          ))}
        </div>
        <p className="flex items-start gap-1.5 text-small text-muted-foreground">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />{" "}
          {copy.form.fundTypeHelper}
        </p>
        {errorFor("fund_type")}
      </FieldSet>
    );
  }

  function coverPicture() {
    if (preview) {
      return <img src={preview} alt="" className="aspect-[16/9] w-full rounded-md object-cover" />;
    }
    if (campaign) {
      return (
        <CampaignCover
          url={campaign.cover_url}
          title={campaign.title}
          className="aspect-[16/9] w-full rounded-md"
        />
      );
    }

    return (
      <span className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input bg-card text-small text-muted-foreground">
        <ImageIcon size={24} strokeWidth={1.5} aria-hidden /> {copy.form.coverHint}
      </span>
    );
  }

  return (
    // noValidate: the browser's bubbles speak the browser's language; the API
    // answers every refusal in the wireframe's words, under its field.
    <form className="max-w-[720px] space-y-5" onSubmit={submit} noValidate>
      {notice()}
      <Field>
        <FieldLabel htmlFor="title">{copy.form.title}</FieldLabel>
        <Input
          id="title"
          name="title"
          maxLength={120}
          required
          defaultValue={campaign?.title}
          onChange={(event) => {
            if (!slugTouched) setSlug(slugify(event.target.value));
          }}
          {...described("title")}
        />
        {errorFor("title")}
      </Field>
      <Field>
        <FieldLabel htmlFor="slug">{copy.form.slug}</FieldLabel>
        <PrefixedInput
          prefix={copy.form.slugPrefix}
          id="slug"
          name="slug"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          className="pr-3 pl-0"
          value={slug}
          onChange={(event) => {
            setSlugTouched(true);
            setSlug(event.target.value);
          }}
          {...described("slug")}
        />
        {errorFor("slug")}
      </Field>
      {fundTypeField()}
      <Field>
        <FieldLabel htmlFor="target_amount">{copy.form.target}</FieldLabel>
        <PrefixedInput
          prefix="Rp"
          id="target_amount"
          name="target_amount"
          inputMode="numeric"
          required
          className="tabular"
          value={target}
          onChange={(event) => setTarget(digits(parseRupiah(event.target.value)))}
          {...described("target_amount")}
        />
        {errorFor("target_amount")}
      </Field>
      <Field>
        <FieldLabel htmlFor="story">{copy.form.story}</FieldLabel>
        <Textarea
          id="story"
          name="story"
          rows={6}
          className="field-sizing-fixed"
          required
          defaultValue={campaign?.story}
          {...described("story")}
        />
        {errorFor("story")}
      </Field>
      <Field>
        <FieldLabel htmlFor="cover">{copy.form.cover}</FieldLabel>
        {/* The picture is the control, as in the mockup: the browser's own file
            button would say "Choose File" on an Indonesian page. */}
        <label
          htmlFor="cover"
          className="relative block max-w-[360px] cursor-pointer rounded-md has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
        >
          <input
            id="cover"
            name="cover"
            type="file"
            accept={coverTypes}
            required={isNew}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              setPreview(null);
              if (file) setPreview(URL.createObjectURL(file));
            }}
            {...described("cover")}
          />
          {coverPicture()}
        </label>
        {errorFor("cover")}
      </Field>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button type="submit" disabled={saving} aria-busy={saving}>
          {saving && <Loader2 className="busy-indicator animate-spin" aria-hidden />}
          {isNew && copy.form.saveDraft}
          {!isNew && copy.form.save}
        </Button>
        {children}
      </div>
    </form>
  );
}
