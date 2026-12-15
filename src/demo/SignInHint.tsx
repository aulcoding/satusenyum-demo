import { ADMIN } from "./db";

/** On the demo's sign-in screen: the account to use. */
export function SignInHint() {
  return (
    <p className="rounded-lg bg-accent px-3 py-2 text-small text-accent-foreground">
      Akun demo: <span className="font-mono font-semibold">{ADMIN.email}</span> · kata sandi{" "}
      <span className="font-mono font-semibold">{ADMIN.password}</span>
    </p>
  );
}
