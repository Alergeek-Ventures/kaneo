import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { CreateAppRequest } from "./types";

export async function createApp({ workspaceId, ...json }: CreateAppRequest) {
  const response = await client.app[":workspaceId"].$post({
    param: { workspaceId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
