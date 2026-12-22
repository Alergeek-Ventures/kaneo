import type { client } from "@kaneo/libs";
import type { InferRequestType, InferResponseType } from "hono/client";

type AppsEndpoint = (typeof client.app)[":workspaceId"];
type AppEndpoint = AppsEndpoint[":appId"];

export type App = InferResponseType<AppsEndpoint["$get"], 200>[number];
export type AppTarget = { workspaceId: string; appId: string };
export type CreateAppRequest = { workspaceId: string } & InferRequestType<
  AppsEndpoint["$post"]
>["json"];
export type UpdateAppRequest = AppTarget &
  InferRequestType<AppEndpoint["$patch"]>["json"];
export type InstallAppRequest = AppTarget &
  InferRequestType<AppEndpoint["installation"]["$post"]>["json"];
