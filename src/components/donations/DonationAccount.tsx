import { Landmark } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { copy } from "@/lib/copy";
import type { DonationBankAccount } from "@/services/generated/api.schemas";

/** "Rekening tujuan": the account this donation was told to pay into. */
export function DonationAccount({ account }: { account: DonationBankAccount }) {
  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-subtitle font-semibold text-foreground">
        <Landmark size={20} strokeWidth={1.75} aria-hidden /> {copy.transfer.accountHeading}
      </h2>
      <dl className="divide-y divide-border">
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-small text-muted-foreground">{copy.transfer.bank}</dt>
          <dd className="text-right text-body font-medium text-foreground">{account.bank_name}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-small text-muted-foreground">{copy.transfer.number}</dt>
          <dd className="tabular text-right text-subtitle font-semibold tracking-wide text-foreground">
            {account.account_number}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-small text-muted-foreground">{copy.transfer.holder}</dt>
          <dd className="text-right text-body font-medium text-foreground">
            {account.account_holder}
          </dd>
        </div>
      </dl>
      <CopyButton text={account.account_number} label={copy.transfer.copyNumber} />
    </section>
  );
}
