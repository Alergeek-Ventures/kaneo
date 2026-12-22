import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { schema } from "../database";
import type { DbOrTx } from "../project-access/db-or-tx";
import { APP_KEY_PREFIX } from "./app-key-prefix";
import { hashApiKey } from "../utils/verify-api-key";

const VISIBLE_CHARACTERS = APP_KEY_PREFIX.length + 4;
// 64 characters: Better Auth refuses shorter keys on its own routes.
const SECRET_BYTES = 48;
// One MCP tool call can make several API requests.
const REQUESTS_PER_MINUTE = 600;

/** Issue the app's only key. Every earlier key stops working. */
export async function replaceAppKey(
  tx: DbOrTx,
  app: { userId: string; name: string },
) {
  const revoked = await tx
    .delete(schema.apikeyTable)
    .where(eq(schema.apikeyTable.referenceId, app.userId))
    .returning({ id: schema.apikeyTable.id });

  const key = `${APP_KEY_PREFIX}${randomBytes(SECRET_BYTES).toString("base64url")}`;
  const now = new Date();
  await tx.insert(schema.apikeyTable).values({
    name: app.name,
    prefix: APP_KEY_PREFIX,
    start: key.slice(0, VISIBLE_CHARACTERS),
    key: await hashApiKey(key),
    referenceId: app.userId,
    userId: app.userId,
    rateLimitMax: REQUESTS_PER_MINUTE,
    rateLimitTimeWindow: 60_000,
    createdAt: now,
    updatedAt: now,
  });

  return { key, revokedKeyIds: revoked.map((row) => row.id) };
}
