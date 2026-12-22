import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { UpdateAppRequest } from "./types";

export async function updateApp({
  workspaceId,
  appId,
  ...json
}: UpdateAppRequest) {
  const response = await client.app[":workspaceId"][":appId"].$patch({
    param: { workspaceId, appId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
