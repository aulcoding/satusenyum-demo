import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/lib/auth-store";
import { aCampaign, anUpdate, renderApp } from "@/lib/render-app";
import { server } from "@/lib/test-server";
import { userEvent } from "@/lib/test-user";

const admin = { id: 1, email: "admin@contoh.id", name: "Admin", role: "admin", locale: "id" };

beforeEach(() => useAuthStore.setState({ currentUser: admin, hydrated: true }));

function updatesOf(rows: object[], nextCursor: string | null = null) {
  return HttpResponse.json({ data: rows, pagination: { next_cursor: nextCursor } });
}

function refused(status: number, details?: object[]) {
  return HttpResponse.json(
    { error: { code: "validation_failed", message: "x", details } },
    { status },
  );
}

const slug = "/api/v1/campaigns/sumur-bor-desa-sukamaju/updates";

function photo(name = "foto.jpg") {
  return new File(["x"], name, { type: "image/jpeg" });
}

describe("the updates on the campaign page", () => {
  beforeEach(() => {
    server.use(
      http.get("/api/v1/campaigns/sumur-bor-desa-sukamaju", () => HttpResponse.json(aCampaign())),
      http.get("/api/v1/campaigns/sumur-bor-desa-sukamaju/donations", () =>
        HttpResponse.json({ data: [], pagination: { next_cursor: null } }),
      ),
    );
  });

  it("lists them as the API answers, newest first, each with its day and photos", async () => {
    server.use(
      http.get(slug, () =>
        updatesOf([
          anUpdate({
            id: 2,
            body: "Pipa terpasang.",
            photo_urls: ["/rails/a.jpg", "/rails/b.jpg"],
          }),
          anUpdate({ id: 1, body: "Survei selesai.", created_at: "2026-11-20T03:00:00Z" }),
        ]),
      ),
    );
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    const list = within(
      await screen
        .findByRole("heading", { name: "Kabar terbaru" })
        .then((heading) => heading.closest("section")!),
    );
    const items = await list.findAllByRole("listitem");

    expect(within(items[0]!).getByText("Pipa terpasang.")).toBeInTheDocument();
    expect(within(items[0]!).getByText("8 Desember 2026")).toBeInTheDocument();
    expect(list.getByText("Survei selesai.")).toBeInTheDocument();
    expect(list.getByText("20 November 2026")).toBeInTheDocument();
    expect(document.querySelectorAll("img[src^='/rails/']")).toHaveLength(2);
  });

  it("says so when the campaign has no update yet", async () => {
    server.use(http.get(slug, () => updatesOf([])));
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    expect(await screen.findByText("Belum ada kabar dari kampanye ini.")).toBeInTheDocument();
  });

  it("says the updates failed and still shows the rest of the page", async () => {
    server.use(http.get(slug, () => refused(500)));
    renderApp("/kampanye/sumur-bor-desa-sukamaju");

    expect(await screen.findByText("Kabar gagal dimuat.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sumur bor untuk Desa Sukamaju" }),
    ).toBeInTheDocument();
  });

  it("loads the next page only when asked", async () => {
    server.use(
      http.get(slug, ({ request }) => {
        if (new URL(request.url).searchParams.get("after") === "u2") {
          return updatesOf([anUpdate({ id: 1, body: "Yang paling lama." })]);
        }

        return updatesOf([anUpdate({ id: 2, body: "Yang terbaru." })], "u2");
      }),
    );
    renderApp("/kampanye/sumur-bor-desa-sukamaju");
    await screen.findByText("Yang terbaru.");
    expect(screen.queryByText("Yang paling lama.")).not.toBeInTheDocument();

    const section = screen.getByRole("heading", { name: "Kabar terbaru" }).closest("section")!;
    await userEvent.click(within(section).getByRole("button", { name: "Muat lebih banyak" }));

    expect(await screen.findByText("Yang paling lama.")).toBeInTheDocument();
  });
});

describe("a failed load more", () => {
  it("keeps the updates already shown and says the rest failed", async () => {
    server.use(
      http.get("/api/v1/campaigns/sumur-bor-desa-sukamaju", () => HttpResponse.json(aCampaign())),
      http.get("/api/v1/campaigns/sumur-bor-desa-sukamaju/donations", () =>
        HttpResponse.json({ data: [], pagination: { next_cursor: null } }),
      ),
      http.get(slug, ({ request }) => {
        if (new URL(request.url).searchParams.get("after")) return refused(500);

        return updatesOf([anUpdate({ body: "Yang terbaru." })], "u2");
      }),
    );
    renderApp("/kampanye/sumur-bor-desa-sukamaju");
    await userEvent.click(await screen.findByRole("button", { name: "Muat lebih banyak" }));

    expect(await screen.findByText("Kabar gagal dimuat.")).toBeInTheDocument();
    expect(screen.getByText("Yang terbaru.")).toBeInTheDocument();
  });
});

describe("the updates on the admin's campaign page", () => {
  function editing(campaign = aCampaign()) {
    server.use(http.get("/api/v1/admin/campaigns/1", () => HttpResponse.json(campaign)));
    renderApp("/admin/kampanye/1");
  }

  it("lists them under the form, with a way to write one", async () => {
    server.use(http.get(slug, () => updatesOf([anUpdate({ body: "Pipa terpasang." })])));
    editing();

    expect(await screen.findByRole("heading", { name: "Kabar kampanye" })).toBeInTheDocument();
    expect(await screen.findByText("Pipa terpasang.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tulis kabar" })).toHaveAttribute(
      "href",
      "/admin/kampanye/1/kabar",
    );
  });

  it("invites the first one when there is none", async () => {
    server.use(http.get(slug, () => updatesOf([])));
    editing();

    expect(await screen.findByText("Belum ada kabar. Tulis yang pertama.")).toBeInTheDocument();
  });

  it("offers neither the list nor the button on a draft, which has no public page", async () => {
    editing(aCampaign({ status: "draft" }));

    await screen.findByRole("button", { name: "Buka kampanye" });

    expect(screen.queryByRole("heading", { name: "Kabar kampanye" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Tulis kabar" })).not.toBeInTheDocument();
  });
});

describe("writing an update", () => {
  function writing() {
    server.use(
      http.get("/api/v1/admin/campaigns/1", () => HttpResponse.json(aCampaign())),
      http.get(slug, () => updatesOf([])),
    );
    const router = renderApp("/admin/kampanye/1/kabar");

    return router;
  }

  it("sends the text and every photo, then returns to the campaign", async () => {
    // Read as text: jsdom's File is not the one the test server's own form parser accepts.
    const sent: string[] = [];
    const router = writing();
    server.use(
      http.post("/api/v1/admin/campaigns/1/updates", async ({ request }) => {
        sent.push(await request.text());
        return HttpResponse.json(anUpdate(), { status: 201 });
      }),
    );
    await userEvent.type(
      await screen.findByLabelText("Apa kabar terbaru dari kampanye ini?"),
      "Pipa terpasang.",
    );
    await userEvent.upload(screen.getByLabelText("Tambah foto"), [photo("a.jpg"), photo("b.jpg")]);
    await userEvent.click(screen.getByRole("button", { name: "Terbitkan" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/admin/kampanye/1"));
    expect(sent[0]).toContain("Pipa terpasang.");
    expect(sent[0]).toContain('name="photos[]"; filename="a.jpg"');
    expect(sent[0]).toContain('name="photos[]"; filename="b.jpg"');
  });

  it("names the heading after the campaign", async () => {
    writing();

    expect(
      await screen.findByRole("heading", { name: "Kabar untuk Sumur bor untuk Desa Sukamaju" }),
    ).toBeInTheDocument();
  });

  it("previews each photo it is given", async () => {
    writing();
    await userEvent.upload(await screen.findByLabelText("Tambah foto"), [
      photo("a.jpg"),
      photo("b.jpg"),
    ]);

    await waitFor(() => expect(document.querySelectorAll("img[src^='data:']")).toHaveLength(2));
  });

  it("keeps only five of a larger pick", async () => {
    writing();
    await userEvent.upload(
      await screen.findByLabelText("Tambah foto"),
      [1, 2, 3, 4, 5, 6, 7].map((number) => photo(`${number}.jpg`)),
    );

    expect(screen.getAllByRole("button", { name: /^Hapus foto/ })).toHaveLength(5);
    expect(screen.queryByLabelText("Tambah foto")).not.toBeInTheDocument();
  });

  it("removes one photo by its own button, and hides 'Tambah foto' at five", async () => {
    writing();
    const add = await screen.findByLabelText("Tambah foto");
    await userEvent.upload(
      add,
      [1, 2, 3, 4, 5].map((number) => photo(`${number}.jpg`)),
    );

    expect(screen.queryByLabelText("Tambah foto")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Hapus foto/ })).toHaveLength(5);

    await userEvent.click(screen.getByRole("button", { name: "Hapus foto 2" }));

    expect(screen.getAllByRole("button", { name: /^Hapus foto/ })).toHaveLength(4);
    expect(screen.getByLabelText("Tambah foto")).toBeInTheDocument();
  });

  it("shows the API's refusal of the text under it and keeps what was typed", async () => {
    writing();
    server.use(
      http.post("/api/v1/admin/campaigns/1/updates", () =>
        refused(422, [{ field: "body", code: "blank", message: "Tulis kabarnya dulu." }]),
      ),
    );
    await userEvent.upload(await screen.findByLabelText("Tambah foto"), photo());
    await userEvent.click(screen.getByRole("button", { name: "Terbitkan" }));

    const body = screen.getByLabelText("Apa kabar terbaru dari kampanye ini?");
    await waitFor(() => expect(body).toHaveAttribute("aria-invalid", "true"));
    expect(body).toHaveAccessibleDescription(/Tulis kabarnya dulu\./);
    expect(screen.getByRole("button", { name: "Hapus foto 1" })).toBeInTheDocument();
  });

  it("shows the API's refusal of the photos in one line", async () => {
    writing();
    const refusal = "Maksimal 5 foto, masing-masing JPG, PNG, atau WebP sampai 5 MB.";
    server.use(
      http.post("/api/v1/admin/campaigns/1/updates", () =>
        refused(422, [{ field: "photos", code: "unacceptable", message: refusal }]),
      ),
    );
    await userEvent.type(await screen.findByLabelText("Apa kabar terbaru dari kampanye ini?"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Terbitkan" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(refusal);
  });

  it("says it failed on a server error, and publishes nothing twice", async () => {
    writing();
    server.use(http.post("/api/v1/admin/campaigns/1/updates", () => refused(500)));
    await userEvent.type(await screen.findByLabelText("Apa kabar terbaru dari kampanye ini?"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Terbitkan" }));

    expect(await screen.findByText("Kabar gagal diterbitkan. Coba lagi.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Terbitkan" })).toBeEnabled();
  });

  it("leaves without publishing on Batal", async () => {
    writing();
    await userEvent.click(await screen.findByRole("link", { name: "Batal" }));

    expect(await screen.findByRole("heading", { name: "Kabar kampanye" })).toBeInTheDocument();
  });
});
