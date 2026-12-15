import { create } from "zustand";

// The session token is in an HttpOnly cookie, so JavaScript never sees it and an
// XSS cannot read it. That means this store holds NO credential — only who the
// user is, for rendering.
//
// After a reload the cookie is still there but this store is empty, so the app
// calls GET /auth/me once on boot to rehydrate. `hydrated` is what tells a route
// guard "we have asked" — without it, the first paint looks logged-out and
// bounces an authenticated user to /login.
//
// See `rails-auth/SKILL.md`.

export interface CurrentUser {
  id: number;
  email: string | null;
  name: string;
  role: string;
  locale: string | null;
}

interface AuthState {
  currentUser: CurrentUser | null;
  hydrated: boolean;
  setCurrentUser: (user: CurrentUser | null) => void;
  setHydrated: (hydrated: boolean) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  currentUser: null,
  hydrated: false,
  setCurrentUser: (currentUser) => set({ currentUser }),
  setHydrated: (hydrated) => set({ hydrated }),
  clear: () => set({ currentUser: null }),
}));
