import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { AppTarget } from "./types";

export async function setAppAvatar({
  workspaceId,
  appId,
  ...json
}: AppTarget & { contentType: string; data: string }) {
  const response = await client.app[":workspaceId"][":appId"].avatar.$put({
    param: { workspaceId, appId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
