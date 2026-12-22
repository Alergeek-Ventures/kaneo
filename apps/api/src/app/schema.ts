import { z } from "../openapi";
import { PROJECT_ACCESS_MODES } from "../project-access/project-access-mode";

export const appWorkspaceParam = z.object({ workspaceId: z.string() });

export const appParam = z.object({
  workspaceId: z.string(),
  appId: z.string(),
});

const name = z.string().trim().min(1).max(80);
const description = z.string().trim().max(500).nullable();
const webhookUrl = z.url().max(2048).nullable().openapi({
  description:
    "Where Kaneo sends signed events when the app is mentioned or assigned a task. Null turns events off.",
});

export const createAppBody = z.object({
  name,
  description: description.optional(),
  isPublic: z.boolean().default(false),
  webhookUrl: webhookUrl.optional(),
});

export const updateAppBody = z.object({
  name: name.optional(),
  description: description.optional(),
  isPublic: z.boolean().optional(),
  webhookUrl: webhookUrl.optional(),
});

export const installAppBody = z.object({
  role: z.string().default("member").openapi({
    description: "Any workspace role except owner.",
  }),
  projectAccess: z.enum(PROJECT_ACCESS_MODES).default("all"),
  projectIds: z.array(z.string()).default([]).openapi({
    description:
      'Projects the app can access when projectAccess is "selected".',
  }),
});
