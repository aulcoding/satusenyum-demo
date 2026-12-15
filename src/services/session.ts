import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useAuthStore } from "@/lib/auth-store";
import { queryClient } from "@/lib/query-client";
import { login, logout } from "@/services/generated/auth/auth";

/** Why a sign-in failed, as the sign-in screen tells it. */
export type SignInFailure = "wrong" | "rateLimited";

/** Signs in. The API answers anyone but an admin like a wrong password. */
export function useSignIn() {
  return useMutation({
    async mutationFn(credentials: { identifier: string; password: string }) {
      const { data: user } = await login(credentials);
      useAuthStore.getState().setCurrentUser(user);
      useAuthStore.getState().setHydrated(true);
      return user;
    },
  });
}

export function signInFailure(error: unknown): SignInFailure {
  if (isAxiosError(error) && error.response?.status === 429) return "rateLimited";

  return "wrong";
}

export function useSignOut() {
  return useMutation({
    mutationFn: () => logout(),
    onSettled() {
      useAuthStore.getState().clear();
      // What the last admin read (donor names, amounts) must not greet the next one.
      queryClient.clear();
    },
  });
}

/**
 * Where to go once signed in: the admin page that sent them here, or the
 * campaign list. Only an admin path on this site, so a crafted link cannot
 * send a fresh admin session off to another site ("//other.site").
 */
export function afterSignIn(redirect: string | undefined) {
  if (redirect?.startsWith("/admin/")) return redirect;

  return "/admin";
}
