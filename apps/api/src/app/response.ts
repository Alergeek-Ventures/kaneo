import { nullableResponseTimestamp, responseTimestamp, z } from "../openapi";
import { PROJECT_ACCESS_MODES } from "../project-access/project-access-mode";

export const appSchema = z
  .object({
    id: z.string(),
    userId: z.string().openapi({
      description:
        "The user the app acts as. Assign tasks to this ID or mention it.",
    }),
    name: z.string(),
    image: z.string().nullable(),
    description: z.string().nullable(),
    publisher: z.string().openapi({
      description: "Name of the workspace that manages the app.",
    }),
    isPublic: z.boolean().openapi({
      description: "Whether every workspace on the instance can install it.",
    }),
    owned: z.boolean().openapi({
      description: "Whether the requested workspace manages the app.",
    }),
    installation: z
      .object({
        role: z.string(),
        projectAccess: z.enum(PROJECT_ACCESS_MODES),
      })
      .nullable()
      .openapi({
        description:
          "The app's access in the requested workspace, or null when it is not installed there.",
      }),
    management: z
      .object({
        keyStart: z.string().nullable(),
        webhookUrl: z.string().nullable(),
        lastDeliveryAt: nullableResponseTimestamp,
        lastDeliveryError: z.string().nullable(),
      })
      .nullable()
      .openapi({
        description:
          "Only for managers of the workspace that owns the app. The key and webhook secret themselves are never returned here.",
      }),
    createdAt: responseTimestamp,
  })
  .openapi("App");

export const appListSchema = z.array(appSchema);

const newWebhookSecret = z.string().nullable().openapi({
  description:
    "The signing secret when this request created one, otherwise null. Shown only once.",
});

export const createdAppSchema = z
  .object({
    app: appSchema,
    key: z.string().openapi({
      description: "The app's API key. Shown only once.",
    }),
    webhookSecret: newWebhookSecret,
  })
  .openapi("CreatedApp");

export const updatedAppSchema = z
  .object({ app: appSchema, webhookSecret: newWebhookSecret })
  .openapi("UpdatedApp");

export const appKeySchema = z.object({ key: z.string() }).openapi("AppKey");

export const appWebhookSecretSchema = z
  .object({ webhookSecret: z.string() })
  .openapi("AppWebhookSecret");

export const appRemovedSchema = z
  .object({ success: z.boolean() })
  .openapi("AppRemoved");
