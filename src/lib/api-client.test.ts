import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "./api-client";
import { useAuthStore } from "./auth-store";
import { server } from "./test-server";

const original = window.location;
const assign = vi.fn();

// jsdom cannot navigate, so the page's location is a stand-in that records where
// the client sends the admin.
beforeEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...original, pathname: "/admin/kampanye/3", assign },
  });
  useAuthStore.setState({
    currentUser: { id: 1, email: null, name: "A", role: "admin", locale: null },
  });
});

afterEach(() => {
  Object.defineProperty(window, "location", { configurable: true, value: original });
  assign.mockReset();
});

function refuse(status: number) {
  server.use(http.get("/api/v1/admin/campaigns/3", () => new HttpResponse(null, { status })));
  return apiRequest({ url: "/api/v1/admin/campaigns/3" }).catch(() => undefined);
}

describe("the API client", () => {
  it("sends a lapsed session to sign in, and back to the same page after", async () => {
    await refuse(401);

    expect(assign).toHaveBeenCalledWith("/admin/masuk?redirect=%2Fadmin%2Fkampanye%2F3");
    expect(useAuthStore.getState().currentUser).toBeNull();
  });

  it("does the same when the API no longer takes the session as an admin's", async () => {
    await refuse(403);

    expect(assign).toHaveBeenCalledWith("/admin/masuk?redirect=%2Fadmin%2Fkampanye%2F3");
  });

  it("asks the API for Indonesian whatever the browser speaks", async () => {
    const languages: (string | null)[] = [];
    server.use(
      http.get("/api/v1/campaigns", ({ request }) => {
        languages.push(request.headers.get("accept-language"));
        return HttpResponse.json({ data: [], pagination: { next_cursor: null } });
      }),
    );

    await apiRequest({ url: "/api/v1/campaigns" });

    expect(languages).toEqual(["id"]);
  });
});
