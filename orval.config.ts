import { defineConfig } from "orval";

// Generates a typed TanStack Query client from the Rails OpenAPI spec.
// Run: `npm run generate` after changing the spec.

export default defineConfig({
  api: {
    input: "../api/docs/openapi/v1.yaml",
    output: {
      // INSIDE `generated/`. With `tags-split` orval writes one folder per tag
      // beside the target, so a target of `src/services/generated.ts` scatters
      // `services/auth/`, `services/account/` across the hand-written service
      // layer. Everything machine-owned stays in one folder nobody edits.
      target: "src/services/generated/api.ts",
      mode: "tags-split",
      client: "react-query",
      // Without this orval emits a fetch client, and the mutator below is an
      // axios call — the two do not meet.
      httpClient: "axios",
      override: {
        mutator: {
          path: "src/lib/api-client.ts",
          // A named export, not "default": `name: "default"` makes orval emit a
          // literal `default(url, init)` call, which is not valid JavaScript.
          name: "apiRequest",
        },
        useTypeOverInterfaces: true,
      },
    },
  },
});
