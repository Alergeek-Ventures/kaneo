import { and, eq } from "drizzle-orm";
import db, { schema } from "../database";
import type { DbOrTx } from "../project-access/db-or-tx";

export async function isAppUser(userId: string, database: DbOrTx = db) {
  const [user] = await database
    .select({ id: schema.userTable.id })
    .from(schema.userTable)
    .where(
      and(eq(schema.userTable.id, userId), eq(schema.userTable.isApp, true)),
    )
    .limit(1);
  return Boolean(user);
}
