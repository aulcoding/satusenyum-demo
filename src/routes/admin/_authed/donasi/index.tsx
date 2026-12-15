import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, Inbox } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { rupiah } from "@/lib/rupiah";
import { wibShort } from "@/lib/wib";
import { useAdminDonations } from "@/services/donations";
import {
  ListAdminDonationsStatus,
  type ListAdminDonationsStatus as Status,
} from "@/services/generated/api.schemas";

const listCopy = copy.adminDonations;
const known = Object.values(ListAdminDonationsStatus);
// The order of the wireframe, not the API enum's alphabetical one.
const statuses = (Object.keys(listCopy.filters) as Status[]).filter((filter) =>
  known.includes(filter),
);

// No filter, or one the API does not know, opens on "Menunggu dicek".
function readStatus(search: Record<string, unknown>): { status?: Status } {
  return { status: statuses.find((filter) => filter === search.status) };
}

function emptyText(status: Status) {
  if (status === "awaiting_review") return listCopy.emptyWaiting;

  return listCopy.emptyOther;
}

function AdminDonationsPage() {
  const status = Route.useSearch().status ?? "awaiting_review";
  const donations = useAdminDonations(status);
  const rows = donations.data?.pages.flatMap((page) => page.data) ?? [];
  const waiting = donations.data?.pages[0]?.waiting_count ?? 0;

  function filters() {
    return (
      <div
        className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
        role="group"
        aria-label={listCopy.filterGroup}
      >
        {statuses.map((filter) => (
          <Button
            key={filter}
            variant="outline"
            aria-pressed={filter === status}
            className="justify-center gap-2 px-3 text-small leading-tight font-medium aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-accent-foreground"
            asChild
          >
            <Link to="/admin/donasi" search={{ status: filter }}>
              {listCopy.filters[filter]}
              {filter === "awaiting_review" && waiting > 0 && (
                <span className="tabular rounded-full bg-primary px-2 py-0.5 text-small font-semibold text-primary-foreground">
                  {waiting}
                </span>
              )}
            </Link>
          </Button>
        ))}
      </div>
    );
  }

  function more() {
    if (!donations.hasNextPage) return null;

    return (
      <Button
        variant="outline"
        className="mt-4 w-full"
        disabled={donations.isFetchingNextPage}
        onClick={() => donations.fetchNextPage()}
      >
        {copy.home.more}
      </Button>
    );
  }

  function body() {
    if (donations.isPending || donations.isPlaceholderData) {
      return (
        <div className="space-y-2" aria-busy="true" aria-label={copy.loading}>
          {["first", "second", "third"].map((key) => (
            <Skeleton key={key} className="h-20 rounded-lg" />
          ))}
        </div>
      );
    }
    if (donations.isError) {
      return (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {listCopy.error}
        </Alert>
      );
    }
    if (rows.length === 0) {
      return (
        <Empty className="border border-dashed border-input bg-card">
          <EmptyHeader>
            <EmptyMedia>
              <Inbox className="text-muted-foreground" size={48} strokeWidth={1.25} aria-hidden />
            </EmptyMedia>
            <EmptyDescription>{emptyText(status)}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }

    return (
      <>
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {rows.map((donation) => (
            <li key={donation.id}>
              <Link
                to="/admin/donasi/$id"
                params={{ id: String(donation.id) }}
                className="flex items-start justify-between gap-4 px-4 py-4 hover:bg-muted/60"
              >
                <span className="min-w-0 space-y-0.5">
                  <span className="block text-body font-semibold text-foreground">
                    {donation.donor.name}
                  </span>
                  <span className="block truncate text-small text-muted-foreground">
                    {donation.campaign.title}
                  </span>
                  <span className="tabular block text-small text-muted-foreground">
                    {wibShort(donation.created_at)}
                  </span>
                </span>
                {/* What arrived once confirmed; until then, what was asked. */}
                <span className="tabular shrink-0 text-right text-subtitle font-semibold text-foreground">
                  {rupiah(donation.received_amount ?? donation.transfer_total)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {more()}
      </>
    );
  }

  return (
    <>
      <h1 className="mb-6 font-display text-headline font-bold text-foreground">
        {listCopy.heading}
      </h1>
      {filters()}
      {body()}
    </>
  );
}

export const Route = createFileRoute("/admin/_authed/donasi/")({
  validateSearch: readStatus,
  component: AdminDonationsPage,
});
