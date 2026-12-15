import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { queryClient } from "@/lib/query-client";
import { server } from "@/lib/test-server";
import { afterSignIn, useSignOut } from "./session";

describe("useSignOut", () => {
  it("forgets what the last admin read, so the next one does not see it", async () => {
    server.use(http.delete("/auth/session", () => new HttpResponse(null, { status: 204 })));
    queryClient.setQueryData(["/api/v1/admin/dashboard"], { raised_total: 1 });
    function wrapper({ children }: { children: ReactNode }) {
      return createElement(QueryClientProvider, { client: queryClient }, children);
    }
    const { result } = renderHook(() => useSignOut(), { wrapper });
    result.current.mutate();

    await waitFor(() =>
      expect(queryClient.getQueryData(["/api/v1/admin/dashboard"])).toBeUndefined(),
    );
  });
});

describe("afterSignIn", () => {
  it("returns to the admin page that sent them to sign in", () => {
    expect(afterSignIn("/admin/kampanye/baru")).toBe("/admin/kampanye/baru");
  });

  it("never leaves for another site or a public page", () => {
    expect(afterSignIn("//evil.example/admin/")).toBe("/admin");
    expect(afterSignIn("https://evil.example/admin/")).toBe("/admin");
    expect(afterSignIn("/kampanye/x")).toBe("/admin");
    expect(afterSignIn(undefined)).toBe("/admin");
  });
});
