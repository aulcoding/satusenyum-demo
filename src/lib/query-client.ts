import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Aggressive caching for in-app navigation snappiness.
      staleTime: 30_000, // 30s — most data is fresh enough
      gcTime: 5 * 60_000, // 5 min — keep cached after unmount
      refetchOnWindowFocus: false, // disable per default; opt-in per query if needed
      retry(failureCount, error: any) {
        // Never retry 4xx — the request is wrong, not transient.
        const status = error?.response?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      // Mutations don't auto-retry — caller decides if a retry makes sense.
      retry: false,
    },
  },
});
