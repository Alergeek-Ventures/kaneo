import { and, eq, or } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { isAssignableWorkspaceRole } from "../../admin/is-assignable-workspace-role";
import { lockWorkspace } from "../../admin/lock-workspace";
import db, { schema } from "../../database";
import type { ProjectAccessMode } from "../../project-access/project-access-mode";
import { replaceMemberProjectAccess } from "../../project-access/replace-member-project-access";
import { resolveProjectAccessRequest } from "../../project-access/resolve-project-access-request";
import { handleMemberAdded } from "../../workspace-members/handle-member-added";
import getApp from "./get-app";

async function installApp(request: {
  workspaceId: string;
  appId: string;
  actorId: string;
  role: string;
  projectAccess: ProjectAccessMode;
  projectIds: string[];
}) {
  const { workspaceId, appId, actorId, role } = request;

  const userId = await db.transaction(async (tx) => {
    const members = await lockWorkspace(tx, workspaceId);
    const [app] = await tx
      .select({ userId: schema.appTable.userId })
      .from(schema.appTable)
      .where(
        and(
          eq(schema.appTable.id, appId),
          or(
            eq(schema.appTable.workspaceId, workspaceId),
            eq(schema.appTable.isPublic, true),
          ),
        ),
      )
      // An app deleted meanwhile must not leave a member behind.
      .for("share");
    if (!app) throw new HTTPException(404, { message: "App not found" });
    if (members.some((member) => member.userId === app.userId)) {
      throw new HTTPException(409, {
        message: "This app is already installed in the workspace",
      });
    }
    if (!(await isAssignableWorkspaceRole(tx, workspaceId, role))) {
      throw new HTTPException(400, { message: "Unknown role" });
    }
    const resolution = await resolveProjectAccessRequest({
      workspaceId,
      actorId,
      targetRole: role,
      projectAccess: request.projectAccess,
      projectIds: request.projectIds,
      database: tx,
    });
    if (!resolution.ok) {
      throw new HTTPException(resolution.status, {
        message: resolution.message,
      });
    }

    await tx.insert(schema.workspaceUserTable).values({
      workspaceId,
      userId: app.userId,
      role,
      joinedAt: new Date(),
    });
    await replaceMemberProjectAccess(tx, {
      workspaceId,
      userId: app.userId,
      ...resolution.access,
    });
    return app.userId;
  });

  await handleMemberAdded(workspaceId, userId);
  return getApp(workspaceId, appId);
}

export default installApp;
