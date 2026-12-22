import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { AppTarget } from "./types";

export async function rotateAppKey(param: AppTarget) {
  const response = await client.app[":workspaceId"][":appId"].key.$post({
    param,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
