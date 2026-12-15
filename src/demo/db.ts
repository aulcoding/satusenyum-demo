/* The demo's database: one JSON document in this browser's localStorage. It stands in for the
   Rails API on a static host (GitHub Pages), so a client can click through the real screens
   with nothing running anywhere. Photos a visitor uploads are stored as small data URLs. */

export type FundType = "zakat" | "infaq_sedekah" | "wakaf" | "general";
export type CampaignStatus = "draft" | "open" | "closed";
export type DonationStatus = "awaiting_transfer" | "awaiting_review" | "confirmed" | "rejected";

export type CampaignRow = {
  id: number;
  title: string;
  slug: string;
  story: string;
  fund_type: FundType;
  target_amount: number;
  status: CampaignStatus;
  cover_url: string | null;
  lock_version: number;
  created_at: string;
};

export type DonationRow = {
  id: number;
  token: string;
  campaign_id: number;
  status: DonationStatus;
  amount: number;
  unique_code: number;
  received_amount: number | null;
  hide_name: boolean;
  created_at: string;
  reviewed_at: string | null;
  proof: string | null;
  proof_uploaded_at: string | null;
  reviewed_by: string | null;
  donor: { name: string; email: string; phone: string };
};

export type UpdateRow = {
  id: number;
  campaign_id: number;
  body: string;
  created_at: string;
  photo_urls: string[];
};

export type Db = {
  version: number;
  nextId: number;
  campaigns: CampaignRow[];
  donations: DonationRow[];
  updates: UpdateRow[];
  signedIn: boolean;
};

export const ADMIN = {
  id: 1,
  email: "admin@demo.test",
  password: "demo1234",
  name: "Admin Demo",
  role: "admin",
  locale: "id",
};

export const BANK = {
  bank_name: "Bank Syariah Indonesia",
  account_number: "7123456789",
  account_holder: "Yayasan Contoh",
};

const KEY = "satusenyum-demo-db";
const VERSION = 1;
let cache: Db | null = null;

export function load(): Db {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Db) : null;
    if (parsed && parsed.version === VERSION) {
      cache = parsed;
      return parsed;
    }
  } catch {
    // A full or blocked store falls through to a fresh seed.
  }
  cache = seed();
  save();

  return cache;
}

export function save() {
  if (!cache) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Storage full: the demo keeps working from memory until the tab closes.
  }
}

export function reset() {
  cache = null;
  window.localStorage.removeItem(KEY);
}

export function nextId(db: Db) {
  db.nextId += 1;

  return db.nextId;
}

const DAY = 86_400_000;

function ago(days: number, hours = 0) {
  return new Date(Date.now() - days * DAY - hours * 3_600_000).toISOString();
}

function photo(name: string) {
  return `${import.meta.env.BASE_URL}demo/photos/${name}`;
}

function token() {
  return Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
}

function seed(): Db {
  const campaigns: CampaignRow[] = [
    [
      "Sumur bor untuk Desa Sukamaju",
      "sumur-bor-desa-sukamaju",
      "wakaf",
      75_000_000,
      "open",
      "children_by_a_water_pump.jpg",
    ],
    [
      "Zakat untuk 200 keluarga dhuafa",
      "zakat-200-keluarga",
      "zakat",
      40_000_000,
      "open",
      "children_in_window.jpg",
    ],
    [
      "Wakaf 1.000 Al-Qur'an untuk pelosok negeri",
      "quran-pelosok",
      "wakaf",
      50_000_000,
      "open",
      "children_walking_down_the_road.jpg",
    ],
    [
      "Zakat mal untuk guru ngaji kampung",
      "zakat-mal-guru-ngaji",
      "zakat",
      30_000_000,
      "open",
      "children_at_a_public_water_tap.jpg",
    ],
    [
      "Renovasi atap mushala",
      "renovasi-atap-mushala",
      "infaq_sedekah",
      25_000_000,
      "closed",
      "children_in_school.jpg",
    ],
    [
      "Beasiswa santri yatim",
      "beasiswa-santri-yatim",
      "general",
      60_000_000,
      "draft",
      "boy_at_a_school_desk.jpg",
    ],
  ].map(([title, slug, fund, target, status, file], index) => ({
    id: index + 1,
    title: title as string,
    slug: slug as string,
    story: `${title}. Setiap rupiah disalurkan langsung kepada penerima manfaat, dan kabar penyalurannya kami bagikan di halaman ini.\n\nTerima kasih untuk semua yang sudah berdonasi.`,
    fund_type: fund as FundType,
    target_amount: target as number,
    status: status as CampaignStatus,
    cover_url: photo(file as string),
    lock_version: 0,
    created_at: ago(40 - index * 5),
  }));

  const names = [
    "Siti Aisyah",
    "Budi Santoso",
    "Hamba Allah",
    "Rina Marlina",
    "Ahmad Fauzi",
    "Dewi Lestari",
    "Yusuf Hakim",
    "Nur Halimah",
  ];
  const amounts = [250_000, 100_000, 500_000, 50_000, 1_000_000, 150_000, 300_000, 75_000];
  const donations: DonationRow[] = [];
  let id = 100;
  const add = (
    campaignId: number,
    status: DonationStatus,
    who: number,
    days: number,
    extra: Partial<DonationRow> = {},
  ) => {
    id += 1;
    const amount = amounts[who % amounts.length];
    const code = 100 + ((id * 37) % 800);
    donations.push({
      id,
      token: token(),
      campaign_id: campaignId,
      status,
      amount,
      unique_code: code,
      received_amount: status === "confirmed" ? amount + code : null,
      hide_name: who % 3 === 2,
      created_at: ago(days),
      reviewed_at: status === "confirmed" || status === "rejected" ? ago(days, -2) : null,
      proof: null,
      proof_uploaded_at: status === "awaiting_transfer" ? null : ago(days, -1),
      reviewed_by: status === "confirmed" || status === "rejected" ? ADMIN.name : null,
      donor: {
        name: names[who % names.length],
        email: `donor${id}@contoh.test`,
        phone: `0812345${String(id).padStart(5, "0")}`,
      },
      ...extra,
    });
  };
  [1, 2, 3, 4, 5].forEach((campaignId) => {
    for (let index = 0; index < 5; index += 1)
      add(campaignId, "confirmed", index + campaignId, index * 3 + campaignId);
  });
  add(1, "awaiting_review", 1, 0);
  add(2, "awaiting_review", 4, 1);
  add(3, "awaiting_review", 6, 1);
  add(1, "awaiting_transfer", 3, 0);
  add(2, "awaiting_transfer", 5, 2);
  add(4, "rejected", 7, 6);

  const updates: UpdateRow[] = [
    {
      id: 201,
      campaign_id: 1,
      body: "Pengeboran tahap pertama selesai. Air sudah keluar di kedalaman 60 meter, warga mulai mengambil air bersih.",
      created_at: ago(2),
      photo_urls: [photo("children_at_a_public_water_tap.jpg")],
    },
    {
      id: 202,
      campaign_id: 2,
      body: "Paket zakat tahap pertama diterima 80 keluarga di tiga desa.",
      created_at: ago(5),
      photo_urls: [photo("children_in_window.jpg")],
    },
    {
      id: 203,
      campaign_id: 3,
      body: "Al-Qur'an gelombang pertama dikirim ke lima pesantren pelosok.",
      created_at: ago(9),
      photo_urls: [],
    },
  ];

  return { version: VERSION, nextId: 300, campaigns, donations, updates, signedIn: false };
}
