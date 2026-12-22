import { type ChangeEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { removeAppAvatar } from "@/fetchers/app/remove-app-avatar";
import { setAppAvatar } from "@/fetchers/app/set-app-avatar";
import type { App, AppTarget } from "@/fetchers/app/types";
import useAppMutation from "@/hooks/mutations/app/use-app-mutation";
import { getInitials } from "@/lib/get-initials";
import {
  ACCEPTED_AVATAR_TYPES,
  prepareAvatarImage,
} from "@/lib/prepare-avatar-image";

type AppAvatarFieldProps = {
  workspaceId: string;
  app: App;
};

export function AppAvatarField({ workspaceId, app }: AppAvatarFieldProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useAppMutation(
    async ({ file, ...target }: AppTarget & { file: File }) =>
      setAppAvatar({ ...target, ...(await prepareAvatarImage(file)) }),
  );
  const remove = useAppMutation(removeAppAvatar);
  const isBusy = upload.isPending || remove.isPending;
  const target = { workspaceId, appId: app.id };

  const handleSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) upload.mutate({ ...target, file });
  };

  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-10">
        <AvatarImage src={app.image ?? ""} alt="" />
        <AvatarFallback>{getInitials(app.name)}</AvatarFallback>
      </Avatar>
      <div className="ms-auto flex shrink-0 items-center gap-1.5">
        {app.image ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            disabled={isBusy}
            onClick={() => remove.mutate(target)}
          >
            {t("settings:workspaceApps.form.removeAvatar")}
          </Button>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_AVATAR_TYPES}
          className="hidden"
          aria-label={t("settings:workspaceApps.form.uploadAvatar")}
          onChange={handleSelected}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
        >
          {t("settings:workspaceApps.form.uploadAvatar")}
        </Button>
      </div>
    </div>
  );
}
