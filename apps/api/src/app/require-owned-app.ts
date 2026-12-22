import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { schema } from "../database";
import type { DbOrTx } from "../project-access/db-or-tx";

/** The app this workspace manages, locked until the transaction ends. */
export async function requireOwnedApp(
  tx: DbOrTx,
  workspaceId: string,
  appId: string,
) {
  const [row] = await tx
    .select({ app: schema.appTable, name: schema.userTable.name })
    .from(schema.appTable)
    .innerJoin(
      schema.userTable,
      eq(schema.userTable.id, schema.appTable.userId),
    )
    .where(
      and(
        eq(schema.appTable.id, appId),
        eq(schema.appTable.workspaceId, workspaceId),
      ),
    )
    .for("update", { of: schema.appTable });
  if (!row) throw new HTTPException(404, { message: "App not found" });
  return { ...row.app, name: row.name };
}
