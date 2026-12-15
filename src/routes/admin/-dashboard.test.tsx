import { screen, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/lib/auth-store";
import { aDashboard, renderApp } from "@/lib/render-app";
import { server } from "@/lib/test-server";
import { userEvent } from "@/lib/test-user";

const admin = { id: 1, email: "admin@contoh.id", name: "Admin", role: "admin", locale: "id" };

beforeEach(() => useAuthStore.setState({ currentUser: admin, hydrated: true }));

function summary(body = aDashboard()) {
  server.use(http.get("/api/v1/admin/dashboard", () => HttpResponse.json(body)));
}

describe("the admin dashboard", () => {
  it("is the admin's home, and shows the four blocks", async () => {
    summary();
    renderApp("/admin");

    expect(await screen.findByRole("heading", { name: "Ringkasan", level: 1 })).toBeInTheDocument();
    expect(await screen.findByText("3 donasi")).toBeInTheDocument();
    expect(screen.getByText("Tertua 3 jam yang lalu")).toBeInTheDocument();
    expect(screen.getByText("Rp179.366.245")).toBeInTheDocument();
    expect(screen.getByText("Rp2.483.327")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Per kampanye" })).toBeInTheDocument();
    expect(screen.getByText("Sumur bor untuk Desa Sukamaju")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Donasi terbaru" })).toBeInTheDocument();
    expect(screen.getByText("Rina Wijaya")).toBeInTheDocument();
    expect(screen.getByText("Rp100.002")).toBeInTheDocument();
  });

  it("shows a loading state while the summary is on its way, and no figures yet", async () => {
    server.use(
      http.get("/api/v1/admin/dashboard", async () => {
        await delay(200);

        return HttpResponse.json(aDashboard());
      }),
    );
    renderApp("/admin");

    expect(await screen.findByLabelText("Memuat")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Total terkumpul")).not.toBeInTheDocument();
    expect(await screen.findByText("Total terkumpul")).toBeInTheDocument();
  });

  it("says how long the oldest has waited, even when it is yesterday's", async () => {
    summary(
      aDashboard({ oldest_waiting_at: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString() }),
    );
    renderApp("/admin");

    expect(await screen.findByText("Tertua kemarin")).toBeInTheDocument();
  });

  it("sends the waiting block to the donations waiting to be checked", async () => {
    summary();
    summarizeDonations();
    const router = renderApp("/admin");
    await userEvent.click(await screen.findByRole("link", { name: /Menunggu dicek/ }));

    expect(router.state.location.pathname).toBe("/admin/donasi");
    expect(router.state.location.search).toEqual({ status: "awaiting_review" });
  });

  it("opens a campaign and a confirmed donation from their rows", async () => {
    summary();
    const router = renderApp("/admin");
    const campaign = await screen.findByRole("link", { name: /Sumur bor untuk Desa Sukamaju/ });
    expect(campaign).toHaveAttribute("href", "/admin/kampanye/1");

    const donation = screen.getByRole("link", { name: /Rina Wijaya/ });
    expect(donation).toHaveAttribute("href", "/admin/donasi/41");
    expect(router.state.location.pathname).toBe("/admin");
  });

  it("says nothing waits, without a link or an age", async () => {
    summary(aDashboard({ waiting_count: 0, oldest_waiting_at: null }));
    renderApp("/admin");

    expect(
      await screen.findByText("Tidak ada donasi yang menunggu dicek. Santai dulu."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Tertua/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Menunggu dicek/ })).not.toBeInTheDocument();
  });

  it("says so when there is no campaign and no confirmed donation yet", async () => {
    summary(aDashboard({ campaigns: [], latest: [], raised_total: 0, raised_week: 0 }));
    renderApp("/admin");

    expect(await screen.findByText("Belum ada kampanye.")).toBeInTheDocument();
    expect(screen.getByText("Belum ada donasi yang dikonfirmasi.")).toBeInTheDocument();
    expect(screen.getAllByText("Rp0")).toHaveLength(2);
  });

  it("shows one error, and no half-drawn blocks, when the summary cannot be read", async () => {
    server.use(http.get("/api/v1/admin/dashboard", () => new HttpResponse(null, { status: 500 })));
    renderApp("/admin");

    expect(await screen.findByText("Ringkasan gagal dimuat.")).toBeInTheDocument();
    expect(screen.queryByText("Total terkumpul")).not.toBeInTheDocument();
  });

  it("has three tabs, and only the dashboard is current on its own page", async () => {
    summary();
    renderApp("/admin");
    const nav = await screen.findByRole("navigation", { name: "Admin" });

    expect(within(nav).getByRole("link", { name: "Ringkasan" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Donasi" })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: "Kampanye" })).not.toHaveAttribute("aria-current");
  });
});

function summarizeDonations() {
  server.use(
    http.get("/api/v1/admin/donations", () =>
      HttpResponse.json({ data: [], pagination: { next_cursor: null }, waiting_count: 0 }),
    ),
  );
}
