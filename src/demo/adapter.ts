import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import {
  ADMIN,
  BANK,
  load,
  nextId,
  save,
  type CampaignRow,
  type Db,
  type DonationRow,
  type FundType,
} from "./db";
import { toDataUrl } from "./image";

/* An axios adapter that answers the API's endpoints from the browser's own database (db.ts),
   in the same shapes api/docs/openapi/v1.yaml documents. Installed by api-client.ts in the
   demo build only. It keeps the rules a client can see: validation messages, the unique code,
   the 24 hour transfer window, optimistic locking (409) and the admin guard (401). */

const FUND_TYPES: FundType[] = ["zakat", "infaq_sedekah", "wakaf", "general"];
const HOUR = 3_600_000;
const PAGE = 10;
const HIDDEN_NAME = "Hamba Allah";
const LATENCY_MS = 120;

class Refusal extends Error {
  status: number;
  code: string;
  details?: { field: string; code: string; message: string }[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: { field: string; code: string; message: string }[],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const notFound = () => new Refusal(404, "resource_missing", "Data tidak ditemukan");
const unauthenticated = () => new Refusal(401, "unauthenticated", "Silakan masuk terlebih dahulu");
const invalid = (details: { field: string; message: string }[]) =>
  new Refusal(
    422,
    "validation_failed",
    "Data belum valid",
    details.map((detail) => ({ ...detail, code: "invalid" })),
  );

type Body = Record<string, string | string[] | File[] | undefined>;
type Request = {
  db: Db;
  params: Record<string, string>;
  query: Record<string, unknown>;
  body: Body;
};
type Handler = (request: Request) => unknown | Promise<unknown>;
type Result = { status: number; data?: unknown };

/* ── shapes ── */

function raisedOf(db: Db, campaignId: number) {
  return db.donations
    .filter((row) => row.campaign_id === campaignId && row.status === "confirmed")
    .reduce((sum, row) => sum + (row.received_amount ?? 0), 0);
}

function campaignJson(db: Db, row: CampaignRow, withWaiting = false) {
  const confirmed = db.donations.filter(
    (donation) => donation.campaign_id === row.id && donation.status === "confirmed",
  );
  const { created_at: _createdAt, ...rest } = row;
  const json = { ...rest, raised_amount: raisedOf(db, row.id), donation_count: confirmed.length };
  if (!withWaiting) return json;

  return {
    ...json,
    waiting_count: db.donations.filter(
      (donation) => donation.campaign_id === row.id && donation.status === "awaiting_review",
    ).length,
  };
}

function expired(row: DonationRow) {
  return row.status === "awaiting_transfer" && Date.now() >= Date.parse(row.created_at) + 24 * HOUR;
}

function deadline(row: DonationRow) {
  return new Date(Date.parse(row.created_at) + 24 * HOUR).toISOString();
}

function campaignOf(db: Db, row: DonationRow) {
  const found = db.campaigns.find((campaign) => campaign.id === row.campaign_id);
  if (!found) throw notFound();

  return found;
}

function donationJson(db: Db, row: DonationRow) {
  const campaign = campaignOf(db, row);

  return {
    token: row.token,
    status: row.status,
    amount: row.amount,
    unique_code: row.unique_code,
    transfer_total: row.amount + row.unique_code,
    received_amount: row.received_amount,
    hide_name: row.hide_name,
    reviewed_at: row.reviewed_at,
    created_at: row.created_at,
    transfer_deadline: deadline(row),
    transfer_expired: expired(row),
    campaign: { title: campaign.title, slug: campaign.slug },
    bank_account: BANK,
    donor: { name: row.donor.name, email: row.donor.email },
  };
}

function adminDonationJson(db: Db, row: DonationRow) {
  const campaign = campaignOf(db, row);

  return {
    id: row.id,
    status: row.status,
    amount: row.amount,
    unique_code: row.unique_code,
    transfer_total: row.amount + row.unique_code,
    received_amount: row.received_amount,
    hide_name: row.hide_name,
    created_at: row.created_at,
    reviewed_at: row.reviewed_at,
    transfer_deadline: deadline(row),
    transfer_expired: expired(row),
    proof_uploaded_at: row.proof_uploaded_at,
    reviewed_by: row.reviewed_by && { name: row.reviewed_by },
    campaign: {
      id: campaign.id,
      title: campaign.title,
      slug: campaign.slug,
      fund_type: campaign.fund_type,
    },
    bank_account: BANK,
    donor: row.donor,
  };
}

function page<T>(rows: T[], query: Record<string, unknown>, limit = PAGE) {
  const wanted = Number(query.limit);
  const size = Number.isInteger(wanted) && wanted > 0 ? Math.min(wanted, 50) : limit;
  const start = Number(query.after ?? 0);
  if (!Number.isInteger(start) || start < 0) {
    throw new Refusal(400, "invalid_cursor", "Halaman tidak valid atau sudah kedaluwarsa");
  }
  const data = rows.slice(start, start + size);
  const more = start + size < rows.length;

  return { data, pagination: { next_cursor: more ? String(start + size) : null } };
}

const newestFirst = <T extends { id: number }>(rows: T[]) =>
  [...rows].sort((left, right) => right.id - left.id);

function visibleCampaign(db: Db, slug: string) {
  const found = db.campaigns.find(
    (campaign) => campaign.slug === slug && campaign.status !== "draft",
  );
  if (!found) throw notFound();

  return found;
}

function requireAdmin(db: Db) {
  if (!db.signedIn) throw unauthenticated();
}

function text(body: Body, field: string) {
  const value = body[field];

  return typeof value === "string" ? value.trim() : "";
}

async function firstImage(body: Body, field: string) {
  const files = (body[field] ?? body[`${field}[]`]) as File[] | undefined;
  const file = Array.isArray(files) ? files[0] : undefined;
  if (!file || typeof file === "string") return null;
  if (!file.type.startsWith("image/")) {
    throw invalid([{ field, message: "harus berupa gambar (JPG, PNG atau WebP)" }]);
  }

  return toDataUrl(file);
}

/* ── campaigns, public ── */

const listCampaigns: Handler = ({ db, query }) => {
  let rows = newestFirst(db.campaigns.filter((campaign) => campaign.status !== "draft"));
  if (query.fund_type) {
    if (!FUND_TYPES.includes(query.fund_type as FundType)) {
      throw new Refusal(400, "invalid_parameter", "Ada data yang nilainya tidak diterima");
    }
    rows = rows.filter((campaign) => campaign.fund_type === query.fund_type);
  }
  const result = page(rows, query);

  return { ...result, data: result.data.map((row) => campaignJson(db, row)) };
};

const showCampaign: Handler = ({ db, params }) =>
  campaignJson(db, visibleCampaign(db, params.slug));

const campaignDonors: Handler = ({ db, params, query }) => {
  const campaign = visibleCampaign(db, params.slug);
  const rows = db.donations
    .filter((row) => row.campaign_id === campaign.id && row.status === "confirmed")
    .sort(
      (left, right) => Date.parse(right.reviewed_at ?? "") - Date.parse(left.reviewed_at ?? ""),
    );
  const result = page(rows, query);

  return {
    ...result,
    data: result.data.map((row) => {
      let name = row.donor.name;
      if (row.hide_name) name = HIDDEN_NAME;

      return {
        id: row.id,
        name,
        received_amount: row.received_amount,
        reviewed_at: row.reviewed_at,
      };
    }),
  };
};

const impact: Handler = ({ db }) => {
  const confirmed = db.donations.filter((row) => row.status === "confirmed");
  const byFund = { zakat: 0, infaq_sedekah: 0, wakaf: 0, general: 0 };
  confirmed.forEach((row) => {
    byFund[campaignOf(db, row).fund_type] += row.received_amount ?? 0;
  });

  return {
    open_campaigns: db.campaigns.filter((campaign) => campaign.status === "open").length,
    confirmed_donations: confirmed.length,
    donors: new Set(confirmed.map((row) => row.donor.email)).size,
    raised_amount: confirmed.reduce((sum, row) => sum + (row.received_amount ?? 0), 0),
    raised_by_fund_type: byFund,
  };
};

const feed: Handler = ({ db, query }) => {
  const rows = newestFirst(db.updates).filter((update) => {
    const campaign = db.campaigns.find((found) => found.id === update.campaign_id);

    return campaign && campaign.status !== "draft";
  });
  const result = page(rows, query);

  return {
    ...result,
    data: result.data.map((update) => {
      const campaign = db.campaigns.find((found) => found.id === update.campaign_id)!;
      const { campaign_id: _campaignId, ...rest } = update;

      return { ...rest, campaign_title: campaign.title, campaign_slug: campaign.slug };
    }),
  };
};

const campaignUpdates: Handler = ({ db, params, query }) => {
  const campaign = visibleCampaign(db, params.slug);
  const result = page(
    newestFirst(db.updates.filter((update) => update.campaign_id === campaign.id)),
    query,
  );

  return {
    ...result,
    data: result.data.map(({ campaign_id: _campaignId, ...rest }) => rest),
  };
};

/* ── donations, public ── */

const PHONE = /^(08|\+62)\d+$/;

function pickCode(db: Db, amount: number) {
  const taken = new Set(
    db.donations
      .filter(
        (row) =>
          row.status === "awaiting_review" || (row.status === "awaiting_transfer" && !expired(row)),
      )
      .map((row) => row.amount + row.unique_code),
  );
  for (let tries = 0; tries < 200; tries += 1) {
    const code = 1 + Math.floor(Math.random() * 999);
    if (!taken.has(amount + code)) return code;
  }

  return null;
}

const createDonation: Handler = ({ db, params, body }) => {
  const campaign = visibleCampaign(db, params.slug);
  const problems: { field: string; message: string }[] = [];
  const amountText = text(body, "amount");
  const amount = Number(amountText);
  if (!/^\d+$/.test(amountText) || amount < 1)
    problems.push({ field: "amount", message: "harus berupa angka bulat lebih dari 0" });
  if (amount > 1_000_000_000_000) problems.push({ field: "amount", message: "terlalu besar" });
  const name = text(body, "name");
  if (!name) problems.push({ field: "name", message: "wajib diisi" });
  if (name.length > 100)
    problems.push({ field: "name", message: "terlalu panjang (maksimal 100 karakter)" });
  const email = text(body, "email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    problems.push({ field: "email", message: "tidak valid" });
  const phone = text(body, "phone").replace(/[\s-]/g, "");
  if (!PHONE.test(phone) || phone.length < 9 || phone.length > 15)
    problems.push({ field: "phone", message: "harus nomor Indonesia (08… atau +62…)" });
  if (problems.length > 0) throw invalid(problems);
  if (campaign.status !== "open") {
    throw new Refusal(
      422,
      "campaign_closed",
      "Kampanye ini sudah ditutup. Terima kasih untuk semua yang sudah berdonasi.",
    );
  }
  const code = pickCode(db, amount);
  if (!code) throw new Refusal(422, "codes_exhausted", "Donasi gagal dibuat. Coba lagi.");

  const row: DonationRow = {
    id: nextId(db),
    token: Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12),
    campaign_id: campaign.id,
    status: "awaiting_transfer",
    amount,
    unique_code: code,
    received_amount: null,
    hide_name: text(body, "hide_name") === "true",
    created_at: new Date().toISOString(),
    reviewed_at: null,
    proof: null,
    proof_uploaded_at: null,
    reviewed_by: null,
    donor: { name, email, phone },
  };
  db.donations.push(row);

  return { status: 201, data: donationJson(db, row) } satisfies Result;
};

function donationByToken(db: Db, token: string) {
  const row = db.donations.find((found) => found.token === token);
  if (!row) throw notFound();

  return row;
}

const showDonation: Handler = ({ db, params }) =>
  donationJson(db, donationByToken(db, params.token));

const sendProof: Handler = async ({ db, params, body }) => {
  const row = donationByToken(db, params.token);
  if (row.proof_uploaded_at) {
    throw new Refusal(
      409,
      "proof_already_sent",
      "Bukti transfer untuk donasi ini sudah kami terima.",
    );
  }
  const proof = await firstImage(body, "proof");
  if (!proof) throw invalid([{ field: "proof", message: "wajib dipilih" }]);
  row.proof = proof;
  row.proof_uploaded_at = new Date().toISOString();
  row.status = "awaiting_review";

  return donationJson(db, row);
};

/* ── session ── */

const publicUser = () => {
  const { password: _password, ...user } = ADMIN;

  return user;
};

const login: Handler = ({ db, body }) => {
  if (
    text(body, "identifier").toLowerCase() !== ADMIN.email ||
    text(body, "password") !== ADMIN.password
  ) {
    throw new Refusal(401, "unauthenticated", "Email atau kata sandi salah");
  }
  db.signedIn = true;

  return { status: 201, data: { data: { ...publicUser(), token: "demo" } } } satisfies Result;
};

const me: Handler = ({ db }) => {
  requireAdmin(db);

  return { data: publicUser() };
};

const logout: Handler = ({ db }) => {
  db.signedIn = false;

  return { status: 204 } satisfies Result;
};

/* ── admin ── */

const dashboard: Handler = ({ db }) => {
  requireAdmin(db);
  const waiting = db.donations.filter((row) => row.status === "awaiting_review");
  const confirmed = db.donations.filter((row) => row.status === "confirmed");
  const oldest = [...waiting].sort(
    (left, right) => Date.parse(left.created_at) - Date.parse(right.created_at),
  )[0];

  return {
    waiting_count: waiting.length,
    oldest_waiting_at: oldest?.created_at ?? null,
    raised_total: confirmed.reduce((sum, row) => sum + (row.received_amount ?? 0), 0),
    raised_week: confirmed
      .filter((row) => Date.now() - Date.parse(row.reviewed_at ?? "") <= 7 * 24 * HOUR)
      .reduce((sum, row) => sum + (row.received_amount ?? 0), 0),
    campaigns: newestFirst(db.campaigns.filter((campaign) => campaign.status !== "draft")).map(
      (row) => campaignJson(db, row),
    ),
    latest: [...confirmed]
      .sort(
        (left, right) => Date.parse(right.reviewed_at ?? "") - Date.parse(left.reviewed_at ?? ""),
      )
      .slice(0, 5)
      .map((row) => ({
        id: row.id,
        donor_name: row.donor.name,
        campaign_title: campaignOf(db, row).title,
        received_amount: row.received_amount,
        confirmed_at: row.reviewed_at,
      })),
  };
};

const adminCampaigns: Handler = ({ db, query }) => {
  requireAdmin(db);
  const result = page(newestFirst(db.campaigns), query);

  return { ...result, data: result.data.map((row) => campaignJson(db, row, true)) };
};

function adminCampaign(db: Db, id: string) {
  const found = db.campaigns.find((campaign) => campaign.id === Number(id));
  if (!found) throw notFound();

  return found;
}

const showAdminCampaign: Handler = ({ db, params }) => {
  requireAdmin(db);

  return campaignJson(db, adminCampaign(db, params.id), true);
};

function campaignProblems(db: Db, body: Body, current?: CampaignRow, partial = false) {
  const problems: { field: string; message: string }[] = [];
  const has = (field: string) => !partial || body[field] !== undefined;
  if (has("title")) {
    const title = text(body, "title");
    if (!title) problems.push({ field: "title", message: "wajib diisi" });
    if (title.length > 120)
      problems.push({ field: "title", message: "terlalu panjang (maksimal 120 karakter)" });
  }
  if (has("slug")) {
    const slug = text(body, "slug");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
      problems.push({ field: "slug", message: "tidak valid" });
    else if (db.campaigns.some((campaign) => campaign.slug === slug && campaign.id !== current?.id))
      problems.push({ field: "slug", message: "sudah dipakai" });
  }
  if (has("story") && !text(body, "story"))
    problems.push({ field: "story", message: "wajib diisi" });
  if (has("fund_type") && !FUND_TYPES.includes(text(body, "fund_type") as FundType))
    problems.push({ field: "fund_type", message: "tidak valid" });
  if (has("target_amount") && !/^[1-9]\d*$/.test(text(body, "target_amount")))
    problems.push({ field: "target_amount", message: "harus berupa angka bulat lebih dari 0" });
  if (
    partial &&
    body.status !== undefined &&
    !["draft", "open", "closed"].includes(text(body, "status"))
  )
    problems.push({ field: "status", message: "tidak valid" });

  return problems;
}

const createCampaign: Handler = async ({ db, body }) => {
  requireAdmin(db);
  const problems = campaignProblems(db, body);
  const cover = await firstImage(body, "cover");
  if (!cover) problems.push({ field: "cover", message: "wajib dipilih" });
  if (problems.length > 0) throw invalid(problems);
  const row: CampaignRow = {
    id: nextId(db),
    title: text(body, "title"),
    slug: text(body, "slug"),
    story: text(body, "story"),
    fund_type: text(body, "fund_type") as FundType,
    target_amount: Number(text(body, "target_amount")),
    status: "draft",
    cover_url: cover,
    lock_version: 0,
    created_at: new Date().toISOString(),
  };
  db.campaigns.push(row);

  return { status: 201, data: campaignJson(db, row, true) } satisfies Result;
};

const updateCampaign: Handler = async ({ db, params, body }) => {
  requireAdmin(db);
  const row = adminCampaign(db, params.id);
  if (Number(text(body, "lock_version")) !== row.lock_version) {
    throw new Refusal(
      409,
      "conflict_detected",
      "Kampanye ini baru saja diubah di tempat lain. Muat ulang untuk melihat yang terbaru.",
    );
  }
  const problems = campaignProblems(db, body, row, true);
  const cover = await firstImage(body, "cover");
  if (problems.length > 0) throw invalid(problems);
  (["title", "slug", "story", "fund_type", "status"] as const).forEach((field) => {
    if (body[field] !== undefined) Object.assign(row, { [field]: text(body, field) });
  });
  if (body.target_amount !== undefined) row.target_amount = Number(text(body, "target_amount"));
  if (cover) row.cover_url = cover;
  row.lock_version += 1;

  return campaignJson(db, row, true);
};

const createUpdate: Handler = async ({ db, params, body }) => {
  requireAdmin(db);
  const campaign = adminCampaign(db, params.campaign_id);
  const message = text(body, "body");
  if (!message) throw invalid([{ field: "body", message: "wajib diisi" }]);
  const files = [
    ...((body.photos as File[] | undefined) ?? []),
    ...((body["photos[]"] as File[] | undefined) ?? []),
  ];
  const photos = await Promise.all(
    files.filter((file) => typeof file !== "string").map((file) => toDataUrl(file, 900)),
  );
  const row = {
    id: nextId(db),
    campaign_id: campaign.id,
    body: message,
    created_at: new Date().toISOString(),
    photo_urls: photos,
  };
  db.updates.push(row);
  const { campaign_id: _campaignId, ...json } = row;

  return { status: 201, data: json } satisfies Result;
};

const adminDonations: Handler = ({ db, query }) => {
  requireAdmin(db);
  const status = String(query.status ?? "awaiting_review");
  if (!["awaiting_transfer", "awaiting_review", "confirmed", "rejected"].includes(status)) {
    throw invalid([{ field: "status", message: "tidak valid" }]);
  }
  const oldestFirst = status === "awaiting_review" || status === "awaiting_transfer";
  const rows = db.donations
    .filter((row) => row.status === status)
    .sort(
      (left, right) =>
        (Date.parse(left.created_at) - Date.parse(right.created_at)) * (oldestFirst ? 1 : -1),
    );
  const result = page(rows, query, 20);

  return {
    ...result,
    data: result.data.map((row) => adminDonationJson(db, row)),
    waiting_count: db.donations.filter((row) => row.status === "awaiting_review").length,
  };
};

function adminDonation(db: Db, id: string) {
  const row = db.donations.find((found) => found.id === Number(id));
  if (!row) throw notFound();

  return row;
}

const showAdminDonation: Handler = ({ db, params }) => {
  requireAdmin(db);

  return adminDonationJson(db, adminDonation(db, params.id));
};

function review(
  db: Db,
  row: DonationRow,
  status: "confirmed" | "rejected",
  received: number | null,
) {
  if (row.status === "confirmed" || row.status === "rejected") {
    throw new Refusal(409, "already_reviewed", "Donasi ini sudah dicek admin lain.");
  }
  row.status = status;
  row.received_amount = received;
  row.reviewed_at = new Date().toISOString();
  row.reviewed_by = ADMIN.name;

  return adminDonationJson(db, row);
}

const confirmDonation: Handler = ({ db, params, body }) => {
  requireAdmin(db);
  const row = adminDonation(db, params.id);
  const received = Number(body.received_amount);
  if (!Number.isInteger(received) || received < 1) {
    throw invalid([{ field: "received_amount", message: "harus berupa angka bulat lebih dari 0" }]);
  }

  return review(db, row, "confirmed", received);
};

const rejectDonation: Handler = ({ db, params }) => {
  requireAdmin(db);

  return review(db, adminDonation(db, params.id), "rejected", null);
};

/* ── routing ── */

const routes: [string, RegExp, Handler][] = [
  ["GET", /^\/api\/v1\/health$/, () => ({ status: "ok", version: "demo" })],
  ["GET", /^\/api\/v1\/campaigns$/, listCampaigns],
  ["GET", /^\/api\/v1\/campaigns\/(?<slug>[^/]+)$/, showCampaign],
  ["GET", /^\/api\/v1\/campaigns\/(?<slug>[^/]+)\/donations$/, campaignDonors],
  ["POST", /^\/api\/v1\/campaigns\/(?<slug>[^/]+)\/donations$/, createDonation],
  ["GET", /^\/api\/v1\/campaigns\/(?<slug>[^/]+)\/updates$/, campaignUpdates],
  ["GET", /^\/api\/v1\/donations\/(?<token>[^/]+)$/, showDonation],
  ["POST", /^\/api\/v1\/donations\/(?<token>[^/]+)\/proof$/, sendProof],
  ["GET", /^\/api\/v1\/updates$/, feed],
  ["GET", /^\/api\/v1\/impact$/, impact],
  ["POST", /^\/api\/v1\/admin\/campaigns\/(?<campaign_id>[^/]+)\/updates$/, createUpdate],
  ["GET", /^\/api\/v1\/admin\/dashboard$/, dashboard],
  ["GET", /^\/api\/v1\/admin\/campaigns$/, adminCampaigns],
  ["POST", /^\/api\/v1\/admin\/campaigns$/, createCampaign],
  ["GET", /^\/api\/v1\/admin\/campaigns\/(?<id>[^/]+)$/, showAdminCampaign],
  ["PATCH", /^\/api\/v1\/admin\/campaigns\/(?<id>[^/]+)$/, updateCampaign],
  ["GET", /^\/api\/v1\/admin\/donations$/, adminDonations],
  ["GET", /^\/api\/v1\/admin\/donations\/(?<id>[^/]+)$/, showAdminDonation],
  ["POST", /^\/api\/v1\/admin\/donations\/(?<id>[^/]+)\/confirmation$/, confirmDonation],
  ["POST", /^\/api\/v1\/admin\/donations\/(?<id>[^/]+)\/rejection$/, rejectDonation],
  ["POST", /^\/auth\/login$/, login],
  ["GET", /^\/auth\/me$/, me],
  ["DELETE", /^\/auth\/session$/, logout],
];

function pathOf(config: InternalAxiosRequestConfig) {
  const joined = `${config.baseURL ?? ""}${config.url ?? ""}`.replace(/^https?:\/\/[^/]+/, "");

  return joined.replace(/\?.*$/, "").replace(/^\/auth\/auth\//, "/auth/");
}

function parseBody(data: unknown): Body {
  if (data instanceof FormData) {
    const body: Body = {};
    data.forEach((value, key) => {
      if (value instanceof File) {
        body[key] = [...((body[key] as File[] | undefined) ?? []), value];
      } else {
        body[key] = value;
      }
    });

    return body;
  }
  if (typeof data === "string" && data) {
    try {
      const parsed = JSON.parse(data) as Record<string, unknown>;

      return Object.fromEntries(
        Object.entries(parsed).map(([key, value]) => [key, String(value ?? "")]),
      );
    } catch {
      return {};
    }
  }

  return {};
}

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  return { data, status, statusText: String(status), headers: {}, config, request: {} };
}

/** The adapter itself: finds the route, runs it against the database, saves, answers. */
export async function demoAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  await new Promise((resolve) => window.setTimeout(resolve, LATENCY_MS));
  const method = (config.method ?? "get").toUpperCase();
  const path = pathOf(config);
  const db = load();

  try {
    const route = routes.find(([verb, pattern]) => verb === method && pattern.test(path));
    if (!route) throw notFound();
    const params = route[1].exec(path)?.groups ?? {};
    const outcome = await route[2]({
      db,
      params,
      query: (config.params ?? {}) as Record<string, unknown>,
      body: parseBody(config.data),
    });
    save();
    if (
      outcome &&
      typeof outcome === "object" &&
      "status" in outcome &&
      Object.keys(outcome).every((key) => key === "status" || key === "data")
    ) {
      const result = outcome as Result;

      return respond(config, result.status, result.data);
    }

    return respond(config, 200, outcome);
  } catch (caught) {
    if (!(caught instanceof Refusal)) throw caught;
    const error = {
      error: {
        code: caught.code,
        message: caught.message,
        field: null,
        details: caught.details ?? null,
      },
    };
    const response = respond(config, caught.status, error);
    throw new AxiosError(caught.message, "ERR_BAD_REQUEST", config, response.request, response);
  }
}
