import { BlocksIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AppAction } from "@/components/settings/apps/app-action";
import {
  type AppCredentials,
  AppCredentialsDialog,
} from "@/components/settings/apps/app-credentials-dialog";
import {
  AppFormDialog,
  type SavedApp,
} from "@/components/settings/apps/app-form-dialog";
import { AppRow } from "@/components/settings/apps/app-row";
import { ConfirmAppAction } from "@/components/settings/apps/confirm-app-action";
import { InstallAppDialog } from "@/components/settings/apps/install-app-dialog";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsEmpty } from "@/components/settings/settings-empty";
import { SettingsPage } from "@/components/settings/settings-page";
import { SettingsRowsSkeleton } from "@/components/settings/settings-rows-skeleton";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import type { App } from "@/fetchers/app/types";
import useGetApps from "@/hooks/queries/app/use-get-apps";
import useGetMyProjectAccess from "@/hooks/queries/workspace-users/use-get-my-project-access";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";

type OpenDialog = { action: AppAction; appId: string } | { action: "create" };

export function AppsSettings() {
  const { t } = useTranslation();
  const {
    workspace,
    canManageApps,
    canInstallApps,
    canManageSettings,
    canRemoveMembers,
  } = useWorkspacePermission();
  const workspaceId = workspace?.id ?? "";
  const { data: myAccess } = useGetMyProjectAccess(
    workspaceId,
    canManageApps(),
  );
  const canCreate = canManageApps() && myAccess?.projectAccess === "all";
  const { data: apps, isPending, isError } = useGetApps(workspace?.id);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [credentials, setCredentials] = useState<AppCredentials | null>(null);

  // Read the open app from the list, so an uploaded picture shows at once.
  const openApp =
    dialog && "appId" in dialog
      ? apps?.find((app) => app.id === dialog.appId)
      : undefined;
  const close = () => setDialog(null);

  const handleSaved = ({ app, key, webhookSecret }: SavedApp) => {
    if (key || webhookSecret) {
      setCredentials({ appName: app.name, key, webhookSecret });
    }
    // A new app cannot do anything until it is installed, so offer that next.
    setDialog(key ? { action: "install", appId: app.id } : null);
  };

  const newAppButton = canCreate ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => setDialog({ action: "create" })}
    >
      <PlusIcon aria-hidden="true" />
      {t("settings:workspaceApps.newApp")}
    </Button>
  ) : null;

  const section = (title: string, description: string, listed: App[]) =>
    listed.length > 0 ? (
      <SettingsSection title={title} description={description}>
        <SettingsCard>
          {listed.map((app) => (
            <AppRow
              key={app.id}
              app={app}
              canInstall={canInstallApps()}
              canUninstall={canManageSettings() && canRemoveMembers()}
              onAction={(action) => setDialog({ action, appId: app.id })}
            />
          ))}
        </SettingsCard>
      </SettingsSection>
    ) : null;

  return (
    <>
      <SettingsPage
        title={t("settings:workspaceApps.title")}
        description={t("settings:workspaceApps.subtitle")}
        actions={newAppButton}
      >
        {isError ? (
          <p role="alert" className="text-destructive-foreground text-sm">
            {t("settings:workspaceApps.loadError")}
          </p>
        ) : isPending ? (
          <SettingsCard>
            <SettingsRowsSkeleton rows={2} withDescription />
          </SettingsCard>
        ) : apps.length === 0 ? (
          <SettingsCard>
            <SettingsEmpty
              icon={<BlocksIcon />}
              title={t("settings:workspaceApps.emptyTitle")}
              description={t("settings:workspaceApps.emptyDescription")}
              action={newAppButton}
            />
          </SettingsCard>
        ) : (
          <>
            {section(
              t("settings:workspaceApps.installedTitle"),
              t("settings:workspaceApps.installedDescription"),
              apps.filter((app) => app.installation),
            )}
            {section(
              t("settings:workspaceApps.availableTitle"),
              t("settings:workspaceApps.availableDescription"),
              apps.filter((app) => !app.installation),
            )}
          </>
        )}
      </SettingsPage>

      {credentials ? (
        <AppCredentialsDialog
          credentials={credentials}
          onClose={() => setCredentials(null)}
        />
      ) : dialog?.action === "create" ? (
        <AppFormDialog
          workspaceId={workspaceId}
          app={null}
          onClose={close}
          onSaved={handleSaved}
        />
      ) : !dialog || !openApp ? null : dialog.action === "edit" ? (
        <AppFormDialog
          workspaceId={workspaceId}
          app={openApp}
          onClose={close}
          onSaved={handleSaved}
        />
      ) : dialog.action === "install" ? (
        <InstallAppDialog
          workspaceId={workspaceId}
          app={openApp}
          onClose={close}
        />
      ) : (
        <ConfirmAppAction
          workspaceId={workspaceId}
          action={dialog.action}
          app={openApp}
          onClose={close}
          onNewSecret={setCredentials}
        />
      )}
    </>
  );
}
