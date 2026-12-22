import { createHmac } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { eq } from "drizzle-orm";
import db, { schema } from "../database";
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

/**
 * Send an app its notification. The stored notification is the durable copy:
 * an app that missed a delivery can still list it.
 */
export async function deliverAppEvent(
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
  if (!app?.url) return;

  const event = await buildAppEvent(notification);
  if (!event) return;
  const body = JSON.stringify(event);

  let failure: string | null = null;
  try {
    const secret = decryptSecret(app.secret);
    if (!secret) throw new Error("Missing signing secret");
    for (let attempt = 0; ; attempt += 1) {
      try {
        await post(app.url, secret, event.id, body);
        break;
      } catch (error) {
        const delay = RETRY_DELAYS_MS[attempt];
        if (delay === undefined || !isRetryable(error)) throw error;
        await wait(delay);
      }
    }
  } catch (error) {
    failure = safeOutboundError(error);
  }

  await db
    .update(schema.appTable)
    .set({ lastDeliveryAt: new Date(), lastDeliveryError: failure })
    .where(eq(schema.appTable.id, app.id));
}
