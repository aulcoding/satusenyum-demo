import { createFileRoute, Link } from "@tanstack/react-router";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HandHeart,
  MessageCircle,
  SearchX,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/CopyButton";
import { DonationAccount } from "@/components/donations/DonationAccount";
import { DonationProofUpload } from "@/components/donations/DonationProofUpload";
import { DonationTotal } from "@/components/donations/DonationTotal";
import { Girih } from "@/components/Girih";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { codeMarked } from "@/lib/donation-code";
import { institution } from "@/lib/institution";
import { rupiah } from "@/lib/rupiah";
import { wib } from "@/lib/wib";
import type { Donation } from "@/services/generated/api.schemas";
import { useGetDonation } from "@/services/generated/donations/donations";

const transferCopy = copy.transfer;

function ViewCampaign({ slug }: { slug: string }) {
  return (
    <Button variant="outline" asChild>
      <Link to="/kampanye/$slug" params={{ slug }}>
        {transferCopy.viewCampaign}
      </Link>
    </Button>
  );
}

/** Awaiting transfer, inside its 24 hours: how to pay, then the proof. */
function Waiting({ donation }: { donation: Donation }) {
  return (
    <div className="space-y-6">
      <p className="text-small text-muted-foreground">{donation.campaign.title}</p>
      <section className="space-y-3">
        <h1 className="space-y-1">
          <span className="block text-subtitle font-semibold text-muted-foreground">
            {transferCopy.heading}
          </span>
          <DonationTotal amount={donation.transfer_total} marked={codeMarked(donation.amount)} />
        </h1>
        {codeMarked(donation.amount) && (
          <p className="text-small text-muted-foreground">{transferCopy.codeNote}</p>
        )}
        <CopyButton text={String(donation.transfer_total)} label={transferCopy.copyAmount} />
      </section>
      <Alert variant="warning">
        <Clock strokeWidth={1.75} aria-hidden />{" "}
        {transferCopy.deadline(wib(donation.transfer_deadline))}
      </Alert>
      <DonationAccount account={donation.bank_account} />
      <DonationProofUpload token={donation.token} />
      <p className="text-small text-muted-foreground">{transferCopy.linkNote}</p>
    </div>
  );
}

/** Past its 24 hours: the code is released, but a proof is still taken (criterion 15). */
function Expired({ donation }: { donation: Donation }) {
  return (
    <div className="space-y-6">
      <p className="text-small text-muted-foreground">{donation.campaign.title}</p>
      <Alert variant="warning">
        <Clock strokeWidth={1.75} aria-hidden />
        <span>
          <span className="block font-semibold">{transferCopy.expired.heading}</span>{" "}
          {transferCopy.expired.body}
        </span>
      </Alert>
      <section className="space-y-1">
        <p className="text-subtitle font-semibold text-muted-foreground">{transferCopy.heading}</p>
        <DonationTotal amount={donation.transfer_total} marked={codeMarked(donation.amount)} />
      </section>
      <DonationAccount account={donation.bank_account} />
      <DonationProofUpload token={donation.token} />
      <Button variant="outline" className="w-full" asChild>
        <Link to="/kampanye/$slug/donasi" params={{ slug: donation.campaign.slug }}>
          <HandHeart strokeWidth={1.75} aria-hidden /> {transferCopy.expired.again}
        </Link>
      </Button>
    </div>
  );
}

type OutcomeProps = {
  icon: typeof Clock;
  tone: string;
  heading: string;
  body: string;
  /** The line under the body: the total, or when it was confirmed. */
  detail?: string;
  action: ReactNode;
  /** The star pattern: the confirmed page only (DESIGN.md §5). */
  pattern?: boolean;
};

function Outcome({ icon: Icon, tone, heading, body, detail, action, pattern }: OutcomeProps) {
  return (
    <section className="relative space-y-5 overflow-hidden rounded-lg border border-border bg-card px-6 py-10 text-center">
      {pattern && <Girih />}
      <span
        className={`relative mx-auto flex size-14 items-center justify-center rounded-full ${tone}`}
      >
        <Icon size={28} strokeWidth={1.75} aria-hidden />
      </span>
      <h1 className="relative font-display text-headline font-bold text-foreground">{heading}</h1>
      <p className="relative mx-auto max-w-[48ch] text-body text-foreground">{body}</p>
      {detail && <p className="tabular relative text-small text-muted-foreground">{detail}</p>}
      <div className="relative">{action}</div>
    </section>
  );
}

function ContactUs() {
  // The WhatsApp link is the client's to give; until it is set there is nothing to press.
  if (!institution.contactUrl) return null;

  return (
    <Button asChild>
      <a href={institution.contactUrl}>
        <MessageCircle strokeWidth={1.75} aria-hidden /> {transferCopy.rejected.contact}
      </a>
    </Button>
  );
}

function confirmedAt(donation: Donation) {
  if (!donation.reviewed_at) return undefined;

  return `${wib(donation.reviewed_at)} WIB`;
}

function Shown({ donation }: { donation: Donation }) {
  if (donation.status === "awaiting_transfer" && donation.transfer_expired) {
    return <Expired donation={donation} />;
  }
  if (donation.status === "awaiting_transfer") return <Waiting donation={donation} />;
  if (donation.status === "awaiting_review") {
    return (
      <Outcome
        icon={Clock}
        tone="bg-warning text-warning-foreground"
        heading={transferCopy.review.heading(donation.donor.name)}
        body={transferCopy.review.body(donation.donor.email)}
        detail={`${rupiah(donation.transfer_total)} · ${donation.campaign.title}`}
        action={<ViewCampaign slug={donation.campaign.slug} />}
      />
    );
  }
  if (donation.status === "confirmed") {
    return (
      <Outcome
        icon={CheckCircle2}
        tone="bg-success text-success-foreground"
        heading={transferCopy.confirmed.heading}
        body={transferCopy.confirmed.body(
          rupiah(donation.received_amount ?? donation.transfer_total),
          donation.campaign.title,
          donation.donor.email,
        )}
        detail={confirmedAt(donation)}
        action={<ViewCampaign slug={donation.campaign.slug} />}
        pattern
      />
    );
  }

  return (
    <Outcome
      icon={XCircle}
      tone="bg-muted text-foreground"
      heading={transferCopy.rejected.heading}
      body={transferCopy.rejected.body}
      action={<ContactUs />}
    />
  );
}

function DonationPage() {
  const { token } = Route.useParams();
  const donation = useGetDonation(token);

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
            {transferCopy.notFound}
          </EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" asChild>
            <Link to="/">{transferCopy.home}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  if (donation.isError) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.home.error}
        </Alert>
        <Button variant="outline" onClick={() => donation.refetch()}>
          {copy.home.retry}
        </Button>
      </div>
    );
  }

  return <Shown donation={donation.data} />;
}

export const Route = createFileRoute("/_public/donasi/$token")({
  component: DonationPage,
});
