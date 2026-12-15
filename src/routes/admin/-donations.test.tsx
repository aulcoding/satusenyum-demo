import { screen, waitFor, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/lib/auth-store";
import { anAdminDonation, renderApp } from "@/lib/render-app";
import { server } from "@/lib/test-server";
import { userEvent } from "@/lib/test-user";

const admin = { id: 1, email: "admin@contoh.id", name: "Admin", role: "admin", locale: "id" };

beforeEach(() => useAuthStore.setState({ currentUser: admin, hydrated: true }));

function listOf(rows: object[], waiting = rows.length, nextCursor: string | null = null) {
  return HttpResponse.json({
    data: rows,
    pagination: { next_cursor: nextCursor },
    waiting_count: waiting,
  });
}

function refused(status: number, code = "x", message = "x") {
  return HttpResponse.json({ error: { code, message } }, { status });
}

describe("the donation list", () => {
  it("opens on what waits to be checked, with how many", async () => {
    server.use(
      http.get("/api/v1/admin/donations", ({ request }) => {
        expect(new URL(request.url).searchParams.get("status")).toBe("awaiting_review");

        return listOf(
          [
            anAdminDonation(),
            anAdminDonation({
              id: 44,
              donor: { name: "Budi Santoso", email: "b@contoh.id", phone: "0812" },
            }),
          ],
          2,
        );
      }),
    );
    const router = renderApp("/admin/donasi");

    expect(await screen.findByText("Siti Aminah")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin/donasi");
    expect(screen.getByText("Budi Santoso")).toBeInTheDocument();
    expect(screen.getAllByText("Rp100.427")).toHaveLength(2);
    expect(screen.getAllByText("7 Des 2026, 14.32")[0]).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Menunggu dicek/ })).toHaveTextContent("2");
    expect(screen.getByRole("link", { name: /Menunggu dicek/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("a reviewed filter asks for that status and shows what arrived, not what was asked", async () => {
    server.use(
      http.get("/api/v1/admin/donations", ({ request }) => {
        expect(new URL(request.url).searchParams.get("status")).toBe("confirmed");

        return listOf([anAdminDonation({ status: "confirmed", received_amount: 100_000 })], 1);
      }),
    );
    renderApp("/admin/donasi?status=confirmed");

    expect(await screen.findByText("Rp100.000")).toBeInTheDocument();
    expect(screen.queryByText("Rp100.427")).not.toBeInTheDocument();
  });

  it("keeps the waiting count on its filter while another filter loads", async () => {
    server.use(
      http.get("/api/v1/admin/donations", async ({ request }) => {
        if (new URL(request.url).searchParams.get("status") === "confirmed") {
          await delay(300);

          return listOf([anAdminDonation({ status: "confirmed", received_amount: 100_000 })], 2);
        }

        return listOf([anAdminDonation()], 2);
      }),
    );
    renderApp("/admin/donasi");

    await screen.findByText("Siti Aminah");
    await userEvent.click(screen.getByRole("link", { name: /Dikonfirmasi/ }));

    expect(screen.getByLabelText("Memuat")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Menunggu dicek/ })).toHaveTextContent("2");
    expect(await screen.findByText("Rp100.000")).toBeInTheDocument();
  });

  it("an unknown filter falls back to what waits", async () => {
    server.use(http.get("/api/v1/admin/donations", () => listOf([])));
    renderApp("/admin/donasi?status=hapus");

    expect(
      await screen.findByText("Tidak ada donasi yang menunggu dicek. Santai dulu."),
    ).toBeInTheDocument();
  });

  it("says plainly when the list will not load", async () => {
    server.use(http.get("/api/v1/admin/donations", () => refused(500)));
    renderApp("/admin/donasi");

    expect(await screen.findByText("Daftar donasi gagal dimuat.")).toBeInTheDocument();
  });

  it("loads the next page only when asked", async () => {
    server.use(
      http.get("/api/v1/admin/donations", ({ request }) => {
        if (new URL(request.url).searchParams.get("after") === "c2") {
          return listOf(
            [
              anAdminDonation({
                id: 50,
                donor: { name: "Dewi Lestari", email: "d@contoh.id", phone: "0812" },
              }),
            ],
            2,
          );
        }

        return listOf([anAdminDonation()], 2, "c2");
      }),
    );
    renderApp("/admin/donasi");

    expect(await screen.findByText("Siti Aminah")).toBeInTheDocument();
    expect(screen.queryByText("Dewi Lestari")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Muat lebih banyak" }));
    expect(await screen.findByText("Dewi Lestari")).toBeInTheDocument();
  });

  it("the bar offers Donasi and Kampanye, and a campaign shows how many of its donations wait", async () => {
    server.use(
      http.get("/api/v1/admin/campaigns", () =>
        HttpResponse.json({
          data: [{ ...anCampaignRow(), waiting_count: 3 }],
          pagination: { next_cursor: null },
        }),
      ),
    );
    renderApp("/admin/kampanye");

    expect(await screen.findByText("3 menunggu dicek")).toBeInTheDocument();
    const bar = screen.getByRole("navigation", { name: "Admin" });
    expect(within(bar).getByRole("link", { name: "Donasi" })).toHaveAttribute(
      "href",
      "/admin/donasi",
    );
    expect(within(bar).getByRole("link", { name: "Kampanye" })).toHaveAttribute(
      "href",
      "/admin/kampanye",
    );
  });
});

function anCampaignRow() {
  return {
    lock_version: 0,
    id: 1,
    title: "Sumur bor untuk Desa Sukamaju",
    slug: "sumur-bor",
    story: "x",
    fund_type: "wakaf",
    target_amount: 75_000_000,
    raised_amount: 0,
    donation_count: 0,
    status: "open",
    cover_url: null,
  };
}

describe("checking one donation", () => {
  function showDonation(donation = anAdminDonation()) {
    server.use(http.get("/api/v1/admin/donations/:id", () => HttpResponse.json(donation)));
  }

  it("shows the proof, the total asked, who gave, and where it should have gone", async () => {
    showDonation(anAdminDonation({ hide_name: true }));
    renderApp("/admin/donasi/41");

    expect(await screen.findByText("Total yang diminta")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bukti transfer" })).toHaveAttribute(
      "src",
      "/api/v1/admin/donations/41/proof",
    );
    expect(screen.getByRole("link", { name: "Buka ukuran penuh" })).toHaveAttribute(
      "href",
      "/api/v1/admin/donations/41/proof",
    );
    // The code (the last three digits) is boxed, so the total reads across two elements.
    expect(screen.getByText("Total yang diminta").parentElement).toHaveTextContent("Rp100.427");
    expect(screen.getByText("081234567890")).toBeInTheDocument();
    expect(screen.getByText("Tampil sebagai Hamba Allah")).toBeInTheDocument();
    expect(
      screen.getByText("Senin, 7 Desember 2026 pukul 15.04", { exact: false }),
    ).toBeInTheDocument();
    expect(screen.getByText("7123456789")).toBeInTheDocument();
  });

  it("confirms with the amount that really arrived, and then reads as confirmed", async () => {
    let sent: unknown;
    showDonation();
    server.use(
      http.post("/api/v1/admin/donations/:id/confirmation", async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json(
          anAdminDonation({
            status: "confirmed",
            received_amount: 100_000,
            reviewed_at: "2026-12-08T02:10:00Z",
            reviewed_by: { name: "Admin" },
          }),
        );
      }),
    );
    renderApp("/admin/donasi/41");

    const field = await screen.findByLabelText("Jumlah yang masuk ke rekening");
    expect(field).toHaveValue("100.427");
    await userEvent.clear(field);
    await userEvent.type(field, "100000");
    expect(
      screen.getByText(/Jumlah ini berbeda dari yang diminta \(Rp100\.427\)/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Konfirmasi" }));

    expect(await screen.findByText(/Dikonfirmasi oleh Admin pada/)).toBeInTheDocument();
    expect(sent).toEqual({ received_amount: 100_000 });
    expect(screen.queryByRole("button", { name: "Konfirmasi" })).not.toBeInTheDocument();
  });

  it("puts a refused amount under its field, in the API's words", async () => {
    showDonation();
    server.use(
      http.post("/api/v1/admin/donations/:id/confirmation", () =>
        HttpResponse.json(
          {
            error: {
              code: "validation_failed",
              message: "x",
              details: [{ field: "received_amount", message: "Masukkan jumlah yang masuk." }],
            },
          },
          { status: 422 },
        ),
      ),
    );
    renderApp("/admin/donasi/41");

    await userEvent.clear(await screen.findByLabelText("Jumlah yang masuk ke rekening"));
    await userEvent.click(screen.getByRole("button", { name: "Konfirmasi" }));

    expect(await screen.findByText("Masukkan jumlah yang masuk.")).toBeInTheDocument();
    expect(screen.getByLabelText("Jumlah yang masuk ke rekening")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("asks before rejecting, and rejecting reads as rejected", async () => {
    let rejected = false;
    showDonation();
    server.use(
      http.post("/api/v1/admin/donations/:id/rejection", () => {
        rejected = true;

        return HttpResponse.json(
          anAdminDonation({
            status: "rejected",
            reviewed_at: "2026-12-08T02:10:00Z",
            reviewed_by: { name: "Admin" },
          }),
        );
      }),
    );
    renderApp("/admin/donasi/41");

    await userEvent.click(await screen.findByRole("button", { name: "Tolak" }));
    expect(rejected).toBe(false);
    expect(await screen.findByText(/Tolak donasi ini\?/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ya, tolak" }));

    expect(await screen.findByText(/Ditolak oleh Admin pada/)).toBeInTheDocument();
    expect(rejected).toBe(true);
  });

  it("says another admin got there first, in the API's words, and shows what they did", async () => {
    showDonation();
    server.use(
      http.post("/api/v1/admin/donations/:id/confirmation", () => {
        server.use(
          http.get("/api/v1/admin/donations/:id", () =>
            HttpResponse.json(
              anAdminDonation({
                status: "rejected",
                reviewed_at: "2026-12-08T02:10:00Z",
                reviewed_by: { name: "Dewi" },
              }),
            ),
          ),
        );

        return refused(409, "conflict_detected", "Donasi ini sudah dicek admin lain.");
      }),
    );
    renderApp("/admin/donasi/41");

    await userEvent.click(await screen.findByRole("button", { name: "Konfirmasi" }));

    expect(await screen.findByText(/Ditolak oleh Dewi pada/)).toBeInTheDocument();
    // The form is gone after the reload; the notice stays to say why.
    expect(screen.getByText("Donasi ini sudah dicek admin lain.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Konfirmasi" })).not.toBeInTheDocument();
  });

  it("says saving failed, and keeps the form for another try", async () => {
    showDonation();
    server.use(http.post("/api/v1/admin/donations/:id/confirmation", () => refused(500)));
    renderApp("/admin/donasi/41");

    await userEvent.click(await screen.findByRole("button", { name: "Konfirmasi" }));

    expect(await screen.findByText("Gagal menyimpan. Coba lagi.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Konfirmasi" })).toBeEnabled();
  });

  it("a donation past its 24 hours says so, with no proof and no way to confirm", async () => {
    showDonation(
      anAdminDonation({
        status: "awaiting_transfer",
        transfer_expired: true,
        proof_uploaded_at: null,
      }),
    );
    renderApp("/admin/donasi/41");

    expect(await screen.findByText("Batas waktu transfer sudah lewat.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Konfirmasi" })).not.toBeInTheDocument();
  });

  it("a donation still waiting for its transfer has no proof and no way to confirm", async () => {
    showDonation(anAdminDonation({ status: "awaiting_transfer", proof_uploaded_at: null }));
    renderApp("/admin/donasi/41");

    expect(await screen.findByText("Donatur belum mengunggah bukti transfer.")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Bukti transfer" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Konfirmasi" })).not.toBeInTheDocument();
  });

  it("says an unknown donation was not found, and a failed load can be retried", async () => {
    server.use(http.get("/api/v1/admin/donations/:id", () => refused(404)));
    renderApp("/admin/donasi/999");
    expect(await screen.findByText("Donasi tidak ditemukan.")).toBeInTheDocument();
  });

  it("shows a load error with a way to retry", async () => {
    let calls = 0;
    server.use(
      http.get("/api/v1/admin/donations/:id", () => {
        calls += 1;
        if (calls === 1) return refused(500);

        return HttpResponse.json(anAdminDonation());
      }),
    );
    renderApp("/admin/donasi/41");

    expect(await screen.findByText("Donasi gagal dimuat.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    await waitFor(() => expect(screen.getByText("Total yang diminta")).toBeInTheDocument());
  });
});
