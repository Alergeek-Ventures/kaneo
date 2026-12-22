import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { newSigningSecret } from "../../admin/webhooks/new-signing-secret";
import db, { schema } from "../../database";
import { requireOwnedApp } from "../require-owned-app";

async function rotateAppWebhookSecret(workspaceId: string, appId: string) {
  return db.transaction(async (tx) => {
    const app = await requireOwnedApp(tx, workspaceId, appId);
    if (!app.webhookUrl) {
      throw new HTTPException(409, { message: "This app has no webhook" });
    }
    const { secret, encrypted } = newSigningSecret();
    await tx
      .update(schema.appTable)
      .set({ webhookSecret: encrypted })
      .where(eq(schema.appTable.id, appId));
    return { webhookSecret: secret };
  });
}

export default rotateAppWebhookSecret;
