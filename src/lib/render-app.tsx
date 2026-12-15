import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { routeTree } from "@/routeTree.gen";
import type {
  AdminDashboard,
  AdminDonation,
  Campaign,
  CampaignUpdate,
  Donation,
  FeedUpdate,
  Impact,
} from "@/services/generated/api.schemas";

/**
 * Tests only: the whole app at one address, with the real routes and a fresh
 * query cache, so each test talks to msw through the same code the browser does.
 */
export function renderApp(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}

/** Tests only: an open wakaf campaign, overridable field by field. */
export function aCampaign(overrides: Partial<Campaign> = {}): Campaign {
  return {
    lock_version: 0,
    id: 1,
    title: "Sumur bor untuk Desa Sukamaju",
    slug: "sumur-bor-desa-sukamaju",
    story: "Warga berjalan 3 km untuk air bersih.",
    fund_type: "wakaf",
    target_amount: 75_000_000,
    raised_amount: 48_320_456,
    donation_count: 312,
    status: "open",
    cover_url: null,
    ...overrides,
  };
}

/** Tests only: a fresh donation waiting for its transfer of Rp100.427, overridable. */
export function aDonation(overrides: Partial<Donation> = {}): Donation {
  return {
    token: "q7Zk3mR9xWb2LpT8vN4c",
    status: "awaiting_transfer",
    amount: 100_000,
    unique_code: 427,
    transfer_total: 100_427,
    received_amount: null,
    hide_name: false,
    reviewed_at: null,
    created_at: "2026-12-07T07:32:00Z",
    transfer_deadline: "2026-12-08T07:32:00Z",
    transfer_expired: false,
    campaign: { title: "Sumur bor untuk Desa Sukamaju", slug: "sumur-bor-desa-sukamaju" },
    bank_account: {
      bank_name: "Bank Syariah Indonesia",
      account_number: "7123456789",
      account_holder: "Yayasan Contoh",
    },
    donor: { name: "Siti Aminah", email: "siti@contoh.id" },
    ...overrides,
  };
}

/** Tests only: a donation with its proof in, waiting for an admin, overridable. */
export function anAdminDonation(overrides: Partial<AdminDonation> = {}): AdminDonation {
  return {
    id: 41,
    status: "awaiting_review",
    amount: 100_000,
    unique_code: 427,
    transfer_total: 100_427,
    received_amount: null,
    hide_name: false,
    created_at: "2026-12-07T07:32:00Z",
    reviewed_at: null,
    transfer_deadline: "2026-12-08T07:32:00Z",
    transfer_expired: false,
    proof_uploaded_at: "2026-12-07T08:04:00Z",
    reviewed_by: null,
    campaign: {
      id: 1,
      title: "Sumur bor untuk Desa Sukamaju",
      slug: "sumur-bor-desa-sukamaju",
      fund_type: "wakaf",
    },
    bank_account: {
      bank_name: "Bank Syariah Indonesia",
      account_number: "7123456789",
      account_holder: "Yayasan Contoh",
    },
    donor: { name: "Siti Aminah", email: "siti@contoh.id", phone: "081234567890" },
    ...overrides,
  };
}

/** Tests only: an update with no photo, overridable. */
export function anUpdate(overrides: Partial<CampaignUpdate> = {}): CampaignUpdate {
  return {
    id: 1,
    body: "Alhamdulillah, air sudah keluar dari sumur kedua.",
    created_at: "2026-12-08T03:00:00Z",
    photo_urls: [],
    ...overrides,
  };
}

/** Tests only: the admin's summary page, with one waiting donation and one confirmed, overridable. */
export function aDashboard(overrides: Partial<AdminDashboard> = {}): AdminDashboard {
  return {
    waiting_count: 3,
    oldest_waiting_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    raised_total: 179_366_245,
    raised_week: 2_483_327,
    campaigns: [aCampaign()],
    latest: [
      {
        id: 41,
        donor_name: "Rina Wijaya",
        campaign_title: "Zakat untuk 200 keluarga",
        received_amount: 100_002,
        confirmed_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      },
    ],
    ...overrides,
  };
}

/** Tests only: an update as the home page lists it, across campaigns, overridable. */
export function aFeedUpdate(overrides: Partial<FeedUpdate> = {}): FeedUpdate {
  return {
    id: 31,
    body: "Alhamdulillah, pengeboran sudah mencapai 60 meter.",
    created_at: "2026-12-08T03:00:00Z",
    photo_urls: [],
    campaign_title: "Sumur bor untuk Desa Sukamaju",
    campaign_slug: "sumur-bor-desa-sukamaju",
    ...overrides,
  };
}

/** Tests only: the home page's impact numbers, overridable. */
export function anImpact(overrides: Partial<Impact> = {}): Impact {
  return {
    open_campaigns: 6,
    confirmed_donations: 2291,
    donors: 1746,
    raised_amount: 227_014_418,
    raised_by_fund_type: {
      zakat: 140_151_339,
      infaq_sedekah: 16_662_621,
      wakaf: 70_200_458,
      general: 0,
    },
    ...overrides,
  };
}
