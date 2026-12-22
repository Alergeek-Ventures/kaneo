import { createId } from "@paralleldrive/cuid2";
import { validateWebhookUrl } from "../../admin/webhooks/validate-webhook-url";
import db, { schema } from "../../database";
import { appEmail } from "../app-email";
import { replaceAppKey } from "../replace-app-key";
import { resolveWebhookChange } from "../resolve-webhook-change";
import getApp from "./get-app";

async function createApp(
  workspaceId: string,
  input: {
    name: string;
    description?: string | null;
    isPublic: boolean;
    webhookUrl?: string | null;
  },
) {
  const webhook = resolveWebhookChange(
    input.webhookUrl && (await validateWebhookUrl(input.webhookUrl)),
  );
  const appId = createId();
  const userId = createId();

  const key = await db.transaction(async (tx) => {
    await tx.insert(schema.userTable).values({
      id: userId,
      name: input.name,
      email: appEmail(appId),
      isApp: true,
    });
    await tx.insert(schema.appTable).values({
      id: appId,
      workspaceId,
      userId,
      description: input.description || null,
      isPublic: input.isPublic,
      ...webhook.values,
    });
    return (await replaceAppKey(tx, { userId, name: input.name })).key;
  });

  return {
    app: await getApp(workspaceId, appId),
    key,
    webhookSecret: webhook.secret,
  };
}

export default createApp;
