// Promote an existing account to admin. Run with:
//   npm run db:make-admin -- someone@example.com
// There is deliberately no UI path that grants admin.
import { eq } from "drizzle-orm";
import { db } from "./index";
import { user } from "./schema";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: npm run db:make-admin -- <email>");
    process.exit(1);
  }

  const updated = await db
    .update(user)
    .set({ role: "admin", updatedAt: new Date() })
    .where(eq(user.email, email))
    .returning({ id: user.id });

  if (updated.length === 0) {
    console.error(`No user with email ${email}. Sign up first at /sign-up.`);
    process.exit(1);
  }
  console.log(`${email} is now an admin.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
