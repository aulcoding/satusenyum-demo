import { CalendarDays, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { rupiah } from "@/lib/rupiah";
import { cn } from "@/lib/utils";
import { CampaignAchievement, UtmAchievement } from "./Achievements";
import { ActionPanel } from "./ActionPanel";
import { periodRange, periods, totals, updatedAt } from "./data";

function PeriodTabs() {
  const [active, setActive] = useState<(typeof periods)[number]>("30 hari");

  return (
    <div role="tablist" aria-label="Periode" className="flex gap-1 rounded-xl bg-muted p-1">
      {periods.map((name) => (
        <button
          key={name}
          type="button"
          role="tab"
          aria-selected={name === active}
          onClick={() => setActive(name)}
          className={cn(
            "h-9 rounded-lg px-3 text-small font-medium text-muted-foreground",
            name === active && "bg-card font-semibold text-foreground shadow-card",
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

function Totals() {
  return (
    <div className="grid gap-4 md:grid-cols-[1.15fr_1fr]">
      <div className="inverse-ground rounded-xl p-5 text-inverse-foreground">
        <p className="text-small text-inverse-muted-foreground">Total Donasi</p>
        <p className="tabular mt-3 font-display text-display font-extrabold">
          {rupiah(totals.raised)}
        </p>
        <p className="mt-1 text-small text-inverse-muted-foreground">Total donasi terkumpul</p>
      </div>
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <p className="text-small text-muted-foreground">Jumlah Donasi</p>
        <p className="tabular mt-3 font-display text-display font-extrabold">
          {totals.donations.toLocaleString("id-ID")}
        </p>
        <p className="mt-1 text-small text-muted-foreground">
          <span className="font-semibold text-foreground">
            {totals.succeeded.toLocaleString("id-ID")}
          </span>{" "}
          Donasi berhasil dilakukan dari {totals.donations.toLocaleString("id-ID")}
        </p>
      </div>
    </div>
  );
}

/** The console's first screen: the period, the totals, what each campaign and each UTM brought. Static for now. */
export function DashboardPage() {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <div className="min-w-0 flex-1 px-4 py-6 lg:px-8 lg:py-8">
        <div className="mb-6 lg:hidden">
          <Logo />
        </div>
        <h1 className="font-display text-headline font-bold">Dashboard</h1>
        <p className="mt-1 text-small text-muted-foreground">
          Semua campaign · diperbarui {updatedAt}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PeriodTabs />
          <button
            type="button"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-small font-semibold"
          >
            <CalendarDays size={16} strokeWidth={1.75} aria-hidden /> {periodRange}
            <ChevronDown size={16} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        <div className="mt-5 space-y-6">
          <Totals />
          <CampaignAchievement />
          <UtmAchievement />
        </div>
      </div>
      <ActionPanel />
    </div>
  );
}
