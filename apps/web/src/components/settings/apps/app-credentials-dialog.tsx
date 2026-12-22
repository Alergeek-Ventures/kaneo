import { useTranslation } from "react-i18next";
import { CopyableSecret } from "@/components/settings/apps/copyable-secret";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";

export type AppCredentials = {
  appName: string;
  key?: string;
  webhookSecret?: string | null;
};

type AppCredentialsDialogProps = {
  credentials: AppCredentials;
  onClose: () => void;
};

/** Only the button closes it, because the values cannot be shown again. */
export function AppCredentialsDialog({
  credentials: { appName, key, webhookSecret },
  onClose,
}: AppCredentialsDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open>
      <DialogPopup className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {t("settings:workspaceApps.credentials.title", { name: appName })}
          </DialogTitle>
          <DialogDescription>
            {t("settings:workspaceApps.credentials.description")}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-4">
          {key ? (
            <CopyableSecret
              label={t("settings:workspaceApps.credentials.key")}
              value={key}
            />
          ) : null}
          {webhookSecret ? (
            <CopyableSecret
              label={t("settings:workspaceApps.credentials.webhookSecret")}
              value={webhookSecret}
            />
          ) : null}
        </DialogPanel>
        <DialogFooter>
          <Button type="button" onClick={onClose}>
            {t("settings:workspaceApps.credentials.done")}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
