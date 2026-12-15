/* Static figures for the admin console's first screen, until the API serves them. */

export type Slice = { id: string; label: string; color: string; amount: number };

// The five chart grounds, from the design system: deep green, green, the pale tint of the green,
// brown and grey. `Lainnya` takes the lightest grey.
export const sliceColors = [
  "var(--inverse)",
  "var(--primary)",
  "color-mix(in srgb, var(--primary) 25%, var(--card))",
  "var(--chart-3)",
  "color-mix(in srgb, var(--muted-foreground) 70%, var(--card))",
  "color-mix(in srgb, var(--muted-foreground) 22%, var(--card))",
];

export const periods = ["Hari ini", "7 hari", "30 hari", "Tahun ini"] as const;
export const periodRange = "18 Okt – 16 Nov 2026";
export const updatedAt = "16 Nov 2026 · 10:30 WIB";

export const totals = { raised: 184650312, donations: 1284, succeeded: 1052 };

export const campaigns = [
  {
    title: "Gaza Lapar, Kita Tidak Bisa Diam",
    owner: "Al Hijrah Peduli",
    donations: 412,
    raised: 68240518,
  },
  {
    title: "Sediakan Sumur untuk Gaza",
    owner: "Al Hijrah Peduli",
    donations: 286,
    raised: 51918402,
  },
  {
    title: "Zakat untuk Penghafal Al-Qur'an",
    owner: "Al Hijrah Peduli",
    donations: 162,
    raised: 29475000,
  },
  {
    title: "Sedekah Al-Qur'an Atas Nama Orang Tua",
    owner: "Al Hijrah Peduli",
    donations: 131,
    raised: 22666080,
  },
  {
    title: "Renovasi Masjid Desa Terdampak Banjir",
    owner: "Yayasan Mitra Sejahtera",
    donations: 61,
    raised: 12350312,
  },
];

export type UtmRow = { source: string; medium: string; donations: number; raised: number };

export const utm: UtmRow[] = [
  { source: "facebook", medium: "paid_social", donations: 318, raised: 52410226 },
  { source: "instagram", medium: "paid_social", donations: 204, raised: 33906118 },
  { source: "google", medium: "cpc", donations: 171, raised: 30512400 },
  { source: "(direct)", medium: "(none)", donations: 93, raised: 24148303 },
  { source: "whatsapp", medium: "broadcast", donations: 118, raised: 21344900 },
  { source: "tiktok", medium: "paid_social", donations: 96, raised: 14208315 },
  { source: "instagram", medium: "organic", donations: 52, raised: 8120050 },
];

export type Action = {
  count: number;
  tone: "info" | "warning" | "neutral";
  title: string;
  text: string;
  verb: string;
};

export const actions: Action[] = [
  {
    count: 2,
    tone: "info",
    title: "Campaign mitra menunggu review",
    text: "Setujui atau kembalikan ke Draft",
    verb: "Review",
  },
  {
    count: 3,
    tone: "warning",
    title: "Bukti transfer menunggu konfirmasi",
    text: "Cocokkan mutasi, lalu tandai Success",
    verb: "Periksa",
  },
  {
    count: 4,
    tone: "neutral",
    title: "Transfer Waiting lebih dari 24 jam",
    text: "Cek mutasi bank secara manual",
    verb: "Buka",
  },
  {
    count: 1,
    tone: "info",
    title: "Mutasi dengan nominal kembar",
    text: "Tentukan donasi yang sesuai",
    verb: "Tinjau",
  },
  {
    count: 5,
    tone: "warning",
    title: "Panduan bayar belum dikirim",
    text: "Donasi Waiting yang belum dihubungi",
    verb: "Kirim",
  },
  {
    count: 3,
    tone: "neutral",
    title: "Reminder belum dikirim",
    text: "Panduan bayar terkirim, belum dibayar",
    verb: "Kirim",
  },
  {
    count: 2,
    tone: "neutral",
    title: "Pesan sukses belum dikirim",
    text: "Donasi Success tanpa ucapan terima kasih",
    verb: "Kirim",
  },
];
