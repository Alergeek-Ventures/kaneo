import { HTTPException } from "hono/http-exception";
import listApps from "./list-apps";

/** One app as the workspace's managers see it. */
async function getApp(workspaceId: string, appId: string) {
  const [app] = await listApps(workspaceId, true, appId);
  if (!app) throw new HTTPException(404, { message: "App not found" });
  return app;
}

export default getApp;
