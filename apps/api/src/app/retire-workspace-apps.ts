import { inArray } from "drizzle-orm";
import { schema } from "../database";
import type { DbOrTx } from "../project-access/db-or-tx";
import { retireApps } from "./retire-apps";

/** Call before deleting workspaces: the cascade cannot reach other workspaces. */
export async function retireWorkspaceApps(tx: DbOrTx, workspaceIds: string[]) {
  if (workspaceIds.length === 0) return [];
  const apps = await tx
    .select({ userId: schema.appTable.userId })
    .from(schema.appTable)
    .where(inArray(schema.appTable.workspaceId, workspaceIds));
  return retireApps(
    tx,
    apps.map((app) => app.userId),
  );
}
