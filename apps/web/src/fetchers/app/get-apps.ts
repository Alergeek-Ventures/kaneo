import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export async function getApps(workspaceId: string) {
  const response = await client.app[":workspaceId"].$get({
    param: { workspaceId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
