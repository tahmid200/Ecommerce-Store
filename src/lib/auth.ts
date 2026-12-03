import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Flip to true once an email sender (sendResetPassword / verification) exists.
    requireEmailVerification: false,
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    // Do NOT enable cookieCache: the admin role is read from the session, and
    // revoking admin must take effect immediately.
  },
  user: {
    additionalFields: {
      // input: false => clients cannot send `role` on sign-up/update.
      role: { type: "string", defaultValue: "user", input: false },
    },
  },
  // Must be last: lets server actions set the session cookie.
  plugins: [nextCookies()],
});
