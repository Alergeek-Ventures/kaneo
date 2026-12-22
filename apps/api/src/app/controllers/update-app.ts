import { eq } from "drizzle-orm";
import db, { schema } from "../../database";
import { requireOwnedApp } from "../require-owned-app";
import { resolveWebhookChange } from "../resolve-webhook-change";
import getApp from "./get-app";

async function updateApp(
  workspaceId: string,
  appId: string,
  input: {
    name?: string;
    description?: string | null;
    isPublic?: boolean;
    webhookUrl?: string | null;
  },
) {
  const webhookSecret = await db.transaction(async (tx) => {
    const app = await requireOwnedApp(tx, workspaceId, appId);
    const webhook = await resolveWebhookChange(input.webhookUrl, app);
    if (input.name !== undefined) {
      await tx
        .update(schema.userTable)
        .set({ name: input.name })
        .where(eq(schema.userTable.id, app.userId));
    }
    // Making an app private hides it from other workspaces. Those that already
    // installed it keep it until they remove it.
    await tx
      .update(schema.appTable)
      .set({
        description:
          input.description === undefined
            ? undefined
            : input.description || null,
        isPublic: input.isPublic,
        ...webhook.values,
        updatedAt: new Date(),
      })
      .where(eq(schema.appTable.id, appId));
    return webhook.secret;
  });

  return { app: await getApp(workspaceId, appId), webhookSecret };
}

export default updateApp;
