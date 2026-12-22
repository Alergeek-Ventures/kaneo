import {
  apiRouter,
  type BaseVariables,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import { MAX_AVATAR_BYTES, MAX_AVATAR_REQUEST_BYTES } from "../user/avatar";
import { uploadAvatarBody } from "../user/schema";
import { boundedRequestBody } from "../utils/bounded-request-body";
import { requireUserSession } from "../utils/require-user-session";
import { requireWorkspacePermission } from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import { canControlApps } from "./can-control-apps";
import { requireAppControl } from "./require-app-control";
import createAppCtrl from "./controllers/create-app";
import deleteAppCtrl from "./controllers/delete-app";
import installAppCtrl from "./controllers/install-app";
import listAppsCtrl from "./controllers/list-apps";
import removeAppAvatarCtrl from "./controllers/remove-app-avatar";
import rotateAppKeyCtrl from "./controllers/rotate-app-key";
import rotateAppWebhookSecretCtrl from "./controllers/rotate-app-webhook-secret";
import setAppAvatarCtrl from "./controllers/set-app-avatar";
import uninstallAppCtrl from "./controllers/uninstall-app";
import updateAppCtrl from "./controllers/update-app";
import {
  appKeySchema,
  appListSchema,
  appRemovedSchema,
  appSchema,
  appWebhookSecretSchema,
  createdAppSchema,
  updatedAppSchema,
} from "./response";
import {
  appParam,
  appWorkspaceParam,
  createAppBody,
  installAppBody,
  updateAppBody,
} from "./schema";

// A key must not mint another identity: an app could otherwise outlive its own
// removal by creating a second one.
const manageApps = [
  requireUserSession,
  workspaceAccess.fromParam("workspaceId"),
  requireAppControl,
];

const manageInstallation = [
  requireUserSession,
  workspaceAccess.fromParam("workspaceId"),
  requireWorkspacePermission({ workspace: ["manage_settings"] }),
];

const forbidden = errorResponse(
  "Missing workspace:manage_settings or member:update, limited to selected projects, or authenticated with an API key",
);

const listAppsRoute = createRoute({
  method: "get",
  operationId: "listApps",
  path: "/{workspaceId}",
  tags: ["Apps"],
  summary: "List apps",
  description:
    "List the apps this workspace manages, has installed, or can install because they are public.",
  middleware: [
    workspaceAccess.fromParam("workspaceId"),
    requireWorkspacePermission({ workspace: ["read"] }),
  ] as const,
  request: { params: appWorkspaceParam },
  responses: {
    200: jsonResponse("Apps, sorted by name", appListSchema),
    403: errorResponse("Missing workspace:read permission"),
    404: errorResponse("Workspace not found"),
  },
});

const createAppRoute = createRoute({
  method: "post",
  operationId: "createApp",
  path: "/{workspaceId}",
  tags: ["Apps"],
  summary: "Create app",
  description:
    "Create an app with its own identity and API key. It has no access to any workspace until it is installed.",
  middleware: manageApps,
  request: {
    params: appWorkspaceParam,
    body: {
      required: true,
      content: { "application/json": { schema: createAppBody } },
    },
  },
  responses: {
    200: jsonResponse("The app and its key", createdAppSchema),
    400: errorResponse("Invalid body or webhook URL"),
    403: forbidden,
    404: errorResponse("Workspace not found"),
    409: errorResponse(
      "A webhook needs NOTIFICATION_SECRET_ENCRYPTION_KEY on the server",
    ),
  },
});

const updateAppRoute = createRoute({
  method: "patch",
  operationId: "updateApp",
  path: "/{workspaceId}/{appId}",
  tags: ["Apps"],
  summary: "Update app",
  description:
    "Change an app this workspace manages. Making it private stops new installations; workspaces that already installed it keep it.",
  middleware: manageApps,
  request: {
    params: appParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateAppBody } },
    },
  },
  responses: {
    200: jsonResponse("The updated app", updatedAppSchema),
    400: errorResponse("Invalid body or webhook URL"),
    403: forbidden,
    404: errorResponse("App not found in this workspace"),
    409: errorResponse(
      "A webhook needs NOTIFICATION_SECRET_ENCRYPTION_KEY on the server",
    ),
  },
});

const deleteAppRoute = createRoute({
  method: "delete",
  operationId: "deleteApp",
  path: "/{workspaceId}/{appId}",
  tags: ["Apps"],
  summary: "Delete app",
  description:
    "Delete an app this workspace manages, revoke its key, and remove it from every workspace. Its comments and activity stay.",
  middleware: manageApps,
  request: { params: appParam },
  responses: {
    200: jsonResponse("App deleted", appRemovedSchema),
    403: forbidden,
    404: errorResponse("App not found in this workspace"),
  },
});

const setAppAvatarRoute = createRoute({
  method: "put",
  operationId: "setAppAvatar",
  path: "/{workspaceId}/{appId}/avatar",
  tags: ["Apps"],
  summary: "Set app avatar",
  description: `Store a base64 encoded picture (PNG, JPEG, or WebP, up to ${Math.floor(
    MAX_AVATAR_BYTES / 1024,
  )}KB) for an app this workspace manages.`,
  middleware: [
    ...manageApps,
    boundedRequestBody(MAX_AVATAR_REQUEST_BYTES),
  ] as const,
  request: {
    params: appParam,
    body: {
      required: true,
      content: { "application/json": { schema: uploadAvatarBody } },
    },
  },
  responses: {
    200: jsonResponse("The app with its new picture", appSchema),
    400: errorResponse("Unsupported, invalid, or oversized image"),
    403: forbidden,
    404: errorResponse("App not found in this workspace"),
    413: errorResponse("Request body is too large"),
  },
});

const removeAppAvatarRoute = createRoute({
  method: "delete",
  operationId: "removeAppAvatar",
  path: "/{workspaceId}/{appId}/avatar",
  tags: ["Apps"],
  summary: "Remove app avatar",
  description: "Remove the picture of an app this workspace manages.",
  middleware: manageApps,
  request: { params: appParam },
  responses: {
    200: jsonResponse("The app without a picture", appSchema),
    403: forbidden,
    404: errorResponse("App not found in this workspace"),
  },
});

const rotateAppKeyRoute = createRoute({
  method: "post",
  operationId: "rotateAppKey",
  path: "/{workspaceId}/{appId}/key",
  tags: ["Apps"],
  summary: "Replace app key",
  description: "Issue a new API key. The previous key stops working at once.",
  middleware: manageApps,
  request: { params: appParam },
  responses: {
    200: jsonResponse("The new key, shown only once", appKeySchema),
    403: forbidden,
    404: errorResponse("App not found in this workspace"),
  },
});

const rotateAppWebhookSecretRoute = createRoute({
  method: "post",
  operationId: "rotateAppWebhookSecret",
  path: "/{workspaceId}/{appId}/webhook-secret",
  tags: ["Apps"],
  summary: "Replace app webhook secret",
  description: "Issue a new signing secret for the app's webhook.",
  middleware: manageApps,
  request: { params: appParam },
  responses: {
    200: jsonResponse(
      "The new secret, shown only once",
      appWebhookSecretSchema,
    ),
    403: forbidden,
    404: errorResponse("App not found in this workspace"),
    409: errorResponse(
      "The app has no webhook, or the server lacks NOTIFICATION_SECRET_ENCRYPTION_KEY",
    ),
  },
});

const installAppRoute = createRoute({
  method: "post",
  operationId: "installApp",
  path: "/{workspaceId}/{appId}/installation",
  tags: ["Apps"],
  summary: "Install app",
  description:
    "Give a public app, or one this workspace manages, access to the workspace with a role and either every project or selected ones.",
  middleware: [
    ...manageInstallation,
    // Installing also picks a role, which takes the same right as changing one.
    requireWorkspacePermission({ member: ["create", "update"] }),
  ] as const,
  request: {
    params: appParam,
    body: {
      required: true,
      content: { "application/json": { schema: installAppBody } },
    },
  },
  responses: {
    200: jsonResponse("The installed app", appSchema),
    400: errorResponse("Unknown role, or a project from another workspace"),
    403: errorResponse(
      "Missing workspace:manage_settings, member:create, or member:update, granting a project you can't access, or authenticated with an API key",
    ),
    404: errorResponse("App not found, or private to another workspace"),
    409: errorResponse("Already installed"),
  },
});

const uninstallAppRoute = createRoute({
  method: "delete",
  operationId: "uninstallApp",
  path: "/{workspaceId}/{appId}/installation",
  tags: ["Apps"],
  summary: "Uninstall app",
  description:
    "Remove the app's access to this workspace. The app itself and its other installations stay.",
  middleware: [
    ...manageInstallation,
    requireWorkspacePermission({ member: ["delete"] }),
  ] as const,
  request: { params: appParam },
  responses: {
    200: jsonResponse("App removed from the workspace", appRemovedSchema),
    403: errorResponse(
      "Missing workspace:manage_settings or member:delete, or authenticated with an API key",
    ),
    404: errorResponse("The app is not installed in this workspace"),
  },
});

const app = apiRouter<BaseVariables & { workspaceId: string }>()
  .openapi(listAppsRoute, async (c) =>
    c.json(
      await listAppsCtrl(c.get("workspaceId"), await canControlApps(c)),
      200,
    ),
  )
  .openapi(createAppRoute, async (c) =>
    c.json(await createAppCtrl(c.get("workspaceId"), c.req.valid("json")), 200),
  )
  .openapi(updateAppRoute, async (c) =>
    c.json(
      await updateAppCtrl(
        c.get("workspaceId"),
        c.req.valid("param").appId,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(deleteAppRoute, async (c) =>
    c.json(
      await deleteAppCtrl(c.get("workspaceId"), c.req.valid("param").appId),
      200,
    ),
  )
  .openapi(setAppAvatarRoute, async (c) =>
    c.json(
      await setAppAvatarCtrl(
        c.get("workspaceId"),
        c.req.valid("param").appId,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(removeAppAvatarRoute, async (c) =>
    c.json(
      await removeAppAvatarCtrl(
        c.get("workspaceId"),
        c.req.valid("param").appId,
      ),
      200,
    ),
  )
  .openapi(rotateAppKeyRoute, async (c) =>
    c.json(
      await rotateAppKeyCtrl(c.get("workspaceId"), c.req.valid("param").appId),
      200,
    ),
  )
  .openapi(rotateAppWebhookSecretRoute, async (c) =>
    c.json(
      await rotateAppWebhookSecretCtrl(
        c.get("workspaceId"),
        c.req.valid("param").appId,
      ),
      200,
    ),
  )
  .openapi(installAppRoute, async (c) =>
    c.json(
      await installAppCtrl({
        workspaceId: c.get("workspaceId"),
        appId: c.req.valid("param").appId,
        actorId: c.get("userId"),
        ...c.req.valid("json"),
      }),
      200,
    ),
  )
  .openapi(uninstallAppRoute, async (c) =>
    c.json(
      await uninstallAppCtrl(c.get("workspaceId"), c.req.valid("param").appId),
      200,
    ),
  );

export default app;
