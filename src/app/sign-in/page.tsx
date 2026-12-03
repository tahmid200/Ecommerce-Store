import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Sign in | Gabdhury" };

export default function SignInPage() {
  return (
    <section className="container-page py-[var(--spacing-section)]">
      <div className="mx-auto max-w-md">
        <p className="type-eyebrow">Account</p>
        <h1 className="type-title mt-3">Sign in</h1>
        <Suspense fallback={<div className="mt-10 h-80" aria-hidden="true" />}>
          <AuthForm mode="sign-in" />
        </Suspense>
      </div>
    </section>
  );
}
