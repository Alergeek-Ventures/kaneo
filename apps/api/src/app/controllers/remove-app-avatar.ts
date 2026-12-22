import { eq } from "drizzle-orm";
import db, { schema } from "../../database";
import { requireOwnedApp } from "../require-owned-app";
import getApp from "./get-app";

async function removeAppAvatar(workspaceId: string, appId: string) {
  await db.transaction(async (tx) => {
    const { userId } = await requireOwnedApp(tx, workspaceId, appId);
    await tx
      .delete(schema.userAvatarTable)
      .where(eq(schema.userAvatarTable.userId, userId));
    await tx
      .update(schema.userTable)
      .set({ image: null })
      .where(eq(schema.userTable.id, userId));
  });
  return getApp(workspaceId, appId);
}

export default removeAppAvatar;
