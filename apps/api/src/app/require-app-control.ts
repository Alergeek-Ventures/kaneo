import type { Context, Next } from "hono";
import { HTTPException } from "hono/http-exception";
import { canControlApps } from "./can-control-apps";

export async function requireAppControl(c: Context, next: Next) {
  if (!(await canControlApps(c))) {
    throw new HTTPException(403, {
      message:
        "Managing apps requires access to every project and permission to manage settings and members",
    });
  }
  return next();
}
