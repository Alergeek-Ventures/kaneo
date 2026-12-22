import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import { decodeAvatarUpload } from "../../user/avatar";
import saveAvatar from "../../user/controllers/save-avatar";
import { requireOwnedApp } from "../require-owned-app";
import getApp from "./get-app";

async function setAppAvatar(
  workspaceId: string,
  appId: string,
  upload: { contentType: string; data: string },
) {
  try {
    decodeAvatarUpload(upload);
  } catch (error) {
    throw new HTTPException(400, {
      message: error instanceof Error ? error.message : "Invalid avatar upload",
    });
  }
  await db.transaction(async (tx) => {
    const { userId } = await requireOwnedApp(tx, workspaceId, appId);
    const avatar = await saveAvatar({ userId, ...upload }, tx);
    await tx
      .update(schema.userTable)
      .set({ image: avatar.url })
      .where(eq(schema.userTable.id, userId));
  });
  return getApp(workspaceId, appId);
}

export default setAppAvatar;
