import {
  KeyRoundIcon,
  PencilIcon,
  Trash2Icon,
  UnplugIcon,
  WebhookIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { AppAction } from "@/components/settings/apps/app-action";
import {
  type RowAction,
  RowActionsMenu,
} from "@/components/settings/row-actions-menu";
import { SettingsRow } from "@/components/settings/settings-row";
import { StatusBadge } from "@/components/settings/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { App } from "@/fetchers/app/types";
import { getInitials } from "@/lib/get-initials";

type AppRowProps = {
  app: App;
  canInstall: boolean;
  canUninstall: boolean;
  onAction: (action: AppAction, app: App) => void;
};

export function AppRow({
  app,
  canInstall,
  canUninstall,
  onAction,
}: AppRowProps) {
  const { t } = useTranslation();
  const { installation, management } = app;
  const role = installation?.role;
  const facts = [
    app.description,
    installation
      ? `${t(`team:roles.${role}`, { defaultValue: role })} · ${t(
          installation.projectAccess === "all"
            ? "team:projectAccess.allProjects"
            : "team:projectAccess.selectedProjects",
        )}`
      : null,
    app.owned
      ? null
      : t("settings:workspaceApps.publisher", { name: app.publisher }),
  ].filter(Boolean);

  const action = (
    id: AppAction,
    label: string,
    icon: RowAction["icon"],
    destructive = false,
  ): RowAction => ({
    id,
    label,
    icon,
    destructive,
    onSelect: () => onAction(id, app),
  });
  const actions = [
    ...(management
      ? [
          action("edit", t("settings:workspaceApps.actions.edit"), PencilIcon),
          action(
            "rotateKey",
            t("settings:workspaceApps.actions.rotateKey"),
            KeyRoundIcon,
          ),
        ]
      : []),
    ...(management?.webhookUrl
      ? [
          action(
            "rotateSecret",
            t("settings:workspaceApps.actions.rotateSecret"),
            WebhookIcon,
          ),
        ]
      : []),
    ...(installation && canUninstall
      ? [
          action(
            "uninstall",
            t("settings:workspaceApps.actions.uninstall"),
            UnplugIcon,
            true,
          ),
        ]
      : []),
    ...(management
      ? [
          action(
            "delete",
            t("settings:workspaceApps.actions.delete"),
            Trash2Icon,
            true,
          ),
        ]
      : []),
  ];

  return (
    <SettingsRow
      icon={
        <Avatar className="size-full rounded-[inherit]">
          <AvatarImage src={app.image ?? ""} alt="" />
          <AvatarFallback className="rounded-[inherit] bg-transparent text-[11px]">
            {getInitials(app.name)}
          </AvatarFallback>
        </Avatar>
      }
      title={app.name}
      badge={
        <>
          {app.owned ? (
            <Badge variant="outline" size="sm">
              {app.isPublic
                ? t("settings:workspaceApps.public")
                : t("settings:workspaceApps.private")}
            </Badge>
          ) : null}
          {management?.lastDeliveryError ? (
            <StatusBadge tone="destructive">
              {t("settings:workspaceApps.deliveryFailed")}
            </StatusBadge>
          ) : null}
        </>
      }
      description={
        <>
          {facts.join(" · ")}
          {management?.lastDeliveryError ? (
            <span className="block text-destructive-foreground">
              {management.lastDeliveryError}
            </span>
          ) : null}
        </>
      }
    >
      {!installation && canInstall ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onAction("install", app)}
        >
          {t("settings:workspaceApps.install.confirm")}
        </Button>
      ) : null}
      {actions.length > 0 ? (
        <RowActionsMenu
          label={t("settings:workspaceApps.actions.label", { name: app.name })}
          actions={actions}
        />
      ) : null}
    </SettingsRow>
  );
}
