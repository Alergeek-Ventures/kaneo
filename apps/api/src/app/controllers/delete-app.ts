import db from "../../database";
import { announceRetiredApps } from "../announce-retired-apps";
import { requireOwnedApp } from "../require-owned-app";
import { retireApps } from "../retire-apps";

async function deleteApp(workspaceId: string, appId: string) {
  const retired = await db.transaction(async (tx) => {
    const app = await requireOwnedApp(tx, workspaceId, appId);
    return retireApps(tx, [app.userId]);
  });
  await announceRetiredApps(retired);
  return { success: true };
}

export default deleteApp;
