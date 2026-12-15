import { AlertCircle, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PrefixedInput } from "@/components/PrefixedInput";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { fieldRefusals, refusalFor } from "@/lib/api-errors";
import { copy } from "@/lib/copy";
import { institution } from "@/lib/institution";
import { parseRupiah, rupiah } from "@/lib/rupiah";
import type { CreateDonationBody } from "@/services/generated/api.schemas";

// The quick picks of wireframes/donate.md; any other amount can be typed.
const quickPicks = [50_000, 100_000, 250_000, 500_000];
// The fields that show their own refusal; one on any other takes the form's line.
const shownFields = ["amount", "name", "phone", "email"];

type DonationFormProps = {
  saving: boolean;
  /** The last attempt's error, if it failed. */
  error: unknown;
  onSubmit: (body: CreateDonationBody) => void;
};

function digits(amount: number) {
  if (!amount) return "";

  return amount.toLocaleString("id-ID");
}

/** The donor's details; the route owns sending them and where the donor goes next. */
export function DonationForm({ saving, error, onSubmit }: DonationFormProps) {
  const [amount, setAmount] = useState(0);
  const refusals = fieldRefusals(error);

  // One error line under the field, tied to it by aria-describedby (slots.md, Field error).
  function errorFor(field: string) {
    const message = refusalFor(refusals, field);
    if (!message) return null;

    return (
      <FieldError id={`${field}-error`} className="flex items-start gap-1.5 text-small">
        <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden /> {message}
      </FieldError>
    );
  }

  function described(field: string, helper?: string) {
    if (!refusalFor(refusals, field)) return { "aria-describedby": helper };

    return { "aria-invalid": true, "aria-describedby": `${field}-error` };
  }

  // Any failure with nothing to show under a field: the network, a 500, or a refusal the
  // API could not pin on one (no account set up, every code held).
  function notice() {
    const placed = refusals?.some((detail) => shownFields.includes(detail.field));
    if (!error || placed) return null;

    return (
      <Alert variant="destructive">
        <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.donate.error}
      </Alert>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      amount,
      name: String(form.get("name")),
      phone: String(form.get("phone")),
      email: String(form.get("email")),
      hide_name: form.get("hide_name") === "on",
      news_consent: form.get("news_consent") === "on",
    });
  }

  return (
    // noValidate: the API answers every refusal in the wireframe's words, under its field.
    <form className="space-y-5" onSubmit={submit} noValidate>
      {notice()}
      <FieldSet className="gap-2">
        <FieldLegend variant="label" className="mb-1.5 font-medium">
          {copy.donate.amount}
        </FieldLegend>
        <div className="grid grid-cols-2 gap-2">
          {quickPicks.map((pick) => (
            <Button
              key={pick}
              type="button"
              variant="outline"
              aria-pressed={amount === pick}
              disabled={saving}
              className="tabular font-semibold aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              onClick={() => setAmount(pick)}
            >
              {rupiah(pick)}
            </Button>
          ))}
        </div>
        <PrefixedInput
          prefix="Rp"
          id="amount"
          name="amount"
          inputMode="numeric"
          aria-label={copy.donate.amount}
          className="tabular"
          disabled={saving}
          value={digits(amount)}
          onChange={(event) => setAmount(parseRupiah(event.target.value))}
          {...described("amount")}
        />
        {errorFor("amount")}
      </FieldSet>
      <Field>
        <FieldLabel htmlFor="name">{copy.donate.name}</FieldLabel>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          maxLength={100}
          disabled={saving}
          {...described("name")}
        />
        {errorFor("name")}
      </Field>
      <Field>
        <FieldLabel htmlFor="phone">{copy.donate.phone}</FieldLabel>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          className="tabular"
          disabled={saving}
          {...described("phone")}
        />
        {errorFor("phone")}
      </Field>
      <Field>
        <FieldLabel htmlFor="email">{copy.donate.email}</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          disabled={saving}
          {...described("email", "email-helper")}
        />
        <FieldDescription id="email-helper" className="text-small">
          {copy.donate.emailHelper}
        </FieldDescription>
        {errorFor("email")}
      </Field>
      <div className="space-y-1">
        <label className="flex min-h-11 items-start gap-3 py-2.5 text-body text-foreground">
          <input
            type="checkbox"
            name="hide_name"
            disabled={saving}
            className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
          />
          {copy.donate.hideName}
        </label>
        <label className="flex min-h-11 items-start gap-3 py-2.5 text-body text-foreground">
          <input
            type="checkbox"
            name="news_consent"
            disabled={saving}
            className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
          />
          {copy.donate.newsConsent(institution.name)}
        </label>
      </div>
      <p className="text-small text-muted-foreground">{copy.donate.privacy}</p>
      <Button type="submit" className="w-full" disabled={saving} aria-busy={saving}>
        {saving && <Loader2 className="busy-indicator animate-spin" aria-hidden />}
        {copy.donate.submit}
      </Button>
    </form>
  );
}
