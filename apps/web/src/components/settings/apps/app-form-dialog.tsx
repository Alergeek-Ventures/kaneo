import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppAvatarField } from "@/components/settings/apps/app-avatar-field";
import {
  type AppValues,
  getAppValues,
  toAppRequest,
} from "@/components/settings/apps/app-values";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { createApp } from "@/fetchers/app/create-app";
import type { App } from "@/fetchers/app/types";
import { updateApp } from "@/fetchers/app/update-app";
import useAppMutation from "@/hooks/mutations/app/use-app-mutation";

export type SavedApp = {
  app: App;
  key?: string;
  webhookSecret: string | null;
};

type AppFormDialogProps = {
  workspaceId: string;
  /** The app to edit, or null to create one. */
  app: App | null;
  onClose: () => void;
  onSaved: (saved: SavedApp) => void;
};

/** Mount it only while open: the form starts from the app it is given. */
export function AppFormDialog({
  workspaceId,
  app,
  onClose,
  onSaved,
}: AppFormDialogProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState(() => getAppValues(app));
  const { mutateAsync, isPending } = useAppMutation(
    (request: ReturnType<typeof toAppRequest>): Promise<SavedApp> =>
      app
        ? updateApp({ workspaceId, appId: app.id, ...request })
        : createApp({ workspaceId, ...request }),
  );
  const change = (next: Partial<AppValues>) =>
    setValues((current) => ({ ...current, ...next }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      onSaved(await mutateAsync(toAppRequest(values)));
    } catch {
      return;
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <DialogPopup className="sm:max-w-md">
        <form className="contents" onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {app
                ? t("settings:workspaceApps.form.editTitle", { name: app.name })
                : t("settings:workspaceApps.form.createTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("settings:workspaceApps.form.description")}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="space-y-5">
            {app ? (
              <AppAvatarField workspaceId={workspaceId} app={app} />
            ) : null}
            <Field>
              <FieldLabel>{t("settings:workspaceApps.form.name")}</FieldLabel>
              <Input
                required
                maxLength={80}
                value={values.name}
                onChange={(event) => change({ name: event.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel>{t("settings:workspaceApps.form.about")}</FieldLabel>
              <Input
                maxLength={500}
                value={values.description}
                onChange={(event) =>
                  change({ description: event.target.value })
                }
              />
            </Field>
            <Field>
              <FieldLabel>
                {t("settings:workspaceApps.form.webhookUrl")}
              </FieldLabel>
              <Input
                type="url"
                maxLength={2048}
                placeholder="https://"
                value={values.webhookUrl}
                onChange={(event) => change({ webhookUrl: event.target.value })}
              />
              <FieldDescription>
                {t("settings:workspaceApps.form.webhookHint")}
              </FieldDescription>
            </Field>
            <Label className="items-start justify-between gap-4">
              <span className="flex flex-col gap-0.5">
                {t("settings:workspaceApps.form.public")}
                <span className="font-normal text-muted-foreground text-xs">
                  {t("settings:workspaceApps.form.publicHint")}
                </span>
              </span>
              <Switch
                checked={values.isPublic}
                onCheckedChange={(isPublic) => change({ isPublic })}
              />
            </Label>
          </DialogPanel>
          <DialogFooter>
            <DialogClose
              render={<Button type="button" variant="outline" />}
              disabled={isPending}
            >
              {t("common:actions.cancel")}
            </DialogClose>
            <Button type="submit" disabled={isPending || !values.name.trim()}>
              {app
                ? t("settings:workspaceApps.form.save")
                : t("settings:workspaceApps.form.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
