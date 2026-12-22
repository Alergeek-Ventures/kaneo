import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { AppTarget } from "./types";

export async function uninstallApp(param: AppTarget) {
  const response = await client.app[":workspaceId"][
    ":appId"
  ].installation.$delete({
    param,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
