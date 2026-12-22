import db from "../../database";
import { revokeApiKeyConnections } from "../../ws";
import { replaceAppKey } from "../replace-app-key";
import { requireOwnedApp } from "../require-owned-app";

async function rotateAppKey(workspaceId: string, appId: string) {
  const { userId, key, revokedKeyIds } = await db.transaction(async (tx) => {
    const app = await requireOwnedApp(tx, workspaceId, appId);
    return { userId: app.userId, ...(await replaceAppKey(tx, app)) };
  });
  await revokeApiKeyConnections(userId, revokedKeyIds);
  return { key };
}

export default rotateAppKey;
