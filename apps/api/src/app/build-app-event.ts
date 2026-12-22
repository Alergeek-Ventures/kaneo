import { and, eq } from "drizzle-orm";
import db, { schema } from "../database";

const EVENT_NAMES: Record<string, string> = {
  task_mention: "task.mentioned",
  task_comment: "task.commented",
  task_created: "task.assigned",
  task_assignee_changed: "task.assigned",
};

function stringOf(eventData: unknown, key: string) {
  const value = (eventData as Record<string, unknown> | null)?.[key];
  return typeof value === "string" ? value : null;
}

/** The webhook body for an app's notification, or null for types apps skip. */
export async function buildAppEvent(
  notification: typeof schema.notificationTable.$inferSelect,
) {
  const event = EVENT_NAMES[notification.type];
  if (!event || !notification.resourceId) return null;

  const [context] = await db
    .select({
      task: {
        id: schema.taskTable.id,
        number: schema.taskTable.number,
        title: schema.taskTable.title,
      },
      project: {
        id: schema.projectTable.id,
        name: schema.projectTable.name,
        slug: schema.projectTable.slug,
      },
      workspace: {
        id: schema.workspaceTable.id,
        name: schema.workspaceTable.name,
      },
    })
    .from(schema.taskTable)
    .innerJoin(
      schema.projectTable,
      eq(schema.projectTable.id, schema.taskTable.projectId),
    )
    .innerJoin(
      schema.workspaceTable,
      eq(schema.workspaceTable.id, schema.projectTable.workspaceId),
    )
    .where(eq(schema.taskTable.id, notification.resourceId))
    .limit(1);
  if (!context) return null;

  const actorId = stringOf(notification.eventData, "actorId");
  // isApp lets a receiver ignore other apps instead of answering them forever.
  const [actor] = actorId
    ? await db
        .select({
          id: schema.userTable.id,
          name: schema.userTable.name,
          isApp: schema.userTable.isApp,
        })
        .from(schema.userTable)
        .where(eq(schema.userTable.id, actorId))
        .limit(1)
    : [];

  const commentId = stringOf(notification.eventData, "commentId");
  const [comment] = commentId
    ? await db
        .select({
          id: schema.activityTable.id,
          content: schema.activityTable.content,
        })
        .from(schema.activityTable)
        .where(
          and(
            eq(schema.activityTable.id, commentId),
            eq(schema.activityTable.taskId, context.task.id),
            eq(schema.activityTable.type, "comment"),
          ),
        )
        .limit(1)
    : [];

  const { workspace, project, task } = context;
  const clientUrl = process.env.KANEO_CLIENT_URL || "http://localhost:5173";
  return {
    id: notification.id,
    event,
    createdAt: notification.createdAt.toISOString(),
    workspace,
    project,
    task: {
      ...task,
      url: `${clientUrl}/dashboard/workspace/${workspace.id}/project/${project.id}/task/${task.id}`,
    },
    actor: actor ?? null,
    comment: comment ?? null,
  };
}
