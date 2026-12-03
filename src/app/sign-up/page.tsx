import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Create account | Gabdhury" };

export default function SignUpPage() {
  return (
    <section className="container-page py-[var(--spacing-section)]">
      <div className="mx-auto max-w-md">
        <p className="type-eyebrow">Account</p>
        <h1 className="type-title mt-3">Create account</h1>
        <Suspense fallback={<div className="mt-10 h-96" aria-hidden="true" />}>
          <AuthForm mode="sign-up" />
        </Suspense>
      </div>
    </section>
  );
}
