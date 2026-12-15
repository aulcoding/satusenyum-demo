import { setupServer } from "msw/node";

/**
 * Tests only: the one msw server of the suite (started in vitest.setup.ts). Each
 * test declares the handlers it needs with `server.use(...)`; nothing is stubbed
 * by default, so a request nobody mocked fails loudly.
 */
export const server = setupServer();
