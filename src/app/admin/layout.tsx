import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: "Admin | Gabdhury", template: "%s | Admin | Gabdhury" },
  robots: { index: false, follow: false },
};

// Reads the session, so it must stream behind <Suspense> (cacheComponents).
// This gate is for UX only: EVERY admin server action and admin data function
// must call requireAdmin() itself, because layouts do not protect actions.
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin("/admin");
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="container-page py-[var(--spacing-section)]">
          <div className="h-64 bg-surface" aria-hidden />
        </div>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
