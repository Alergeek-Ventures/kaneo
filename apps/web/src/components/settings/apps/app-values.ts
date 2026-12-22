import type { App } from "@/fetchers/app/types";

export type AppValues = {
  name: string;
  description: string;
  webhookUrl: string;
  isPublic: boolean;
};

export function getAppValues(app: App | null): AppValues {
  return {
    name: app?.name ?? "",
    description: app?.description ?? "",
    webhookUrl: app?.management?.webhookUrl ?? "",
    isPublic: app?.isPublic ?? false,
  };
}

export function toAppRequest(values: AppValues) {
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    webhookUrl: values.webhookUrl.trim() || null,
    isPublic: values.isPublic,
  };
}
