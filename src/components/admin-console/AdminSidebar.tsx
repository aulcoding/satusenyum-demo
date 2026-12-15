import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Boxes,
  FileText,
  Flag,
  Heart,
  History,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  SlidersHorizontal,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const itemClass =
  "flex h-10 items-center gap-3 rounded-lg px-3 text-small font-medium text-muted-foreground";

type Item = { label: string; Icon: LucideIcon; badge?: number } & (
  { to: "/admin/dasbor" | "/admin/donasi" | "/admin/kampanye" } | { to?: undefined }
);

const items: Item[] = [
  { label: "Dashboard", Icon: LayoutDashboard, to: "/admin/dasbor" },
  { label: "Data Donasi", Icon: Heart, to: "/admin/donasi" },
  { label: "Campaigns", Icon: Flag, to: "/admin/kampanye", badge: 2 },
  { label: "Penyaluran", Icon: Boxes },
  { label: "Kategori", Icon: Tag },
  { label: "Artikel", Icon: FileText },
  { label: "Pengguna", Icon: Users },
  { label: "Log aktivitas", Icon: History },
  { label: "Settings", Icon: SlidersHorizontal },
];

function Badge({ count }: { count: number }) {
  return (
    <span className="ml-auto inline-flex size-5 items-center justify-center rounded-full bg-inverse text-xs font-semibold text-inverse-foreground">
      {count}
    </span>
  );
}

function Entry({ item }: { item: Item }) {
  const content = (
    <>
      <item.Icon size={20} strokeWidth={1.75} aria-hidden />
      {item.label}
      {item.badge && <Badge count={item.badge} />}
    </>
  );

  // Pages that do not exist yet are shown, not linked.
  if (!item.to) {
    return (
      <span className={cn(itemClass, "cursor-default")} aria-disabled="true">
        {content}
      </span>
    );
  }

  return (
    <Link
      to={item.to}
      className={cn(
        itemClass,
        "hover:text-foreground data-[status=active]:bg-card data-[status=active]:font-semibold data-[status=active]:text-foreground data-[status=active]:shadow-card",
      )}
      activeProps={{ "aria-current": "page" }}
    >
      {content}
    </Link>
  );
}

/** The console's left rail: the account, the pages, the dark-mode note and the signed-in user. */
export function AdminSidebar() {
  return (
    <aside className="sticky top-0 hidden h-svh w-[216px] shrink-0 flex-col border-r border-border bg-muted/60 p-3 lg:flex">
      <div className="flex items-center gap-3 px-1 py-2">
        <span className="flex size-10 items-center justify-center rounded-lg bg-inverse text-small font-bold text-inverse-foreground">
          AH
        </span>
        <span className="leading-tight">
          <span className="block text-small font-bold">Al Hijrah Peduli</span>
          <span className="block text-xs text-muted-foreground">Dashboard Tim</span>
        </span>
      </div>
      <nav aria-label="Menu admin" className="mt-4 flex flex-1 flex-col gap-1">
        <span className={cn(itemClass, "cursor-default")} aria-disabled="true">
          <PanelLeftClose size={20} strokeWidth={1.75} aria-hidden /> Sembunyikan menu
        </span>
        {items.map((item) => (
          <Entry key={item.label} item={item} />
        ))}
      </nav>
      <div className="space-y-1">
        <div className={cn(itemClass, "justify-between")}>
          <span className="flex items-center gap-3">
            <Moon size={20} strokeWidth={1.75} aria-hidden /> Mode gelap
          </span>
          <span className="flex h-5 w-9 items-center rounded-full bg-input/60 px-0.5" aria-hidden>
            <span className="size-4 rounded-full bg-card shadow-card" />
          </span>
        </div>
        <Link to="/" className={cn(itemClass, "hover:text-foreground")}>
          <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden /> Lihat situs
        </Link>
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-border bg-card p-2.5">
          <span className="flex size-8 items-center justify-center rounded-full bg-muted text-small font-semibold">
            D
          </span>
          <span className="leading-tight">
            <span className="block text-small font-semibold">Dewi Lestari</span>
            <span className="block text-xs text-muted-foreground">Admin Yayasan Utama</span>
          </span>
        </div>
      </div>
    </aside>
  );
}
