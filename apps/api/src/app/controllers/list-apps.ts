import { and, asc, eq, isNotNull, isNull, or } from "drizzle-orm";
import db, { schema } from "../../database";

/** Apps this workspace manages, has installed, or can install. */
async function listApps(
  workspaceId: string,
  canManage: boolean,
  appId?: string,
) {
  const { appTable, apikeyTable, userTable, workspaceTable } = schema;
  const member = schema.workspaceUserTable;
  const access = schema.workspaceMemberAccessTable;
  const rows = await db
    .select({
      app: appTable,
      name: userTable.name,
      image: userTable.image,
      publisher: workspaceTable.name,
      role: member.role,
      projectAccess: access.projectAccess,
      keyStart: apikeyTable.start,
    })
    .from(appTable)
    .innerJoin(userTable, eq(userTable.id, appTable.userId))
    .innerJoin(workspaceTable, eq(workspaceTable.id, appTable.workspaceId))
    .leftJoin(apikeyTable, eq(apikeyTable.referenceId, appTable.userId))
    .leftJoin(
      member,
      and(
        eq(member.userId, appTable.userId),
        eq(member.workspaceId, workspaceId),
      ),
    )
    .leftJoin(
      access,
      and(
        eq(access.userId, appTable.userId),
        eq(access.workspaceId, workspaceId),
      ),
    )
    .where(
      and(
        appId ? eq(appTable.id, appId) : undefined,
        or(
          eq(appTable.workspaceId, workspaceId),
          and(eq(appTable.isPublic, true), isNull(workspaceTable.archivedAt)),
          isNotNull(member.id),
        ),
      ),
    )
    .orderBy(asc(userTable.name), asc(appTable.id));

  return rows.map(({ app, role, projectAccess, keyStart, ...identity }) => {
    const owned = app.workspaceId === workspaceId;
    return {
      id: app.id,
      userId: app.userId,
      ...identity,
      description: app.description,
      isPublic: app.isPublic,
      owned,
      installation:
        role === null
          ? null
          : {
              role,
              projectAccess:
                projectAccess === "selected"
                  ? ("selected" as const)
                  : ("all" as const),
            },
      management:
        owned && canManage
          ? {
              keyStart,
              webhookUrl: app.webhookUrl,
              lastDeliveryAt: app.lastDeliveryAt,
              lastDeliveryError: app.lastDeliveryError,
            }
          : null,
      createdAt: app.createdAt,
    };
  });
}

export default listApps;
