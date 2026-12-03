import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { signInUrl } from "@/lib/redirect";

// Reads the request cookies, so call it only inside <Suspense> (cacheComponents)
// or from actions/route handlers. Deduped per request.
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

export async function requireUser(next?: string) {
  const session = await getSession();
  if (!session) redirect(signInUrl(next));
  return session.user;
}

// The single authoritative admin check. Call it in the admin layout gate AND at
// the top of every admin server action / admin data function (layouts do not
// protect actions). Non-admins get a 404 so the admin area isn't advertised.
export async function requireAdmin(next?: string) {
  const user = await requireUser(next);
  if (user.role !== "admin") notFound();
  return user;
}
