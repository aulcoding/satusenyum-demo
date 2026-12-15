import { useState } from "react";
import { rupiah } from "@/lib/rupiah";
import { cn } from "@/lib/utils";
import { Achievement, type Column, type Row } from "./Achievement";
import { campaigns, periodRange, sliceColors, totals, utm, type Slice, type UtmRow } from "./data";

const period = `Periode ${periodRange} (30 hari)`;
const OTHERS_FROM = 5;

function colorOf(index: number) {
  return sliceColors[Math.min(index, sliceColors.length - 1)];
}

export function CampaignAchievement() {
  const slices: Slice[] = campaigns.map((campaign, index) => ({
    id: campaign.title,
    label: campaign.title,
    color: colorOf(index),
    amount: campaign.raised,
  }));
  const columns: Column[] = [
    { header: "Campaign" },
    { header: "Donasi berhasil", align: "right" },
    { header: "Terkumpul", align: "right" },
  ];
  const rows: Row[] = campaigns.map((campaign, index) => ({
    id: campaign.title,
    color: colorOf(index),
    cells: [
      <>
        <span className="block font-semibold">{campaign.title}</span>
        <span className="block text-small text-muted-foreground">{campaign.owner}</span>
      </>,
      campaign.donations.toLocaleString("id-ID"),
      <span key="raised" className="font-semibold">
        {rupiah(campaign.raised)}
      </span>,
    ],
  }));

  return (
    <Achievement
      title="Capaian per campaign"
      period={period}
      slices={slices}
      centre={{
        caption: "Total terkumpul",
        value: rupiah(totals.raised),
        detail: `${campaigns.length} campaign`,
      }}
      columns={columns}
      rows={rows}
      total={{ donations: totals.succeeded, raised: totals.raised }}
    />
  );
}

const views = ["Source & Medium", "Source", "Medium"] as const;
type View = (typeof views)[number];

type Group = { key: string; cells: string[]; donations: number; raised: number };

function fieldOf(view: View): keyof UtmRow {
  if (view === "Source") return "source";

  return "medium";
}

function firstHeader(view: View) {
  if (view === "Medium") return "Medium";

  return "Source";
}

function group(view: View): Group[] {
  if (view === "Source & Medium") {
    return utm.map((row) => ({
      key: `${row.source}/${row.medium}`,
      cells: [row.source, row.medium],
      donations: row.donations,
      raised: row.raised,
    }));
  }
  const field = fieldOf(view);
  const merged = new Map<string, Group>();
  for (const row of utm) {
    const name = row[field] as string;
    const seen = merged.get(name) ?? { key: name, cells: [name], donations: 0, raised: 0 };
    seen.donations += row.donations;
    seen.raised += row.raised;
    merged.set(name, seen);
  }

  return [...merged.values()].sort((left, right) => right.raised - left.raised);
}

function ViewTabs({ view, onPick }: { view: View; onPick: (next: View) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Kelompokkan menurut"
      className="flex gap-1 rounded-lg bg-muted p-1"
    >
      {views.map((name) => (
        <button
          key={name}
          type="button"
          role="tab"
          aria-selected={name === view}
          onClick={() => onPick(name)}
          className={cn(
            "h-9 rounded-md px-3 text-small font-medium text-muted-foreground",
            name === view && "bg-card font-semibold text-foreground shadow-card",
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function UtmAchievement() {
  const [view, setView] = useState<View>("Source & Medium");
  const groups = group(view);
  const shown = groups.slice(0, OTHERS_FROM);
  const rest = groups.slice(OTHERS_FROM);
  const slices: Slice[] = shown.map((entry, index) => ({
    id: entry.key,
    label: entry.cells.join(" / "),
    color: colorOf(index),
    amount: entry.raised,
  }));
  if (rest.length > 0) {
    slices.push({
      id: "others",
      label: `Lainnya (${rest.length})`,
      color: sliceColors[sliceColors.length - 1],
      amount: rest.reduce((all, entry) => all + entry.raised, 0),
    });
  }
  const columns: Column[] = [{ header: firstHeader(view), mono: true }];
  if (view === "Source & Medium") columns.push({ header: "Medium", mono: true });
  columns.push(
    { header: "Donasi berhasil", align: "right" },
    { header: "Terkumpul", align: "right" },
  );
  const rows: Row[] = groups.map((entry, index) => ({
    id: entry.key,
    color: colorOf(index),
    cells: [
      ...entry.cells,
      entry.donations.toLocaleString("id-ID"),
      <span key="raised" className="font-semibold">
        {rupiah(entry.raised)}
      </span>,
    ],
  }));

  return (
    <Achievement
      title="Capaian per UTM Source & Medium"
      period={period}
      slices={slices}
      mono
      centre={{
        caption: "Total terkumpul",
        value: rupiah(totals.raised),
        detail: `${groups.length} kombinasi`,
      }}
      columns={columns}
      rows={rows}
      total={{ donations: totals.succeeded, raised: totals.raised }}
      extra={<ViewTabs view={view} onPick={setView} />}
    />
  );
}
