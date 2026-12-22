import type { Context } from "hono";
import { isProjectAccessRestricted } from "../project-access/is-project-access-restricted";
import { hasWorkspacePermission } from "../utils/require-workspace-permission";

export const MANAGE_APPS = {
  workspace: ["manage_settings"],
  member: ["update"],
};

/**
 * Whoever holds an app's key or receives its events sees all the app sees, so
 * someone limited to selected projects must not control one.
 */
export async function canControlApps(c: Context) {
  return (
    (await hasWorkspacePermission(c, MANAGE_APPS)) &&
    !(await isProjectAccessRestricted(c.get("workspaceId"), c.get("userId")))
  );
}
