import {
  create,
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore, type CurrentUser } from "./auth-store";

/** The admin sign-in page (wireframes/admin-sign-in.md). */
export const SIGN_IN_PATH = "/admin/masuk";

// Two axios clients, both cookie-authenticated:
//   - apiClient   → the API ORIGIN, used by the orval-generated SDK
//   - authClient  → /auth,   login / logout / me
//
// `withCredentials: true` on both: the session lives in an HttpOnly cookie the
// browser attaches automatically, and in dev the SPA (:5173) and the API (:3000)
// are different origins, so without it the cookie is never sent.
//
// There is no Authorization header here and no token in JS at all. A mobile
// client sends `Authorization: Bearer <token>` instead — same Session row, other
// transport. See `rails-auth/SKILL.md`.
//
// Separate base URLs so prod can host the SPA and API on different origins:
//   VITE_API_ORIGIN = https://api.app.com
//   VITE_AUTH_URL   = https://api.app.com/auth
// Dev defaults rely on Vite's proxy forwarding /api and /auth to localhost:3000.

// An ORIGIN, with no path. The orval-generated client emits full paths —
// `/api/v1/orders` — because the OpenAPI document does, so a client carrying
// `/api/v1` of its own would request `/api/v1/api/v1/orders`. The prefix lives
// in exactly one place, and that place is the spec.
const apiClient = create({
  baseURL: import.meta.env.VITE_API_ORIGIN || "",
  withCredentials: true,
  // The site is Indonesian whatever language the browser asks for, and the API
  // follows this header for its refusals (criterion 27).
  headers: { "Accept-Language": "id" },
});

// No `headers: { "Content-Type": "application/json" }`. axios sets it per
// request from the body it is given, and pinning it here breaks the first
// multipart upload — the boundary never reaches the server.
export const authClient = create({
  baseURL: import.meta.env.VITE_AUTH_URL || "/auth",
  withCredentials: true,
  // The site is Indonesian whatever language the browser asks for, and the API
  // follows this header for its refusals (criterion 27).
  headers: { "Accept-Language": "id" },
});

// The demo build (GitHub Pages) has no API: both clients are answered from the browser's own
// database. `import.meta.env.VITE_DEMO` is a build-time constant, so the real build drops all of it.
function demoAdapter(config: InternalAxiosRequestConfig) {
  return import("@/demo/adapter").then((module) => module.demoAdapter(config));
}

if (import.meta.env.VITE_DEMO) {
  apiClient.defaults.adapter = demoAdapter;
  authClient.defaults.adapter = demoAdapter;
}

// A 401 means the cookie is gone or the session was revoked. There is nothing to
// refresh and nothing to retry — the only correct move is to sign out. (This is
// the entire /auth/refresh + rotation + retry-once dance the access/refresh split
// would need here.)
//
// Deliberately NOT on authClient: a 401 from POST /login is the sign-in screen's
// own business, and bouncing the page would throw away the error it must show.
apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    // Same reasoning for an /auth call that reaches this client: a wrong
    // password is the form's error to render, not a reason to reload.
    const authCall = error.config?.url?.startsWith("/auth/");
    // A 403 from an admin endpoint means the session is no longer an admin's (a
    // deactivated admin keeps a session the API refuses), so it signs in again too.
    const adminRefused =
      error.response?.status === 403 && error.config?.url?.startsWith("/api/v1/admin/");
    if ((error.response?.status === 401 && !authCall) || adminRefused) {
      useAuthStore.getState().clear();
      // Only admin pages call anything that can answer 401; the public pages never
      // need a session. Come back to the same page after signing in.
      // The site may live under a sub-path (GitHub Pages): the router's paths do not carry it.
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const here = window.location.pathname.slice(base.length) || "/";
      if (here !== SIGN_IN_PATH) {
        window.location.assign(`${base}${SIGN_IN_PATH}?redirect=${encodeURIComponent(here)}`);
      }
    }
    return Promise.reject(error);
  },
);

/* What the orval-generated client calls — `orval.config.ts` names this as the
   mutator. A FUNCTION returning the payload, not the axios instance: an instance
   resolves to an AxiosResponse and the generated types expect the body. Going
   through `apiClient` is the point — the generated code inherits
   withCredentials and the 401 interceptor. */
export function apiRequest<Payload>(config: AxiosRequestConfig): Promise<Payload> {
  return apiClient(config).then((response) => response.data as Payload);
}

// Call once on app mount. The cookie survives a reload; this store does not.
export async function hydrateSession(): Promise<void> {
  const { setCurrentUser, setHydrated } = useAuthStore.getState();
  try {
    const res = await authClient.get<{ data: CurrentUser }>("/me");
    setCurrentUser(res.data.data);
  } catch {
    setCurrentUser(null); // not signed in — a normal outcome, not an error
  } finally {
    setHydrated(true);
  }
}

export default apiClient;
