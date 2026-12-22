import { newSigningSecret } from "../admin/webhooks/new-signing-secret";

/**
 * Columns to store for a webhook URL that validateWebhookUrl accepted. A
 * destination always has a signing secret; a removed one keeps nothing.
 */
export function resolveWebhookChange(
  webhookUrl: string | null | undefined,
  current: { webhookSecret: string | null } = { webhookSecret: null },
) {
  if (webhookUrl === undefined) return { values: {}, secret: null };
  const status = { lastDeliveryAt: null, lastDeliveryError: null };
  if (webhookUrl === null) {
    return {
      values: { ...status, webhookUrl: null, webhookSecret: null },
      secret: null,
    };
  }
  if (current.webhookSecret) {
    return { values: { ...status, webhookUrl }, secret: null };
  }
  const { secret, encrypted } = newSigningSecret();
  return {
    values: { ...status, webhookUrl, webhookSecret: encrypted },
    secret,
  };
}
