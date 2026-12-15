import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { aCampaign, aDonation, renderApp } from "@/lib/render-app";
import { server } from "@/lib/test-server";
import { userEvent } from "@/lib/test-user";

const slug = "sumur-bor-desa-sukamaju";
const token = "q7Zk3mR9xWb2LpT8vN4c";

function refused(details: { field: string; message: string }[], code = "validation_failed") {
  return HttpResponse.json(
    { error: { code, message: "Data belum valid", details } },
    { status: 422 },
  );
}

function onTheForm(campaign = aCampaign()) {
  server.use(http.get(`/api/v1/campaigns/${slug}`, () => HttpResponse.json(campaign)));
  return renderApp(`/kampanye/${slug}/donasi`);
}

async function fill() {
  await userEvent.click(await screen.findByRole("button", { name: "Rp100.000" }));
  await userEvent.type(screen.getByLabelText("Nama lengkap"), "Siti Aminah");
  await userEvent.type(screen.getByLabelText("Nomor WhatsApp"), "081234567890");
  await userEvent.type(screen.getByLabelText("Email"), "siti@contoh.id");
}

describe("the donation form", () => {
  it("sends the details with both boxes unticked, then shows the exact total to transfer", async () => {
    const sent: unknown[] = [];
    server.use(
      http.post(`/api/v1/campaigns/${slug}/donations`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(aDonation(), { status: 201 });
      }),
    );
    const router = onTheForm();
    expect(
      await screen.findByRole("heading", { name: "Donasi untuk Sumur bor untuk Desa Sukamaju" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Hamba Allah/ })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: /kabar kampanye baru/ })).not.toBeChecked();
    await fill();
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));

    expect(await screen.findByText("Transfer tepat")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/donasi/${token}`);
    expect(sent).toEqual([
      {
        amount: 100_000,
        name: "Siti Aminah",
        phone: "081234567890",
        email: "siti@contoh.id",
        hide_name: false,
        news_consent: false,
      },
    ]);
  });

  it("puts each refusal under its own field, in the API's words, and keeps what was typed", async () => {
    server.use(
      http.post(`/api/v1/campaigns/${slug}/donations`, () =>
        refused([
          { field: "amount", message: "Masukkan nominal donasi." },
          { field: "name", message: "Masukkan nama kamu." },
          { field: "phone", message: "Nomor tidak valid. Gunakan format 08… atau +62…" },
          { field: "email", message: "Email tidak valid." },
        ]),
      ),
    );
    onTheForm();
    await userEvent.type(await screen.findByLabelText("Nomor WhatsApp"), "12345");
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));

    expect(await screen.findByText("Masukkan nominal donasi.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nama lengkap")).toHaveAccessibleDescription(
      "Masukkan nama kamu.",
    );
    expect(screen.getByLabelText("Nomor WhatsApp")).toHaveAccessibleDescription(
      "Nomor tidak valid. Gunakan format 08… atau +62…",
    );
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Email tidak valid.");
    expect(screen.getByLabelText("Nomor WhatsApp")).toHaveValue("12345");
  });

  it("says the donation failed when the server does, and keeps what was typed", async () => {
    server.use(
      http.post(
        `/api/v1/campaigns/${slug}/donations`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    onTheForm();
    await fill();
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));

    expect(await screen.findByText("Donasi gagal dibuat. Coba lagi.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("siti@contoh.id");
  });

  it("says the donation failed when the API refuses for no field (every code held)", async () => {
    server.use(
      http.post(`/api/v1/campaigns/${slug}/donations`, () => refused([], "codes_exhausted")),
    );
    onTheForm();
    await fill();
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));

    expect(await screen.findByText("Donasi gagal dibuat. Coba lagi.")).toBeInTheDocument();
  });

  it("goes to the closed campaign when it closed while the form was open", async () => {
    let campaign = aCampaign();
    server.use(
      http.get(`/api/v1/campaigns/${slug}`, () => HttpResponse.json(campaign)),
      http.post(`/api/v1/campaigns/${slug}/donations`, () => {
        campaign = aCampaign({ status: "closed" });
        return refused([], "campaign_closed");
      }),
    );
    const router = renderApp(`/kampanye/${slug}/donasi`);
    await fill();
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));

    expect(
      await screen.findByText(
        "Kampanye ini sudah ditutup. Terima kasih untuk semua yang sudah berdonasi.",
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/kampanye/${slug}`);
  });

  it("is not offered for a campaign that is already closed", async () => {
    const router = onTheForm(aCampaign({ status: "closed" }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/kampanye/${slug}`));
  });
});

describe("the donor's transfer page", () => {
  function onThePage(donation = aDonation()) {
    server.use(http.get(`/api/v1/donations/${token}`, () => HttpResponse.json(donation)));
    return renderApp(`/donasi/${token}`);
  }

  it("shows the total with its code marked, the account, and the deadline in WIB", async () => {
    onThePage();

    const heading = await screen.findByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Transfer tepatRp100.427");
    expect(within(heading).getByText("427")).toBeInTheDocument();
    expect(screen.getByText("7123456789")).toBeInTheDocument();
    expect(
      screen.getByText("Selesaikan transfer sebelum Selasa, 8 Desember 2026 pukul 14.32 WIB."),
    ).toBeInTheDocument();
  });

  it("an amount not in whole thousands: the total unmarked and no code note", async () => {
    onThePage(aDonation({ amount: 25_500, unique_code: 7, transfer_total: 25_507 }));

    const heading = await screen.findByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Transfer tepatRp25.507");
    expect(within(heading).queryByText("507")).not.toBeInTheDocument();
    expect(screen.queryByText(/3 angka terakhir/)).not.toBeInTheDocument();
  });

  it("copies the total as digits only, so it pastes into a bank app", async () => {
    const user = userEvent.setup();
    onThePage();
    await user.click(await screen.findByRole("button", { name: "Salin nominal" }));

    expect(await navigator.clipboard.readText()).toBe("100427");
    expect(screen.getByRole("button", { name: "Tersalin" })).toBeInTheDocument();
  });

  it("sends a proof and thanks the donor", async () => {
    server.use(
      http.post(`/api/v1/donations/${token}/proof`, () =>
        HttpResponse.json(aDonation({ status: "awaiting_review" })),
      ),
    );
    onThePage();
    await userEvent.upload(
      await screen.findByLabelText("Unggah bukti transfer"),
      new File(["x"], "bukti.jpg", { type: "image/jpeg" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Kirim bukti" }));

    expect(
      await screen.findByRole("heading", { name: "Terima kasih, Siti Aminah!" }),
    ).toBeInTheDocument();
  });

  it("refuses a file that is not a photo in the API's words", async () => {
    server.use(
      http.post(`/api/v1/donations/${token}/proof`, () =>
        refused([
          {
            field: "proof",
            message: "File harus berupa foto (JPG, PNG, atau WebP) maksimal 5 MB.",
          },
        ]),
      ),
    );
    onThePage();
    await userEvent.upload(
      await screen.findByLabelText("Unggah bukti transfer"),
      new File(["x"], "bukti.jpg", { type: "image/jpeg" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Kirim bukti" }));

    expect(
      await screen.findByText("File harus berupa foto (JPG, PNG, atau WebP) maksimal 5 MB."),
    ).toBeInTheDocument();
  });

  it("a proof sent from another tab first: says it arrived, then shows the thank-you", async () => {
    let donation = aDonation();
    server.use(
      http.get(`/api/v1/donations/${token}`, () => HttpResponse.json(donation)),
      http.post(`/api/v1/donations/${token}/proof`, () => {
        donation = aDonation({ status: "awaiting_review" });
        return HttpResponse.json(
          {
            error: {
              code: "conflict_detected",
              message: "Bukti transfer untuk donasi ini sudah kami terima.",
            },
          },
          { status: 409 },
        );
      }),
    );
    renderApp(`/donasi/${token}`);
    await userEvent.upload(
      await screen.findByLabelText("Unggah bukti transfer"),
      new File(["x"], "bukti.jpg", { type: "image/jpeg" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Kirim bukti" }));

    expect(screen.queryByText("Bukti gagal dikirim. Coba lagi.")).not.toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Terima kasih, Siti Aminah!" }),
    ).toBeInTheDocument();
  });

  it("copies nothing and claims nothing where the clipboard is refused", async () => {
    const user = userEvent.setup();
    onThePage();
    const button = await screen.findByRole("button", { name: "Salin nominal" });
    const writeText = navigator.clipboard.writeText;
    navigator.clipboard.writeText = () => Promise.reject(new Error("denied"));
    await user.click(button);
    navigator.clipboard.writeText = writeText;

    expect(screen.queryByRole("button", { name: "Tersalin" })).not.toBeInTheDocument();
  });

  it("past the 24 hours, says so and still takes a proof", async () => {
    onThePage(aDonation({ transfer_expired: true }));

    expect(await screen.findByText("Batas waktu transfer sudah lewat")).toBeInTheDocument();
    expect(screen.getByLabelText("Unggah bukti transfer")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Donasi lagi" })).toHaveAttribute(
      "href",
      `/kampanye/${slug}/donasi`,
    );
  });

  it("confirmed: the amount received and the campaign", async () => {
    onThePage(
      aDonation({
        status: "confirmed",
        received_amount: 100_427,
        reviewed_at: "2026-12-08T02:10:00Z",
      }),
    );

    expect(
      await screen.findByRole("heading", { name: "Donasimu sudah diterima" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Rp100\.427 untuk Sumur bor untuk Desa Sukamaju/)).toBeInTheDocument();
  });

  it("rejected: says so", async () => {
    onThePage(aDonation({ status: "rejected" }));

    expect(
      await screen.findByRole("heading", { name: "Donasi belum bisa kami konfirmasi" }),
    ).toBeInTheDocument();
  });

  it("an unknown link finds nothing", async () => {
    server.use(http.get("/api/v1/donations/12", () => new HttpResponse(null, { status: 404 })));
    renderApp("/donasi/12");

    expect(await screen.findByText("Halaman donasi tidak ditemukan.")).toBeInTheDocument();
  });
});
