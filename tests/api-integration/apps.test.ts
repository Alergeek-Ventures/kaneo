import { createHmac, randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import { countWorkspaceSeats } from "../../apps/api/src/billing/controllers/count-workspace-seats";
import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { signUpWithSession } from "./helpers/auth-session";
import { resetTestDatabase } from "./helpers/database";
import { createProjectFixture } from "./helpers/fixtures";
import { startWebhookReceiver } from "./helpers/webhook-receiver";

type Json = Record<string, any>;

let app: ReturnType<typeof createApp>["app"];
let receiver: Awaited<ReturnType<typeof startWebhookReceiver>>;

async function call(
  path: string,
  auth: Record<string, string>,
  method = "GET",
  body?: unknown,
) {
  const response = await app.request(`/api${path}`, {
    method,
    headers: {
      ...auth,
      origin: "http://localhost:5173",
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json: Json = {};
  try {
    json = JSON.parse(text);
  } catch {
    json = { text };
  }
  return { status: response.status, json };
}

async function createOwner(name: string) {
  const { userId, cookies } = await signUpWithSession(app, {
    email: `${randomUUID()}@example.com`,
    name,
  });
  const auth = { cookie: cookies };
  const created = await call("/auth/organization/create", auth, "POST", {
    name: `${name} workspace`,
    slug: randomUUID(),
  });
  expect(created.status, JSON.stringify(created.json)).toBe(200);
  const workspaceId = created.json.id as string;
  const { project } = await createProjectFixture({ workspaceId });
  return { userId, auth, workspaceId, projectId: project.id };
}

type Owner = Awaited<ReturnType<typeof createOwner>>;

async function register(owner: Owner, body: Json = {}) {
  const created = await call(`/app/${owner.workspaceId}`, owner.auth, "POST", {
    name: "Manfrod",
    ...body,
  });
  expect(created.status, JSON.stringify(created.json)).toBe(200);
  return created.json as {
    app: Json;
    key: string;
    webhookSecret: string | null;
  };
}

function install(owner: Owner, appId: string, body: Json = {}) {
  return call(
    `/app/${owner.workspaceId}/${appId}/installation`,
    owner.auth,
    "POST",
    body,
  );
}

const bearer = (key: string) => ({ authorization: `Bearer ${key}` });

async function createTask(owner: Owner, body: Json = {}) {
  const created = await call(`/task/${owner.projectId}`, owner.auth, "POST", {
    title: "Fix the invoice",
    description: "",
    priority: "low",
    status: "to-do",
    ...body,
  });
  expect(created.status, JSON.stringify(created.json)).toBe(200);
  return created.json as { id: string };
}

beforeEach(async () => {
  await resetTestDatabase();
  vi.stubEnv("NOTIFICATION_SECRET_ENCRYPTION_KEY", "test-only-app-key");
  vi.stubEnv("KANEO_ALLOW_PRIVATE_WEBHOOK_DESTINATIONS", "true");
  ({ app } = createApp());
  receiver = await startWebhookReceiver();
});

afterEach(async () => {
  await receiver.close();
  vi.unstubAllEnvs();
});

describe("API integration: apps", () => {
  it("gives an installed app its own identity and only the granted projects", async () => {
    const owner = await createOwner("Owner");
    const { project: hidden } = await createProjectFixture({
      workspaceId: owner.workspaceId,
      name: "Hidden",
    });
    const { app: created, key } = await register(owner);
    const tasks = `/task/tasks/${owner.projectId}`;

    expect(key).toMatch(/^kaneo_app_/);
    expect(created.installation).toBeNull();
    expect((await call(tasks, bearer(key))).status).toBe(404);

    const installed = await install(owner, created.id, {
      role: "member",
      projectAccess: "selected",
      projectIds: [owner.projectId],
    });
    expect(installed.status, JSON.stringify(installed.json)).toBe(200);
    expect(installed.json.installation).toEqual({
      role: "member",
      projectAccess: "selected",
    });

    expect((await call(tasks, bearer(key))).status).toBe(200);
    expect((await call(`/task/tasks/${hidden.id}`, bearer(key))).status).toBe(
      403,
    );

    const me = await call("/user/me", bearer(key));
    expect(me.json).toMatchObject({ id: created.userId, name: "Manfrod" });

    const task = await createTask(owner);
    const comment = await call(`/comment/${task.id}`, bearer(key), "POST", {
      content: "On it",
    });
    expect(comment.status, JSON.stringify(comment.json)).toBe(200);
    expect(comment.json.userId).toBe(created.userId);
    expect(await countWorkspaceSeats(owner.workspaceId, db)).toBe(1);
  });

  it("lets other workspaces install an app only while it is public", async () => {
    const publisher = await createOwner("Publisher");
    const other = await createOwner("Other");
    const { app: created, key } = await register(publisher);
    const listed = async () =>
      (await call(`/app/${other.workspaceId}`, other.auth))
        .json as unknown as Json[];

    expect(await listed()).toEqual([]);
    expect((await install(other, created.id)).status).toBe(404);

    const path = `/app/${publisher.workspaceId}/${created.id}`;
    await call(path, publisher.auth, "PATCH", { isPublic: true });
    expect(await listed()).toMatchObject([
      { id: created.id, owned: false, installation: null, management: null },
    ]);
    // Installing does not hand over management.
    expect(
      (
        await call(
          `/app/${other.workspaceId}/${created.id}/key`,
          other.auth,
          "POST",
        )
      ).status,
    ).toBe(404);

    expect((await install(other, created.id)).status).toBe(200);
    expect((await install(other, created.id)).status).toBe(409);
    await call(path, publisher.auth, "PATCH", { isPublic: false });
    expect(await listed()).toHaveLength(1);
    expect(
      (await call(`/task/tasks/${other.projectId}`, bearer(key))).status,
    ).toBe(200);

    const removed = await call(
      `/app/${other.workspaceId}/${created.id}/installation`,
      other.auth,
      "DELETE",
    );
    expect(removed.status).toBe(200);
    expect(
      (await call(`/task/tasks/${other.projectId}`, bearer(key))).status,
    ).toBe(404);
    expect(await listed()).toEqual([]);
  });

  it("replaces the key, and deleting the app keeps what it wrote", async () => {
    const owner = await createOwner("Owner");
    const { app: created, key } = await register(owner);
    await install(owner, created.id);
    const task = await createTask(owner);
    await call(`/comment/${task.id}`, bearer(key), "POST", {
      content: "Done",
    });

    const path = `/app/${owner.workspaceId}/${created.id}`;
    const rotated = await call(`${path}/key`, owner.auth, "POST");
    expect(rotated.status).toBe(200);
    expect((await call("/user/me", bearer(key))).status).toBe(401);
    expect((await call("/user/me", bearer(rotated.json.key))).status).toBe(200);

    expect((await call(path, owner.auth, "DELETE")).status).toBe(200);
    expect((await call("/user/me", bearer(rotated.json.key))).status).toBe(401);
    const comments = await db
      .select({ author: schema.userTable.name })
      .from(schema.activityTable)
      .innerJoin(
        schema.userTable,
        eq(schema.userTable.id, schema.activityTable.userId),
      )
      .where(
        and(
          eq(schema.activityTable.taskId, task.id),
          eq(schema.activityTable.type, "comment"),
        ),
      );
    expect(comments).toEqual([{ author: "Manfrod" }]);
  });

  it("refuses app keys for managing apps and workspaces, even as admin", async () => {
    const owner = await createOwner("Owner");
    const { app: created, key } = await register(owner);
    await install(owner, created.id, { role: "admin" });

    expect(
      (
        await call(`/app/${owner.workspaceId}`, bearer(key), "POST", {
          name: "Second",
        })
      ).status,
    ).toBe(403);
    for (const header of [bearer(key), { "x-api-key": key }]) {
      const workspace = await call(
        "/auth/organization/create",
        header,
        "POST",
        { name: "Escape", slug: randomUUID() },
      );
      expect(workspace.status).toBeGreaterThanOrEqual(400);
    }
    const listed = await call("/auth/organization/list", { "x-api-key": key });
    expect(listed.json).toMatchObject([{ id: owner.workspaceId }]);

    const [member] = await db
      .select({ id: schema.workspaceUserTable.id })
      .from(schema.workspaceUserTable)
      .where(eq(schema.workspaceUserTable.userId, created.userId));
    const promoted = await call(
      "/auth/organization/update-member-role",
      owner.auth,
      "POST",
      {
        memberId: member?.id,
        role: "owner",
        organizationId: owner.workspaceId,
      },
    );
    expect(promoted.json).toMatchObject({ code: "APP_CANNOT_OWN_WORKSPACE" });
  });

  it("requires permission to manage the workspace", async () => {
    const owner = await createOwner("Owner");
    const { app: created } = await register(owner, {
      webhookUrl: receiver.url,
    });
    const member = await createOwner("Member");
    expect(
      (await call(`/app/${owner.workspaceId}`, member.auth)).status,
    ).toBeGreaterThanOrEqual(403);
    await db.insert(schema.workspaceUserTable).values({
      workspaceId: owner.workspaceId,
      userId: member.userId,
      role: "member",
      joinedAt: new Date(),
    });

    const listed = await call(`/app/${owner.workspaceId}`, member.auth);
    expect(listed.json).toMatchObject([{ id: created.id, management: null }]);
    expect(
      (
        await call(
          `/app/${owner.workspaceId}/${created.id}/key`,
          member.auth,
          "POST",
        )
      ).status,
    ).toBe(403);
  });

  it("keeps apps out of reach of a manager limited to some projects", async () => {
    const owner = await createOwner("Owner");
    const { app: created } = await register(owner);
    await install(owner, created.id);
    const manager = await createOwner("Manager");
    await db.insert(schema.workspaceUserTable).values({
      workspaceId: owner.workspaceId,
      userId: manager.userId,
      role: "admin",
      joinedAt: new Date(),
    });
    await db.insert(schema.workspaceMemberAccessTable).values({
      workspaceId: owner.workspaceId,
      userId: manager.userId,
      projectAccess: "selected",
    });

    const path = `/app/${owner.workspaceId}/${created.id}`;
    const attempts = [
      await call(`${path}/key`, manager.auth, "POST"),
      await call(path, manager.auth, "PATCH", { webhookUrl: receiver.url }),
      await call(path, manager.auth, "DELETE"),
      await call(`/app/${owner.workspaceId}`, manager.auth, "POST", {
        name: "Second",
      }),
    ];
    expect(attempts.map(({ status }) => status)).toEqual([403, 403, 403, 403]);
    const listed = await call(`/app/${owner.workspaceId}`, manager.auth);
    expect(listed.json).toMatchObject([{ id: created.id, management: null }]);

    await db
      .delete(schema.workspaceMemberAccessTable)
      .where(eq(schema.workspaceMemberAccessTable.userId, manager.userId));
    expect((await call(`${path}/key`, manager.auth, "POST")).status).toBe(200);
  });

  it("stops offering a public app once its workspace is archived", async () => {
    const publisher = await createOwner("Publisher");
    const other = await createOwner("Other");
    const { app: created } = await register(publisher, { isPublic: true });
    await db
      .update(schema.workspaceTable)
      .set({ archivedAt: new Date() })
      .where(eq(schema.workspaceTable.id, publisher.workspaceId));
    expect((await call(`/app/${other.workspaceId}`, other.auth)).json).toEqual(
      [],
    );
    expect((await install(other, created.id)).status).toBe(404);
  });

  it("accepts the app key on the MCP endpoint", async () => {
    const owner = await createOwner("Owner");
    const { app: created, key } = await register(owner);
    await install(owner, created.id);
    const list = (token: string) =>
      app.request("/api/mcp", {
        method: "POST",
        headers: {
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          ...bearer(token),
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      });
    const response = await list(key);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("list_workspaces");
    expect((await list("kaneo_app_unknown")).status).toBe(401);
  });
});

describe("API integration: app events", () => {
  it("signs mentions and assignments, and retries a failed delivery", async () => {
    const owner = await createOwner("Owner");
    const { app: created, webhookSecret } = await register(owner, {
      webhookUrl: receiver.url,
    });
    await install(owner, created.id);
    expect(webhookSecret).toBeTruthy();

    receiver.statuses.push(503);
    const task = await createTask(owner, { userId: created.userId });
    await expect
      .poll(() => receiver.requests.length, { timeout: 5000 })
      .toBe(2);
    const [first, retry] = receiver.requests;
    expect(retry?.body).toBe(first?.body);
    expect(retry?.headers["x-kaneo-signature"]).toBe(
      `sha256=${createHmac("sha256", webhookSecret ?? "")
        .update(`${retry?.headers["x-kaneo-timestamp"]}.${retry?.body}`)
        .digest("hex")}`,
    );
    const assigned = JSON.parse(retry?.body ?? "{}");
    expect(assigned).toMatchObject({
      event: "task.assigned",
      workspace: { id: owner.workspaceId },
      project: { id: owner.projectId },
      task: { id: task.id, title: "Fix the invoice" },
      actor: { id: owner.userId, name: "Owner", isApp: false },
      comment: null,
    });
    expect(retry?.headers["x-kaneo-delivery"]).toBe(assigned.id);

    const mention = `<kaneo-mention id="${created.userId}" label="Manfrod"></kaneo-mention> can you check?`;
    const comment = await call(`/comment/${task.id}`, owner.auth, "POST", {
      content: mention,
    });
    await expect
      .poll(() => receiver.requests.length, { timeout: 5000 })
      .toBe(3);
    expect(JSON.parse(receiver.requests[2]?.body ?? "{}")).toMatchObject({
      event: "task.mentioned",
      task: { id: task.id },
      comment: { id: comment.json.id, content: mention },
    });

    await expect
      .poll(async () => {
        const listed = await call(`/app/${owner.workspaceId}`, owner.auth);
        return (listed.json as unknown as Json[])[0]?.management;
      })
      .toMatchObject({
        lastDeliveryAt: expect.any(String),
        lastDeliveryError: null,
      });
  });

  it("does not sign events the app writes for itself", async () => {
    const owner = await createOwner("Owner");
    const { app: created, key } = await register(owner, {
      webhookUrl: receiver.url,
    });
    await install(owner, created.id);
    const task = await createTask(owner);
    const forged = await call("/notification", bearer(key), "POST", {
      title: "Mention",
      message: "Forged",
      type: "task_mention",
      eventData: { actorId: owner.userId },
      relatedEntityId: task.id,
      relatedEntityType: "task",
    });
    expect(forged.status, JSON.stringify(forged.json)).toBe(200);
    expect(forged.json.id).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(receiver.requests).toEqual([]);
  });

  it("sends nothing about a project the app cannot access", async () => {
    const owner = await createOwner("Owner");
    const { project } = await createProjectFixture({
      workspaceId: owner.workspaceId,
      name: "Visible",
    });
    const { app: created } = await register(owner, {
      webhookUrl: receiver.url,
    });
    await install(owner, created.id, {
      projectAccess: "selected",
      projectIds: [project.id],
    });
    const task = await createTask(owner);
    await call(`/comment/${task.id}`, owner.auth, "POST", {
      content: `<kaneo-mention id="${created.userId}" label="Manfrod"></kaneo-mention>`,
    });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(receiver.requests).toEqual([]);
  });
});
