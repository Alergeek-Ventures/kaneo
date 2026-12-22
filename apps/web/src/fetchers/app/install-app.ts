import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { InstallAppRequest } from "./types";

export async function installApp({
  workspaceId,
  appId,
  ...json
}: InstallAppRequest) {
  const response = await client.app[":workspaceId"][
    ":appId"
  ].installation.$post({
    param: { workspaceId, appId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
