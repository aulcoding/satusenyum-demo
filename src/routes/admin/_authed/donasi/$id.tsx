import { createFileRoute, Link } from "@tanstack/react-router";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Expand,
  Landmark,
  Loader2,
  SearchX,
  XCircle,
} from "lucide-react";
import { useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { CampaignFundBadge } from "@/components/campaigns/CampaignFundBadge";
import { DonationTotal } from "@/components/donations/DonationTotal";
import { PrefixedInput } from "@/components/PrefixedInput";
import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { conflictMessage, fieldRefusals, refusalFor } from "@/lib/api-errors";
import { copy } from "@/lib/copy";
import { codeMarked } from "@/lib/donation-code";
import { parseRupiah, rupiah } from "@/lib/rupiah";
import { cn } from "@/lib/utils";
import { wib } from "@/lib/wib";
import { proofUrl, useConfirmDonation, useRejectDonation } from "@/services/donations";
import { useGetAdminDonation } from "@/services/generated/admin/admin";
import type { AdminDonation } from "@/services/generated/api.schemas";

const checkCopy = copy.check;

function Back() {
  return (
    <Link
      to="/admin/donasi"
      className="mb-4 inline-flex h-11 items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> {checkCopy.back}
    </Link>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-small text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right text-body font-medium text-foreground [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  );
}

// The photo is fetched with the admin's session cookie; it has no public address.
function ProofPhoto({ id }: { id: number }) {
  return (
    <section className="space-y-2">
      <h2 className="text-small font-medium text-foreground">{checkCopy.proofLabel}</h2>
      <img
        src={proofUrl(id)}
        alt={checkCopy.proofLabel}
        className="mx-auto max-h-[520px] w-full max-w-[300px] rounded-lg border border-border bg-muted object-contain"
      />
      <Button variant="outline" className="w-full" asChild>
        <a href={proofUrl(id)} target="_blank" rel="noreferrer">
          <Expand strokeWidth={1.75} aria-hidden /> {checkCopy.proofOpen}
        </a>
      </Button>
    </section>
  );
}

function reviewNote(donation: AdminDonation) {
  const admin = donation.reviewed_by?.name ?? "";
  const when = wib(donation.reviewed_at ?? donation.created_at);
  if (donation.status === "confirmed") {
    return (
      <Alert variant="success">
        <CheckCircle2 strokeWidth={1.75} aria-hidden /> {checkCopy.confirmedBy(admin, when)}
      </Alert>
    );
  }
  if (donation.status === "rejected") {
    return (
      <div className="flex items-start gap-3 rounded-md border border-border bg-muted px-4 py-3 text-body text-foreground">
        <XCircle size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden />{" "}
        {checkCopy.rejectedBy(admin, when)}
      </div>
    );
  }
  if (donation.transfer_expired) {
    return (
      <Alert variant="warning">
        <Clock strokeWidth={1.75} aria-hidden />
        <span>
          <span className="block font-semibold">{checkCopy.expired}</span> {checkCopy.noProof}
        </span>
      </Alert>
    );
  }
  if (donation.status === "awaiting_transfer") {
    return (
      <Alert variant="warning">
        <Clock strokeWidth={1.75} aria-hidden /> {checkCopy.noProof}
      </Alert>
    );
  }

  return null;
}

function digits(amount: number) {
  if (!amount) return "";

  return amount.toLocaleString("id-ID");
}

// The amount field, tied to its refusal when it has one (slots.md, Field error).
function described(refusal: string | undefined) {
  if (!refusal) return {};

  return { "aria-invalid": true, "aria-describedby": "received_amount-error" };
}

/** Konfirmasi with what really arrived, or Tolak behind a question. */
function ReviewForm({
  donation,
  onConflict,
}: {
  donation: AdminDonation;
  /** Another admin got there first: the page reloads into their result and says so. */
  onConflict: (message: string) => void;
}) {
  const [received, setReceived] = useState(donation.transfer_total);
  const [asking, setAsking] = useState(false);
  const confirm = useConfirmDonation(donation.id);
  const reject = useRejectDonation(donation.id);
  const busy = confirm.isPending || reject.isPending;
  const refusal = refusalFor(fieldRefusals(confirm.error), "received_amount");
  const failed = [confirm.error, reject.error].find(Boolean);
  // A 409 has its own notice, kept by the page; a refusal of the amount sits under the field.
  const failedQuietly = Boolean(failed) && !conflictMessage(failed) && !refusal;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    reject.reset();
    confirm.mutate(received, { onError: report });
  }

  function report(error: unknown) {
    const message = conflictMessage(error);
    if (message) onConflict(message);
  }

  function rejectNow(event: MouseEvent) {
    // Keep the question open, its button busy, until the API answers.
    event.preventDefault();
    confirm.reset();
    reject.mutate(undefined, { onError: report, onSettled: () => setAsking(false) });
  }

  return (
    <form
      className="space-y-4 rounded-lg border border-border bg-card p-4"
      onSubmit={submit}
      noValidate
    >
      {failedQuietly && (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {checkCopy.error}
        </Alert>
      )}
      <Field>
        <FieldLabel htmlFor="received_amount">{checkCopy.received}</FieldLabel>
        <PrefixedInput
          prefix="Rp"
          id="received_amount"
          inputMode="numeric"
          className="tabular font-semibold"
          disabled={busy}
          value={digits(received)}
          onChange={(event) => setReceived(parseRupiah(event.target.value))}
          {...described(refusal)}
        />
        {refusal && (
          <FieldError id="received_amount-error" className="flex items-start gap-1.5 text-small">
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden /> {refusal}
          </FieldError>
        )}
      </Field>
      {received > 0 && received !== donation.transfer_total && (
        <Alert variant="warning">
          <AlertCircle strokeWidth={1.75} aria-hidden />{" "}
          {checkCopy.differs(rupiah(donation.transfer_total))}
        </Alert>
      )}
      <p className="text-small text-muted-foreground">{checkCopy.confirmNote}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" className="sm:flex-1" disabled={busy} aria-busy={confirm.isPending}>
          {confirm.isPending && <Loader2 className="busy-indicator animate-spin" aria-hidden />}
          <CheckCircle2 strokeWidth={1.75} aria-hidden /> {checkCopy.confirm}
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => setAsking(true)}>
          <XCircle strokeWidth={1.75} aria-hidden /> {checkCopy.reject}
        </Button>
      </div>
      <AlertDialog open={asking} onOpenChange={(open) => setAsking(open && !reject.isPending)}>
        <AlertDialogContent>
          <AlertDialogTitle className="sr-only">{checkCopy.reject}</AlertDialogTitle>
          <AlertDialogDescription className="text-body text-foreground">
            {checkCopy.rejectQuestion}
          </AlertDialogDescription>
          <AlertDialogFooter>
            {/* Cancel takes the focus: rejecting is the destructive answer (slots.md, Confirm dialog). */}
            <AlertDialogCancel autoFocus disabled={reject.isPending}>
              {checkCopy.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={reject.isPending}
              aria-busy={reject.isPending}
              onClick={rejectNow}
            >
              {reject.isPending && <Loader2 className="busy-indicator animate-spin" aria-hidden />}
              {checkCopy.rejectYes}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

function Shown({ donation }: { donation: AdminDonation }) {
  // Held here, not in the form: the form is gone once the page reloads into the other
  // admin's result, and this notice is what explains why.
  const [conflict, setConflict] = useState<string | null>(null);
  const waitingTransfer = donation.status === "awaiting_transfer";
  const account = donation.bank_account;

  return (
    <>
      <Back />
      <div className={cn("grid gap-8", !waitingTransfer && "lg:grid-cols-[300px_1fr]")}>
        {donation.proof_uploaded_at && <ProofPhoto id={donation.id} />}
        <div className="min-w-0 max-w-[560px] space-y-6">
          <section className="space-y-1">
            <p className="text-subtitle font-semibold text-muted-foreground">
              {checkCopy.totalLabel}
            </p>
            <DonationTotal amount={donation.transfer_total} marked={codeMarked(donation.amount)} />
          </section>
          {conflict && (
            <Alert variant="warning">
              <AlertCircle strokeWidth={1.75} aria-hidden /> {conflict}
            </Alert>
          )}
          {reviewNote(donation)}
          {donation.status === "awaiting_review" && (
            <ReviewForm donation={donation} onConflict={setConflict} />
          )}
          <section className="space-y-1 rounded-lg border border-border bg-card p-4">
            <dl className="divide-y divide-border">
              {donation.received_amount !== null && (
                <Row label={checkCopy.received}>
                  <span className="tabular whitespace-nowrap">
                    {rupiah(donation.received_amount)}
                  </span>
                </Row>
              )}
              <Row label={checkCopy.name}>
                <span className="inline-flex flex-col items-end">
                  {donation.donor.name}
                  {donation.hide_name && (
                    <span className="text-small font-normal text-muted-foreground">
                      {checkCopy.hideName}
                    </span>
                  )}
                </span>
              </Row>
              <Row label={checkCopy.phone}>
                <span className="tabular whitespace-nowrap">{donation.donor.phone}</span>
              </Row>
              <Row label={checkCopy.email}>{donation.donor.email}</Row>
              <Row label={checkCopy.campaign}>
                <span className="inline-flex flex-col items-end gap-1">
                  {donation.campaign.title}
                  <CampaignFundBadge fundType={donation.campaign.fund_type} />
                </span>
              </Row>
              <Row label={checkCopy.created}>{wib(donation.created_at)}</Row>
              {donation.proof_uploaded_at && (
                <Row label={checkCopy.proofAt}>{wib(donation.proof_uploaded_at)}</Row>
              )}
            </dl>
          </section>
          <section className="space-y-1 rounded-lg border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-subtitle font-semibold text-foreground">
              <Landmark size={20} strokeWidth={1.75} aria-hidden /> {checkCopy.accountHeading}
            </h2>
            <dl className="divide-y divide-border">
              <Row label={copy.transfer.bank}>{account.bank_name}</Row>
              <Row label={copy.transfer.number}>
                <span className="tabular whitespace-nowrap">{account.account_number}</span>
              </Row>
              <Row label={copy.transfer.holder}>{account.account_holder}</Row>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}

function AdminDonationPage() {
  const { id } = Route.useParams();
  const donation = useGetAdminDonation(Number(id));

  if (donation.isPending) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={copy.loading}>
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-44" />
      </div>
    );
  }
  if (donation.isError && isAxiosError(donation.error) && donation.error.response?.status === 404) {
    return (
      <Empty className="border border-dashed border-input bg-card">
        <EmptyHeader>
          <EmptyMedia>
            <SearchX className="text-muted-foreground" size={48} strokeWidth={1.25} aria-hidden />
          </EmptyMedia>
          <EmptyTitle className="font-display text-title font-bold">
            {checkCopy.notFound}
          </EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" asChild>
            <Link to="/admin/donasi">{checkCopy.back}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  if (donation.isError) {
    return (
      <div className="space-y-4">
        <Back />
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {checkCopy.loadError}
        </Alert>
        <Button variant="outline" onClick={() => donation.refetch()}>
          {copy.home.retry}
        </Button>
      </div>
    );
  }

  return <Shown donation={donation.data} />;
}

export const Route = createFileRoute("/admin/_authed/donasi/$id")({
  component: AdminDonationPage,
});
