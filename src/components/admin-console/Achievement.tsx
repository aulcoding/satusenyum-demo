import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { rupiah } from "@/lib/rupiah";
import { cn } from "@/lib/utils";
import type { Slice } from "./data";
import { Donut } from "./Donut";

export type Column = { header: string; align?: "right"; mono?: boolean };

export type Row = {
  id: string;
  color: string;
  cells: ReactNode[];
};

const ownerOnly = "Hanya Admin Yayasan";

function percent(amount: number, sum: number) {
  return `${((amount / sum) * 100).toFixed(1).replace(".", ",")}%`;
}

function cellClass(column: Column) {
  return cn(
    "px-5 py-3.5",
    column.align === "right" && "text-right tabular",
    column.mono && "font-mono text-small",
  );
}

function headClass(column: Column) {
  return cn(
    "px-5 py-3",
    column.align === "right" && "text-right",
    column.align !== "right" && "text-left",
  );
}

/**
 * One "Capaian per …" card: a ring and its legend on top, the figures in a table below. The
 * first column of every row carries the swatch that ties it to its slice.
 */
export function Achievement({
  title,
  period,
  slices,
  mono = false,
  centre,
  columns,
  rows,
  total,
  extra,
}: {
  title: string;
  period: string;
  slices: Slice[];
  mono?: boolean;
  centre: { caption: string; value: string; detail: string };
  columns: Column[];
  rows: Row[];
  total: { donations: number; raised: number };
  extra?: ReactNode;
}) {
  const sum = slices.reduce((all, slice) => all + slice.amount, 0);
  const legendClass = cn("text-small", mono && "font-mono");

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="flex flex-wrap items-center gap-2 font-display text-subtitle font-bold">
            {title}
            <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-small font-medium text-muted-foreground">
              <Lock size={12} aria-hidden /> {ownerOnly}
            </span>
          </h2>
          <p className="text-small text-muted-foreground">{period}</p>
        </div>
        {extra}
      </div>
      <div className="flex flex-col items-center gap-8 px-5 py-8 md:flex-row md:justify-around">
        <Donut
          slices={slices}
          total={centre.value}
          caption={centre.caption}
          detail={centre.detail}
        />
        <ul className="w-full max-w-md space-y-3">
          {slices.map((slice) => (
            <li key={slice.id} className="flex items-center gap-3">
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-[3px]"
                style={{ background: slice.color }}
              />
              <span className={`min-w-0 flex-1 truncate ${legendClass}`}>{slice.label}</span>
              <span className="tabular text-small font-semibold">{percent(slice.amount, sum)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="overflow-x-auto border-t border-border">
        <table className="w-full text-body">
          <thead>
            <tr className="bg-muted text-eyebrow font-semibold tracking-wider text-muted-foreground uppercase">
              {columns.map((column) => (
                <th key={column.header} scope="col" className={headClass(column)}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                {row.cells.map((cell, index) => (
                  <td key={columns[index].header} className={cellClass(columns[index])}>
                    {index === 0 && (
                      <span className="flex items-start gap-3">
                        <span
                          aria-hidden
                          className="mt-1.5 size-2.5 shrink-0 rounded-[3px]"
                          style={{ background: row.color }}
                        />
                        <span>{cell}</span>
                      </span>
                    )}
                    {index !== 0 && cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-muted font-semibold">
              <td className="px-5 py-3.5" colSpan={columns.length - 2}>
                Total
              </td>
              <td className="tabular px-5 py-3.5 text-right">
                {total.donations.toLocaleString("id-ID")}
              </td>
              <td className="tabular px-5 py-3.5 text-right">{rupiah(total.raised)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
