import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import PageTitle from "@/components/page-title";
import { AppsSettings } from "@/components/settings/apps/apps-settings";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/settings/workspace/apps",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();

  return (
    <>
      <PageTitle title={t("settings:workspaceApps.title")} />
      <AppsSettings />
    </>
  );
}
