import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { institution } from "@/lib/institution";
import { aCampaign, aFeedUpdate, anImpact, renderApp } from "@/lib/render-app";
import { server } from "@/lib/test-server";
import { userEvent } from "@/lib/test-user";

// The client's values are set at build time; here each test sets what it needs.
vi.mock("@/lib/institution", () => ({
  institution: { name: undefined, contactUrl: undefined, instagramUrl: undefined },
}));

afterEach(() => {
  institution.contactUrl = undefined;
  institution.instagramUrl = undefined;
});

function listPage(data: object[], nextCursor: string | null = null) {
  return HttpResponse.json({ data, pagination: { next_cursor: nextCursor } });
}

// The home page asks for three things; a test overrides the one it is about.
function homeServer({
  campaigns = [aCampaign()],
  updates = [aFeedUpdate()],
  impact = anImpact(),
}: { campaigns?: object[]; updates?: object[]; impact?: object } = {}) {
  server.use(
    http.get("/api/v1/campaigns", () => listPage(campaigns)),
    http.get("/api/v1/updates", () => listPage(updates)),
    http.get("/api/v1/impact", () => HttpResponse.json(impact)),
  );
}

function four() {
  return [1, 2, 3, 4].map((id) =>
    aCampaign({ id, slug: `kampanye-${id}`, title: `Kampanye ${id}`, donation_count: id * 10 }),
  );
}

function row() {
  return within(document.getElementById("kampanye") as HTMLElement);
}

describe("the public frame", () => {
  it("names the brand in the header and the footer", async () => {
    homeServer();
    renderApp("/");

    // The header lockup (one image of a mark and lettering) and the footer's full logo.
    expect(await screen.findAllByRole("img", { name: "Alhijrah Peduli" })).toHaveLength(2);
  });

  it("leaves the WhatsApp and Instagram links out until the client's values are set", async () => {
    homeServer();
    renderApp("/");
    await screen.findAllByRole("img", { name: "Alhijrah Peduli" });

    expect(screen.queryByRole("link", { name: "WhatsApp" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Hubungi kami" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Instagram" })).not.toBeInTheDocument();
  });

  it("shows them, opening in a new tab, when they are set", async () => {
    institution.contactUrl = "https://wa.me/6281200000000";
    institution.instagramUrl = "https://instagram.com/contoh";
    homeServer();
    renderApp("/");

    const contact = await screen.findAllByRole("link", { name: "Hubungi kami" });
    expect(contact[0]).toHaveAttribute("href", "https://wa.me/6281200000000");
    expect(contact[0]).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "WhatsApp" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute(
      "href",
      "https://instagram.com/contoh",
    );
  });

  it("links the footer's fund types to the open campaigns of that type", async () => {
    homeServer();
    renderApp("/");

    const link = await screen.findByRole("link", { name: "Wakaf" });
    expect(link).toHaveAttribute("href", "/?jenis=wakaf#kampanye");
  });
});

describe("the front page", () => {
  it("features the newest three and does not repeat them in the row", async () => {
    homeServer({ campaigns: four() });
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Kampanye 1" })).toBeInTheDocument();
    expect(row().queryByRole("heading", { name: "Kampanye 1" })).not.toBeInTheDocument();
    expect(row().getByRole("heading", { name: "Kampanye 4" })).toBeInTheDocument();
    expect(row().getByText("40 donasi")).toBeInTheDocument();
    expect(
      row().getByRole("progressbar", { name: "Terkumpul Rp48.320.456 dari Rp75.000.000" }),
    ).toBeInTheDocument();
  });

  it("shows the featured campaign with its total in words and a way to donate", async () => {
    homeServer();
    renderApp("/");

    expect(
      await screen.findAllByRole("heading", { name: "Sumur bor untuk Desa Sukamaju" }),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByRole("progressbar", { name: "Terkumpul Rp48.320.456 dari Rp75.000.000" }),
    ).not.toHaveLength(0);
    expect(
      screen
        .getAllByRole("link", { name: "Donasi sekarang" })
        .map((link) => link.getAttribute("href")),
    ).toContain("/kampanye/sumur-bor-desa-sukamaju/donasi");
  });

  it("loads the next page only when asked", async () => {
    server.use(
      http.get("/api/v1/campaigns", ({ request }) => {
        if (new URL(request.url).searchParams.get("after") === "c2") {
          return listPage([aCampaign({ id: 5, slug: "kelima", title: "Kampanye 5" })]);
        }
        return listPage(four(), "c2");
      }),
      http.get("/api/v1/updates", () => listPage([])),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
    );
    renderApp("/");

    await userEvent.click(await screen.findByRole("button", { name: "Muat lebih banyak" }));

    expect(await row().findByRole("heading", { name: "Kampanye 5" })).toBeInTheDocument();
    expect(row().getByRole("heading", { name: "Kampanye 4" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Muat lebih banyak" })).not.toBeInTheDocument();
  });

  it("filters the row by fund type from a chip, the featured ones staying the newest of all", async () => {
    const asked: (string | null)[] = [];
    server.use(
      http.get("/api/v1/campaigns", ({ request }) => {
        const type = new URL(request.url).searchParams.get("fund_type");
        asked.push(type);
        if (type === "zakat") {
          return listPage([
            aCampaign({ id: 9, slug: "zakat", title: "Zakat 200 keluarga", fund_type: "zakat" }),
          ]);
        }
        return listPage(four());
      }),
      http.get("/api/v1/updates", () => listPage([])),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
    );
    renderApp("/");
    await screen.findByRole("heading", { name: "Kampanye 4" });

    await userEvent.click(row().getByRole("button", { name: "Zakat" }));

    expect(await row().findByRole("heading", { name: "Zakat 200 keluarga" })).toBeInTheDocument();
    expect(row().queryByRole("heading", { name: "Kampanye 4" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Kampanye 1" })).toBeInTheDocument();
    expect(asked).toContain("zakat");
    expect(row().getByRole("button", { name: "Zakat" })).toHaveAttribute("aria-pressed", "true");
  });

  it("opens already filtered from a link such as the footer's", async () => {
    const asked: (string | null)[] = [];
    server.use(
      http.get("/api/v1/campaigns", ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("fund_type"));
        return listPage(four());
      }),
      http.get("/api/v1/updates", () => listPage([])),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
    );
    renderApp("/?jenis=wakaf");

    await waitFor(() => expect(asked).toContain("wakaf"));
    expect(await row().findByRole("button", { name: "Wakaf" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("ignores an unknown fund type in the address", async () => {
    homeServer();
    renderApp("/?jenis=kurban");

    await screen.findAllByRole("heading", { name: "Sumur bor untuk Desa Sukamaju" });
    expect(row().getByRole("button", { name: "Semua" })).toHaveAttribute("aria-pressed", "true");
  });

  it("says so when a fund type has no open campaign, and keeps the chips", async () => {
    server.use(
      http.get("/api/v1/campaigns", ({ request }) => {
        if (new URL(request.url).searchParams.get("fund_type") === "general") return listPage([]);
        return listPage(four());
      }),
      http.get("/api/v1/updates", () => listPage([])),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
    );
    renderApp("/?jenis=general");

    expect(await screen.findByText("Belum ada kampanye umum yang dibuka.")).toBeInTheDocument();
    expect(row().getByRole("button", { name: "Zakat" })).toBeInTheDocument();
  });

  it("says so when nothing is open, with no featured section", async () => {
    homeServer({ campaigns: [] });
    renderApp("/");

    expect(
      await screen.findByText("Belum ada kampanye yang dibuka. Kembali lagi nanti, ya."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Yang baru dibuka")).not.toBeInTheDocument();
  });

  it("offers a retry when the list fails, and the retry works", async () => {
    let calls = 0;
    server.use(
      http.get("/api/v1/campaigns", () => {
        calls += 1;
        if (calls === 1) return new HttpResponse(null, { status: 500 });
        return listPage([aCampaign()]);
      }),
      http.get("/api/v1/updates", () => listPage([])),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
    );
    renderApp("/");

    expect(await screen.findByText("Kampanye gagal dimuat.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(
      await screen.findAllByRole("heading", { name: "Sumur bor untuk Desa Sukamaju" }),
    ).not.toHaveLength(0);
  });

  it("lists the latest updates, each leading to its campaign", async () => {
    homeServer();
    renderApp("/");

    const link = await screen.findByRole("link", {
      name: /Alhamdulillah, pengeboran sudah mencapai 60 meter/,
    });
    expect(link).toHaveAttribute("href", "/kampanye/sumur-bor-desa-sukamaju");
    expect(link).toHaveTextContent("8 Desember 2026");
  });

  it("leaves the updates out, with no message, when there is none or the request failed", async () => {
    server.use(
      http.get("/api/v1/campaigns", () => listPage([aCampaign()])),
      http.get("/api/v1/updates", () => new HttpResponse(null, { status: 500 })),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact())),
    );
    renderApp("/");

    await screen.findByText("Dampak bersama");
    expect(screen.queryByText("Kabar dari lapangan")).not.toBeInTheDocument();
  });

  it("shows the impact numbers", async () => {
    homeServer();
    renderApp("/");

    expect(await screen.findByText("Dampak bersama")).toBeInTheDocument();
    expect(screen.getByText("2.291", { selector: ".sr-only" })).toBeInTheDocument();
    expect(screen.getByText("227.014.418", { selector: ".sr-only" })).toBeInTheDocument();
    expect(screen.getByText("Rupiah terkumpul")).toBeInTheDocument();
  });

  it("leaves the impact out, with no message, before the first confirmed donation or when it failed", async () => {
    homeServer({ impact: anImpact({ confirmed_donations: 0 }) });
    renderApp("/");

    await screen.findByText("Kabar dari lapangan");
    expect(screen.queryByText("Dampak bersama")).not.toBeInTheDocument();
  });
});

describe("a campaign page", () => {
  it("offers to donate on an open campaign", async () => {
    server.use(http.get("/api/v1/campaigns/:slug", () => HttpResponse.json(aCampaign())));
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    expect(
      await screen.findByRole("heading", { name: "Sumur bor untuk Desa Sukamaju" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Donasi sekarang" })).toHaveAttribute(
      "href",
      "/kampanye/sumur-bor-desa-sukamaju/donasi",
    );
  });

  it("lists the donors newest first, a hidden name as Hamba Allah, and pages on request", async () => {
    server.use(
      http.get("/api/v1/campaigns/:slug", () => HttpResponse.json(aCampaign())),
      http.get("/api/v1/campaigns/:slug/donations", ({ request }) => {
        if (new URL(request.url).searchParams.get("after") === "d2") {
          return listPage([
            {
              id: 3,
              name: "Budi Santoso",
              received_amount: 100_088,
              reviewed_at: "2026-12-05T03:00:00Z",
            },
          ]);
        }

        return listPage(
          [
            {
              id: 1,
              name: "Siti Aminah",
              received_amount: 250_123,
              reviewed_at: new Date().toISOString(),
            },
            {
              id: 2,
              name: "Hamba Allah",
              received_amount: 1_000_457,
              reviewed_at: new Date().toISOString(),
            },
          ],
          "d2",
        );
      }),
    );
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    expect(await screen.findByRole("heading", { name: "Donatur (312)" })).toBeInTheDocument();
    expect(await screen.findByText("Siti Aminah")).toBeInTheDocument();
    expect(screen.getByText("Hamba Allah")).toBeInTheDocument();
    expect(screen.getByText("Rp1.000.457")).toBeInTheDocument();
    expect(screen.queryByText("Budi Santoso")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lihat donatur lainnya" }));
    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lihat donatur lainnya" })).not.toBeInTheDocument();
  });

  it("says the donor list failed without saying the campaign did", async () => {
    server.use(
      http.get("/api/v1/campaigns/:slug", () => HttpResponse.json(aCampaign())),
      http.get("/api/v1/campaigns/:slug/donations", () =>
        HttpResponse.json({ error: { code: "x", message: "x" } }, { status: 500 }),
      ),
    );
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    expect(await screen.findByText("Daftar donatur gagal dimuat.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sumur bor untuk Desa Sukamaju" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Kampanye gagal dimuat.")).not.toBeInTheDocument();
  });

  it("invites the first donation when there is none", async () => {
    server.use(
      http.get("/api/v1/campaigns/:slug", () =>
        HttpResponse.json(aCampaign({ donation_count: 0 })),
      ),
      http.get("/api/v1/campaigns/:slug/donations", () => listPage([])),
    );
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    expect(await screen.findByText("Belum ada donasi. Jadilah yang pertama.")).toBeInTheDocument();
  });

  it("says a closed campaign is closed, and offers no way to donate", async () => {
    server.use(
      http.get("/api/v1/campaigns/:slug", () => HttpResponse.json(aCampaign({ status: "closed" }))),
    );
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    expect(
      await screen.findByText(
        "Kampanye ini sudah ditutup. Terima kasih untuk semua yang sudah berdonasi.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Donasi sekarang" })).not.toBeInTheDocument();
  });

  it("says an unknown address was not found", async () => {
    server.use(
      http.get("/api/v1/campaigns/:slug", () =>
        HttpResponse.json({ error: { code: "not_found", message: "x" } }, { status: 404 }),
      ),
    );
    renderApp("/kampanye/tidak-ada");

    expect(await screen.findByText("Kampanye tidak ditemukan.")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Lihat kampanye lain" })).toHaveAttribute(
        "href",
        "/",
      ),
    );
  });
});
