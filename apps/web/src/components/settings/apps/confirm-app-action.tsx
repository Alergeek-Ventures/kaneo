import { useTranslation } from "react-i18next";
import type { AppConfirmation } from "@/components/settings/apps/app-action";
import type { AppCredentials } from "@/components/settings/apps/app-credentials-dialog";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { deleteApp } from "@/fetchers/app/delete-app";
import { rotateAppKey } from "@/fetchers/app/rotate-app-key";
import { rotateAppWebhookSecret } from "@/fetchers/app/rotate-app-webhook-secret";
import type { App, AppTarget } from "@/fetchers/app/types";
import { uninstallApp } from "@/fetchers/app/uninstall-app";
import useAppMutation from "@/hooks/mutations/app/use-app-mutation";

type NewSecret = Pick<AppCredentials, "key" | "webhookSecret">;

const REQUESTS: Record<
  AppConfirmation,
  (target: AppTarget) => Promise<NewSecret | { success: boolean }>
> = {
  rotateKey: rotateAppKey,
  rotateSecret: rotateAppWebhookSecret,
  uninstall: uninstallApp,
  delete: deleteApp,
};

type ConfirmAppActionProps = {
  workspaceId: string;
  action: AppConfirmation;
  app: App;
  onClose: () => void;
  onNewSecret: (credentials: AppCredentials) => void;
};

export function ConfirmAppAction({
  workspaceId,
  action,
  app,
  onClose,
  onNewSecret,
}: ConfirmAppActionProps) {
  const { t } = useTranslation();
  const { mutateAsync, isPending } = useAppMutation(REQUESTS[action]);
  const copy = {
    rotateKey: {
      title: t("settings:workspaceApps.confirm.rotateKeyTitle", {
        name: app.name,
      }),
      description: t("settings:workspaceApps.confirm.rotateKeyDescription"),
      label: t("settings:workspaceApps.actions.rotateKey"),
    },
    rotateSecret: {
      title: t("settings:workspaceApps.confirm.rotateSecretTitle", {
        name: app.name,
      }),
      description: t("settings:workspaceApps.confirm.rotateSecretDescription"),
      label: t("settings:workspaceApps.actions.rotateSecret"),
    },
    uninstall: {
      title: t("settings:workspaceApps.confirm.uninstallTitle", {
        name: app.name,
      }),
      description: t("settings:workspaceApps.confirm.uninstallDescription"),
      label: t("settings:workspaceApps.actions.uninstall"),
    },
    delete: {
      title: t("settings:workspaceApps.confirm.deleteTitle", {
        name: app.name,
      }),
      description: t("settings:workspaceApps.confirm.deleteDescription"),
      label: t("settings:workspaceApps.actions.delete"),
    },
  }[action];

  const handleConfirm = async () => {
    try {
      const result = await mutateAsync({ workspaceId, appId: app.id });
      onClose();
      if (!("success" in result)) {
        onNewSecret({ appName: app.name, ...result });
      }
    } catch {
      return;
    }
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
      title={copy.title}
      description={copy.description}
      confirmLabel={copy.label}
      pending={isPending}
      onConfirm={handleConfirm}
    />
  );
}
