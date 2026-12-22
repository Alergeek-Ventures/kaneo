import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import { handleMemberRemoved } from "../../workspace-members/handle-member-removed";

async function uninstallApp(workspaceId: string, appId: string) {
  const [app] = await db
    .select({ userId: schema.appTable.userId })
    .from(schema.appTable)
    .where(eq(schema.appTable.id, appId))
    .limit(1);
  const [removed] = app
    ? await db
        .delete(schema.workspaceUserTable)
        .where(
          and(
            eq(schema.workspaceUserTable.workspaceId, workspaceId),
            eq(schema.workspaceUserTable.userId, app.userId),
          ),
        )
        .returning({ userId: schema.workspaceUserTable.userId })
    : [];
  if (!removed) {
    throw new HTTPException(404, { message: "This app is not installed" });
  }
  await handleMemberRemoved({
    workspaceId,
    userId: removed.userId,
    userRole: null,
  });
  return { success: true };
}

export default uninstallApp;
