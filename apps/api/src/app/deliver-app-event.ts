import { createHmac } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { and, eq } from "drizzle-orm";
import db, { schema } from "../database";
import { canReceiveResourceNotification } from "../notification/resource-access";
import { decryptSecret } from "../notification-preferences/secrets";
import {
  OutboundRequestError,
  safeOutboundError,
  sendOutboundRequest,
} from "../utils/outbound-request";
import { buildAppEvent } from "./build-app-event";

const RETRY_DELAYS_MS = [1_000, 4_000];

function isRetryable(error: unknown) {
  if (!(error instanceof OutboundRequestError)) return false;
  if (error.reason === "network" || error.reason === "timeout") return true;
  const status = error.status ?? 0;
  return status === 408 || status === 429 || status >= 500;
}

async function post(url: string, secret: string, id: string, body: string) {
  // Signed again on each attempt, so receivers can reject old timestamps.
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac("sha256", secret)
    .update(`${timestamp}.${body}`)
    .digest("hex");
  await sendOutboundRequest(
    url,
    {
      body,
      headers: {
        "content-type": "application/json",
        "x-kaneo-timestamp": timestamp,
        "x-kaneo-signature": `sha256=${signature}`,
        "x-kaneo-delivery": id,
      },
    },
    { publicDestination: true, timeoutMs: 5_000 },
  );
}

/** Where to send now, or null once the app may no longer receive the event. */
async function currentDestination(
  notification: typeof schema.notificationTable.$inferSelect,
) {
  const [app] = await db
    .select({
      id: schema.appTable.id,
      url: schema.appTable.webhookUrl,
      secret: schema.appTable.webhookSecret,
    })
    .from(schema.appTable)
    .where(eq(schema.appTable.userId, notification.userId))
    .limit(1);
  if (!app?.url) return null;
  const allowed = await canReceiveResourceNotification(
    notification.userId,
    notification.resourceId,
    notification.resourceType,
  );
  return allowed ? { ...app, url: app.url } : null;
}

async function recordDelivery(
  { id, url }: { id: string; url: string },
  error: string | null,
) {
  await db
    .update(schema.appTable)
    .set({ lastDeliveryAt: new Date(), lastDeliveryError: error })
    // A result for a replaced URL says nothing about the current one.
    .where(
      and(eq(schema.appTable.id, id), eq(schema.appTable.webhookUrl, url)),
    );
}

/**
 * Send an app its notification. The stored notification is the durable copy:
 * an app that missed a delivery can still list it.
 */
export async function deliverAppEvent(
  notification: typeof schema.notificationTable.$inferSelect,
) {
  let app = await currentDestination(notification);
  const event = app && (await buildAppEvent(notification));
  if (!event) return;
  const body = JSON.stringify(event);

  for (let attempt = 0; app; attempt += 1) {
    try {
      const secret = decryptSecret(app.secret);
      if (!secret) throw new Error("Missing signing secret");
      await post(app.url, secret, event.id, body);
      await recordDelivery(app, null);
      return;
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isRetryable(error)) {
        await recordDelivery(app, safeOutboundError(error));
        return;
      }
      await wait(delay);
      app = await currentDestination(notification);
    }
  }
}
