import { and, count, eq } from "drizzle-orm";
import { userTable, workspaceUserTable } from "../../database/schema";
import type { DbOrTx } from "../../project-access/db-or-tx";

/** People in the workspace. Apps do not take a seat. */
export async function countWorkspaceSeats(
  workspaceId: string,
  database: DbOrTx,
) {
  const [members] = await database
    .select({ value: count() })
    .from(workspaceUserTable)
    .innerJoin(userTable, eq(userTable.id, workspaceUserTable.userId))
    .where(
      and(
        eq(workspaceUserTable.workspaceId, workspaceId),
        eq(userTable.isApp, false),
      ),
    );
  return Math.max(1, members?.value ?? 1);
}
