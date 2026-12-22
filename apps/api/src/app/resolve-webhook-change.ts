import { newSigningSecret } from "../admin/webhooks/new-signing-secret";
import { validateWebhookUrl } from "../admin/webhooks/validate-webhook-url";

/** A destination always has a signing secret; a removed one keeps nothing. */
export async function resolveWebhookChange(
  requested: string | null | undefined,
  current: { webhookSecret: string | null } = { webhookSecret: null },
) {
  if (requested === undefined) return { values: {}, secret: null };
  if (requested === null) {
    return {
      values: {
        webhookUrl: null,
        webhookSecret: null,
        lastDeliveryAt: null,
        lastDeliveryError: null,
      },
      secret: null,
    };
  }
  const webhookUrl = await validateWebhookUrl(requested);
  if (current.webhookSecret) return { values: { webhookUrl }, secret: null };
  const { secret, encrypted } = newSigningSecret();
  return { values: { webhookUrl, webhookSecret: encrypted }, secret };
}
