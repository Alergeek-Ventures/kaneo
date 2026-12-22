import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppRoleSelect } from "@/components/settings/apps/app-role-select";
import { isProjectAccessComplete } from "@/components/team/project-access/is-project-access-complete";
import { ALL_PROJECTS_ACCESS } from "@/components/team/project-access/project-access-value";
import { toProjectAccessRequest } from "@/components/team/project-access/to-project-access-request";
import ProjectAccessFields from "@/components/team/project-access-fields";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { installApp } from "@/fetchers/app/install-app";
import type { App } from "@/fetchers/app/types";
import useAppMutation from "@/hooks/mutations/app/use-app-mutation";
import useGetProjects from "@/hooks/queries/project/use-get-projects";
import useGetMyProjectAccess from "@/hooks/queries/workspace-users/use-get-my-project-access";
import { toast } from "@/lib/toast";

type InstallAppDialogProps = {
  workspaceId: string;
  app: App;
  onClose: () => void;
};

export function InstallAppDialog({
  workspaceId,
  app,
  onClose,
}: InstallAppDialogProps) {
  const { t } = useTranslation();
  const [role, setRole] = useState("member");
  const [access, setAccess] = useState(ALL_PROJECTS_ACCESS);
  const [showError, setShowError] = useState(false);
  const { data: projects, isLoading } = useGetProjects({
    workspaceId,
    includeArchived: true,
  });
  const myAccess = useGetMyProjectAccess(workspaceId);
  const limited =
    myAccess.isError || myAccess.data?.projectAccess === "selected";
  const { mutateAsync, isPending } = useAppMutation(installApp);

  const handleInstall = async () => {
    const request = toProjectAccessRequest(
      access,
      (projects ?? []).map((project) => project.id),
    );
    if (!isProjectAccessComplete(request)) {
      setShowError(true);
      return;
    }
    try {
      await mutateAsync({ workspaceId, appId: app.id, role, ...request });
      toast.success(t("settings:workspaceApps.installed", { name: app.name }));
      onClose();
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
        <DialogHeader>
          <DialogTitle>
            {t("settings:workspaceApps.install.title", { name: app.name })}
          </DialogTitle>
          <DialogDescription>
            {t("settings:workspaceApps.install.description", {
              publisher: app.publisher,
            })}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-5">
          <Field>
            <FieldLabel>{t("team:membersTable.columns.role")}</FieldLabel>
            <AppRoleSelect
              workspaceId={workspaceId}
              value={role}
              onChange={setRole}
            />
          </Field>
          <ProjectAccessFields
            description={t("settings:workspaceApps.install.projects")}
            allowAll={!limited}
            value={access}
            onChange={(next) => {
              setAccess(next);
              setShowError(false);
            }}
            projects={projects}
            isLoadingProjects={isLoading}
            disabled={isPending || myAccess.isPending}
            error={
              showError ? t("team:projectAccess.selectAtLeastOne") : undefined
            }
          />
        </DialogPanel>
        <DialogFooter>
          <DialogClose
            render={<Button type="button" variant="outline" />}
            disabled={isPending}
          >
            {t("common:actions.cancel")}
          </DialogClose>
          <Button
            type="button"
            disabled={isPending || isLoading || myAccess.isPending}
            onClick={handleInstall}
          >
            {t("settings:workspaceApps.install.confirm")}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
