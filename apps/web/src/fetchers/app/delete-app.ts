import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { AppTarget } from "./types";

export async function deleteApp(param: AppTarget) {
  const response = await client.app[":workspaceId"][":appId"].$delete({
    param,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
