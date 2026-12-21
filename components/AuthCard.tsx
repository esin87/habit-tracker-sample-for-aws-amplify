"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend/browser";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "That email already has an account. Try signing in.",
  PASSWORD_TOO_SHORT: "Passwords need at least 10 characters.",
  PASSWORD_TOO_LONG: "That password is too long.",
  INVALID_EMAIL: "That doesn't look like an email address.",
};

const UNVERIFIED = "EMAIL_NOT_VERIFIED";

export function AuthCard() {
  const router = useRouter();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Set to the address we emailed a verification link to.
  const [pending, setPending] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    const name = String(fd.get("name") ?? "").trim();

    setBusy(true);
    setError(null);
    const { data, error } =
      mode === "signIn"
        ? await backend().auth.signIn.email({ email, password })
        : await backend().auth.signUp.email({
            email,
            password,
            name: name || email.split("@")[0],
            callbackURL: window.location.origin, // the verification link brings people back here
          });
    if (error?.code === UNVERIFIED) {
      // Amplify already sent a fresh link when it refused this sign-in.
      setPending(email);
      setBusy(false);
      return;
    }
    if (error) {
      console.warn("[auth]", error.code, error.message);
      setError(MESSAGES[error.code ?? ""] ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    if (mode === "signUp" && !data?.session) {
      // Email verification is on: the account exists, but nobody is signed in yet.
      setPending(email);
      setBusy(false);
      return;
    }
    router.refresh(); // the server now sees the session cookie and renders the planner
  }

  async function resend() {
    if (!pending) return;
    setResent(false);
    await backend().auth.resendVerificationEmail({ email: pending, callbackURL: window.location.origin });
    setResent(true);
  }

  const input =
    "w-full border-2 border-zinc-900 bg-[#FAF7F2] px-3 py-2.5 text-sm outline-none focus:bg-white";

  if (pending) {
    return (
      <section className="mx-auto max-w-md border-2 border-zinc-900 bg-white p-6 shadow-[4px_4px_0px_#18181b]">
        <p className="mb-3 font-display text-xl italic">Check your email.</p>
        <p className="mb-4 text-sm">
          We sent a link to <strong>{pending}</strong>. Open it to verify your address, then sign in.
        </p>
        {resent && (
          <p role="status" className="mb-3 text-xs text-zinc-600">
            Sent again. It can take a minute to arrive.
          </p>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={resend} className="border-2 border-zinc-900 px-3 py-2 text-xs font-bold uppercase tracking-wider hover:bg-amber-50">
            Send it again
          </button>
          <button
            type="button"
            onClick={() => {
              setPending(null);
              setMode("signIn");
              setResent(false);
            }}
            className="border-2 border-zinc-900 bg-zinc-900 px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#FAF7F2]"
          >
            Back to sign in
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md border-2 border-zinc-900 bg-white p-6 shadow-[4px_4px_0px_#18181b]">
      <div className="mb-5 flex border-2 border-zinc-900">
        {(["signIn", "signUp"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider ${
              mode === m ? "bg-zinc-900 text-[#FAF7F2]" : "bg-[#FAF7F2] hover:bg-amber-50"
            }`}
          >
            {m === "signIn" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <p className="mb-4 font-display text-xl italic">
        {mode === "signIn" ? "Welcome back to your planner." : "Start a fresh planner."}
      </p>

      <form onSubmit={onSubmit} className="space-y-3">
        {mode === "signUp" && (
          <input name="name" placeholder="Your name" autoComplete="name" maxLength={60} className={input} />
        )}
        <input name="email" type="email" required placeholder="Email" autoComplete="email" className={input} />
        <input
          name="password"
          type="password"
          required
          minLength={10}
          placeholder="Password (10+ characters)"
          autoComplete={mode === "signIn" ? "current-password" : "new-password"}
          className={input}
        />
        {error && (
          <p role="alert" className="border-2 border-rose-700 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full border-2 border-zinc-900 bg-zinc-900 py-2.5 text-sm font-bold uppercase tracking-wider text-[#FAF7F2] shadow-[4px_4px_0px_#f59e0b] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50"
        >
          {busy ? "One moment…" : mode === "signIn" ? "Sign in" : "Create account"}
        </button>
      </form>
    </section>
  );
}
