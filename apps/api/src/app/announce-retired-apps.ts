import { publishEvent } from "../events";
import { revokeApiKeyConnections } from "../ws";
import type { RetiredApp } from "./retire-apps";

/**
 * Close live connections and refresh member lists. Account deletion calls this
 * inside its transaction, so it must not touch the rows retireApps deleted.
 */
export async function announceRetiredApps(apps: RetiredApp[]) {
  for (const { userId, keyIds, workspaceIds } of apps) {
    await revokeApiKeyConnections(userId, keyIds);
    for (const workspaceId of workspaceIds) {
      await publishEvent("project_members.updated", { workspaceId });
    }
  }
}
