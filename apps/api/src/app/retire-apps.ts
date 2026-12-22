import { inArray } from "drizzle-orm";
import { schema } from "../database";
import type { DbOrTx } from "../project-access/db-or-tx";

export type RetiredApp = {
  userId: string;
  keyIds: string[];
  workspaceIds: string[];
};

/**
 * End apps everywhere they are installed. Their user rows stay, because
 * comments and activity still name them as the author.
 */
export async function retireApps(
  tx: DbOrTx,
  userIds: string[],
): Promise<RetiredApp[]> {
  if (userIds.length === 0) return [];
  // Delete the app first: this waits for an installation in progress, whose
  // membership the deletes below must see.
  await tx
    .delete(schema.appTable)
    .where(inArray(schema.appTable.userId, userIds));
  const keys = await tx
    .delete(schema.apikeyTable)
    .where(inArray(schema.apikeyTable.referenceId, userIds))
    .returning({
      id: schema.apikeyTable.id,
      userId: schema.apikeyTable.referenceId,
    });
  await tx
    .delete(schema.workspaceMemberProjectTable)
    .where(inArray(schema.workspaceMemberProjectTable.userId, userIds));
  await tx
    .delete(schema.workspaceMemberAccessTable)
    .where(inArray(schema.workspaceMemberAccessTable.userId, userIds));
  const memberships = await tx
    .delete(schema.workspaceUserTable)
    .where(inArray(schema.workspaceUserTable.userId, userIds))
    .returning({
      userId: schema.workspaceUserTable.userId,
      workspaceId: schema.workspaceUserTable.workspaceId,
    });

  return userIds.map((userId) => ({
    userId,
    keyIds: keys.filter((key) => key.userId === userId).map((key) => key.id),
    workspaceIds: memberships
      .filter((member) => member.userId === userId)
      .map((member) => member.workspaceId),
  }));
}
