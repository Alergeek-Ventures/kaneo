import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";

/** An installed app is also a workspace member, so both lists refresh. */
function useAppMutation<TRequest, TResponse>(
  mutationFn: (request: TRequest) => Promise<TResponse>,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      for (const key of [
        "apps",
        "workspace-users",
        "active-workspace-users",
        "project-members",
      ]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t("settings:workspaceApps.actionError"),
      );
    },
  });
}

export default useAppMutation;
