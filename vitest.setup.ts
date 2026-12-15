import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./src/lib/test-server";

// jsdom has no object URLs; the cover field previews a chosen photo with one.
URL.createObjectURL = () => "blob:preview";
URL.revokeObjectURL = () => undefined;

// jsdom has no matchMedia or IntersectionObserver. Reduced motion is the test setting: every
// movement shows its end state at once, so no test waits for a photo, a count or a reveal.
window.matchMedia = (query: string) =>
  ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }) as MediaQueryList;

// jsdom does not scroll; the router asks for it on every hash link.
window.scrollTo = () => undefined;

// The first render in each file loads the whole route tree, and the files start together:
// on a busy machine that passes the default 1 s. This bounds the wait, not the assertion.
configure({ asyncUtilTimeout: 5000 });

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
});
afterAll(() => server.close());
