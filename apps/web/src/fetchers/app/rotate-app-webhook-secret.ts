import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { AppTarget } from "./types";

export async function rotateAppWebhookSecret(param: AppTarget) {
  const response = await client.app[":workspaceId"][":appId"][
    "webhook-secret"
  ].$post({
    param,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
