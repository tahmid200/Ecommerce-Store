"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/redirect";

type Mode = "sign-in" | "sign-up";

const copy = {
  "sign-in": {
    title: "Sign in",
    submit: "Sign in",
    alt: { text: "New to Gabdhury?", label: "Create an account", href: "/sign-up" },
  },
  "sign-up": {
    title: "Create account",
    submit: "Create account",
    alt: { text: "Already have an account?", label: "Sign in", href: "/sign-in" },
  },
} as const;

// useSearchParams requires a <Suspense> boundary (see the auth pages).
export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const c = copy[mode];

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();
    setError(null);

    startTransition(async () => {
      const result =
        mode === "sign-in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name });

      if (result.error) {
        setError(result.error.message ?? "Something went wrong. Please try again.");
        return;
      }
      router.push(next);
      router.refresh();
    });
  }

  const altHref = next === "/" ? c.alt.href : `${c.alt.href}?next=${encodeURIComponent(next)}`;

  return (
    <form onSubmit={onSubmit} className="mt-10 space-y-6">
      {mode === "sign-up" && (
        <div>
          <label htmlFor="name" className="type-eyebrow">
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            className="field"
          />
        </div>
      )}
      <div>
        <label htmlFor="email" className="type-eyebrow">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="field"
        />
      </div>
      <div>
        <label htmlFor="password" className="type-eyebrow">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          required
          minLength={8}
          maxLength={128}
          className="field"
        />
        {mode === "sign-up" && (
          <p className="mt-2 text-label text-ink-soft">At least 8 characters.</p>
        )}
      </div>

      <p role="alert" className="min-h-5 text-label text-sale">
        {error}
      </p>

      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "Please wait…" : c.submit}
      </button>

      <p className="text-label text-ink-soft">
        {c.alt.text}{" "}
        <Link href={altHref} className="link text-ink">
          {c.alt.label}
        </Link>
      </p>
    </form>
  );
}
