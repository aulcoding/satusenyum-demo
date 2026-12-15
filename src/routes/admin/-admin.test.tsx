import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/lib/auth-store";
import { aCampaign, aDashboard, renderApp } from "@/lib/render-app";
import { server } from "@/lib/test-server";
import { userEvent } from "@/lib/test-user";

const admin = { id: 1, email: "admin@contoh.id", name: "Admin", role: "admin", locale: "id" };

function signedIn() {
  useAuthStore.setState({ currentUser: admin, hydrated: true });
}

function refused(status: number) {
  return HttpResponse.json({ error: { code: "x", message: "x" } }, { status });
}

beforeEach(() => useAuthStore.setState({ currentUser: null, hydrated: false }));

describe("the admin guard", () => {
  it("sends a signed-out visitor to sign in, remembering where they were going", async () => {
    server.use(http.get("/auth/me", () => refused(401)));
    const router = renderApp("/admin/kampanye/baru");

    expect(await screen.findByRole("heading", { name: "Masuk admin" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin/masuk");
    expect(router.state.location.search).toEqual({ redirect: "/admin/kampanye/baru" });
  });
});

describe("signing in", () => {
  async function submit(password = "rahasia") {
    await userEvent.type(await screen.findByLabelText("Email"), "admin@contoh.id");
    await userEvent.type(screen.getByLabelText("Kata sandi"), password);
    await userEvent.click(screen.getByRole("button", { name: "Masuk" }));
  }

  it("says a wrong password is wrong, clears it, and puts the cursor back there", async () => {
    server.use(http.post("/auth/login", () => refused(401)));
    renderApp("/admin/masuk");
    await submit();

    expect(await screen.findByText("Email atau kata sandi salah.")).toBeInTheDocument();
    expect(screen.getByLabelText("Kata sandi")).toHaveValue("");
    expect(screen.getByLabelText("Kata sandi")).toHaveFocus();
  });

  it("asks them to wait after too many tries", async () => {
    server.use(http.post("/auth/login", () => refused(429)));
    renderApp("/admin/masuk");
    await submit();

    expect(
      await screen.findByText("Terlalu banyak percobaan. Coba lagi beberapa menit lagi."),
    ).toBeInTheDocument();
  });

  it("lands on the dashboard when no page asked", async () => {
    server.use(
      http.post("/auth/login", () =>
        HttpResponse.json({ data: { ...admin, token: "t" } }, { status: 201 }),
      ),
      http.get("/api/v1/admin/dashboard", () => HttpResponse.json(aDashboard())),
    );
    const router = renderApp("/admin/masuk");
    await submit();

    expect(await screen.findByRole("heading", { name: "Ringkasan", level: 1 })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin");
  });

  it("goes back to the page that asked, once signed in", async () => {
    server.use(
      http.post("/auth/login", () =>
        HttpResponse.json({ data: { ...admin, token: "t" } }, { status: 201 }),
      ),
    );
    const router = renderApp("/admin/masuk?redirect=%2Fadmin%2Fkampanye%2Fbaru");
    await submit();

    expect(await screen.findByRole("heading", { name: "Kampanye baru" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin/kampanye/baru");
  });
});

describe("the campaign list", () => {
  it("shows every campaign with its status in words", async () => {
    signedIn();
    server.use(
      http.get("/api/v1/admin/campaigns", () =>
        HttpResponse.json({
          data: [aCampaign({ status: "draft" })],
          pagination: { next_cursor: null },
        }),
      ),
    );
    renderApp("/admin/kampanye");

    expect(await screen.findByText("Sumur bor untuk Desa Sukamaju")).toBeInTheDocument();
    expect(screen.getByText("Draf")).toBeInTheDocument();
  });
});

describe("a new campaign", () => {
  it("fills the address from the title, saves a draft, and opens it", async () => {
    signedIn();
    const sent: FormData[] = [];
    server.use(
      http.post("/api/v1/admin/campaigns", async ({ request }) => {
        sent.push(await request.formData());
        return HttpResponse.json(aCampaign({ id: 5, status: "draft" }), { status: 201 });
      }),
      http.get("/api/v1/admin/campaigns/5", () =>
        HttpResponse.json(aCampaign({ id: 5, status: "draft" })),
      ),
    );
    const router = renderApp("/admin/kampanye/baru");

    await userEvent.type(await screen.findByLabelText("Judul"), "Sumur Bor Desa Sukamaju");
    expect(screen.getByLabelText("Alamat")).toHaveValue("sumur-bor-desa-sukamaju");
    await userEvent.click(screen.getByLabelText("Wakaf"));
    await userEvent.type(screen.getByLabelText("Target"), "75000000");
    expect(screen.getByLabelText("Target")).toHaveValue("75.000.000");
    await userEvent.type(screen.getByLabelText("Cerita"), "Air bersih.");
    await userEvent.upload(
      screen.getByLabelText("Foto sampul"),
      new File(["png"], "sumur.png", { type: "image/png" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Simpan sebagai draf" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/admin/kampanye/5"));
    expect(sent[0]?.get("target_amount")).toBe("75000000");
    expect(sent[0]?.get("fund_type")).toBe("wakaf");
    expect(sent[0]?.get("slug")).toBe("sumur-bor-desa-sukamaju");
  });
});

describe("editing a campaign", () => {
  function editing(campaign = aCampaign()) {
    signedIn();
    server.use(http.get("/api/v1/admin/campaigns/1", () => HttpResponse.json(campaign)));
    renderApp("/admin/kampanye/1");
  }

  it("shows the API's refusal under the field it is about", async () => {
    editing();
    server.use(
      http.patch("/api/v1/admin/campaigns/1", () =>
        HttpResponse.json(
          {
            error: {
              code: "validation_failed",
              message: "x",
              details: [
                {
                  field: "slug",
                  code: "taken",
                  message: "Alamat ini sudah dipakai kampanye lain.",
                },
              ],
            },
          },
          { status: 422 },
        ),
      ),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Simpan" }));

    const slug = screen.getByLabelText("Alamat");
    await waitFor(() => expect(slug).toHaveAttribute("aria-invalid", "true"));
    expect(slug).toHaveAccessibleDescription("Alamat ini sudah dipakai kampanye lain.");
  });

  it("closes a campaign only after the admin confirms", async () => {
    const statuses: unknown[] = [];
    let current = aCampaign();
    editing();
    server.use(
      http.get("/api/v1/admin/campaigns/1", () => HttpResponse.json(current)),
      http.patch("/api/v1/admin/campaigns/1", async ({ request }) => {
        statuses.push((await request.formData()).get("status"));
        current = aCampaign({ status: "closed" });
        return HttpResponse.json(current);
      }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Tutup kampanye" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(statuses).toEqual([]);

    await userEvent.click(within(dialog).getByRole("button", { name: "Ya, tutup" }));

    await waitFor(() => expect(statuses).toEqual(["closed"]));
    expect(await screen.findByRole("button", { name: "Buka lagi" })).toBeInTheDocument();
  });

  it("says the save failed when a status move is refused, and shows what is true now", async () => {
    editing();
    let current = aCampaign();
    server.use(
      http.get("/api/v1/admin/campaigns/1", () => HttpResponse.json(current)),
      http.patch("/api/v1/admin/campaigns/1", () => {
        // Another admin closed it a moment ago.
        current = aCampaign({ status: "closed" });
        return HttpResponse.json(
          {
            error: {
              code: "validation_failed",
              message: "x",
              details: [{ field: "status", code: "invalid_transition", message: "x" }],
            },
          },
          { status: 422 },
        );
      }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Tutup kampanye" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Ya, tutup" }),
    );

    expect(await screen.findByText("Gagal menyimpan. Coba lagi.")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Buka lagi" })).toBeInTheDocument();
  });

  it("refuses a save when another admin saved first, and keeps refusing until a reload", async () => {
    const versions: unknown[] = [];
    // The page opened at version 4; another admin has since saved version 5.
    let stored = aCampaign({ lock_version: 4 });
    editing(stored);
    server.use(
      http.get("/api/v1/admin/campaigns/1", () => HttpResponse.json(stored)),
      http.patch("/api/v1/admin/campaigns/1", async ({ request }) => {
        versions.push((await request.formData()).get("lock_version"));
        stored = aCampaign({ lock_version: 5, title: "Judul admin lain" });
        return HttpResponse.json(
          {
            error: {
              code: "conflict_detected",
              message: "Kampanye ini baru saja diubah admin lain.",
            },
          },
          { status: 409 },
        );
      }),
    );
    const title = await screen.findByLabelText("Judul");
    await userEvent.clear(title);
    await userEvent.type(title, "Judul saya");
    await userEvent.click(screen.getByRole("button", { name: "Simpan" }));

    expect(
      await screen.findByText("Kampanye ini baru saja diubah admin lain."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toHaveValue("Judul saya");
    await userEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(versions).toEqual(["4", "4"]));
  });

  it("cannot change the fund type once saved", async () => {
    editing();

    expect(await screen.findByText("Wakaf")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });
});
