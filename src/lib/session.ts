import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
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
