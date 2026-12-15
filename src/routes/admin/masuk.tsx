import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertCircle, Clock, Eye, EyeOff, Loader2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Logo } from "@/components/Logo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SignInHint } from "@/demo/SignInHint";
import { copy } from "@/lib/copy";
import { afterSignIn, signInFailure, useSignIn, type SignInFailure } from "@/services/session";

const failureNotice = {
  wrong: { variant: "destructive", Icon: AlertCircle, text: copy.signIn.wrong },
  rateLimited: { variant: "warning", Icon: Clock, text: copy.signIn.rateLimited },
} as const satisfies Record<SignInFailure, object>;

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  function icon() {
    if (shown) return <EyeOff size={18} aria-hidden />;

    return <Eye size={18} aria-hidden />;
  }
  function label() {
    if (shown) return copy.signIn.hidePassword;

    return copy.signIn.showPassword;
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label()}
      className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-full text-muted-foreground"
    >
      {icon()}
    </button>
  );
}

function SignInPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const signIn = useSignIn();
  const password = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [failure, setFailure] = useState<SignInFailure | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFailure(null);
    signIn.mutate(
      { identifier: String(form.get("email")), password: String(form.get("password")) },
      {
        onSuccess() {
          navigate({ to: afterSignIn(redirect) });
        },
        onError(error) {
          setFailure(signInFailure(error));
          // wireframes/admin-sign-in.md: the password is cleared and focus moves there.
          if (password.current) password.current.value = "";
          password.current?.focus();
        },
      },
    );
  }

  function notice() {
    if (!failure) return null;
    const { variant, Icon, text } = failureNotice[failure];

    return (
      <Alert variant={variant}>
        <Icon strokeWidth={1.75} aria-hidden /> {text}
      </Alert>
    );
  }

  function passwordType() {
    if (showPassword) return "text";

    return "password";
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-[400px] space-y-6 rounded-lg border border-border bg-card p-6">
        <Logo />
        <h1 className="font-display text-headline font-bold text-foreground">
          {copy.signIn.heading}
        </h1>
        {import.meta.env.VITE_DEMO && <SignInHint />}
        {notice()}
        <form className="space-y-4" onSubmit={submit}>
          <Field>
            <FieldLabel htmlFor="email">{copy.signIn.email}</FieldLabel>
            <Input id="email" name="email" type="email" autoComplete="username" required />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">{copy.signIn.password}</FieldLabel>
            <span className="relative block">
              <Input
                ref={password}
                id="password"
                name="password"
                type={passwordType()}
                autoComplete="current-password"
                aria-invalid={failure === "wrong"}
                className="pr-12"
                required
              />
              <PasswordToggle
                shown={showPassword}
                onToggle={() => setShowPassword((shown) => !shown)}
              />
            </span>
          </Field>
          <Button
            type="submit"
            className="w-full"
            disabled={signIn.isPending}
            aria-busy={signIn.isPending}
          >
            {signIn.isPending && <Loader2 className="busy-indicator animate-spin" aria-hidden />}
            {copy.signIn.submit}
          </Button>
        </form>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/admin/masuk")({
  validateSearch: z.object({ redirect: z.string().optional() }),
  component: SignInPage,
});
