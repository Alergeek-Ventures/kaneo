import { useMutation } from "@tanstack/react-query";
import getLabelsByTask from "@/fetchers/label/get-labels-by-task";
import useAttachLabelToTask from "@/hooks/mutations/label/use-attach-label-to-task";
import useDetachLabelFromTask from "@/hooks/mutations/label/use-detach-label-from-task";
import useGetLabelsByWorkspace from "@/hooks/queries/label/use-get-labels-by-workspace";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

export const RATINGS = ["taśma", "warsztat"] as const;
export type Rating = (typeof RATINGS)[number];

const isRating = (label: { name: string }) =>
  (RATINGS as readonly string[]).includes(label.name);

export function taskRating(task: Task) {
  return (task.labels?.find(isRating)?.name as Rating | undefined) ?? null;
}

/** Puts exactly one rating label on a task, or none for `null`. */
export function useRateTask(workspaceId: string) {
  const { data: labels } = useGetLabelsByWorkspace(workspaceId);
  const attach = useAttachLabelToTask();
  const detach = useDetachLabelFromTask();

  return useMutation({
    mutationFn: async ({
      task,
      rating,
    }: {
      task: Task;
      rating: Rating | null;
    }) => {
      const target = labels?.find(
        (label) => !label.taskId && label.name === rating,
      );
      if (rating && !target) throw new Error(`No "${rating}" label`);
      // The board can still be loading, so ask for the labels on the task now.
      // The old rating goes first: a failure in between leaves the task
      // unrated, never with both ratings.
      const current = (await getLabelsByTask({ taskId: task.id })).filter(
        isRating,
      );
      for (const label of current) {
        if (label.name !== rating)
          await detach.mutateAsync({ labelId: label.id });
      }
      if (target && !current.some((label) => label.name === rating))
        await attach.mutateAsync({ labelId: target.id, taskId: task.id });
    },
    onError: () => toast.error("Nie zapisano oceny. Spróbuj jeszcze raz."),
  });
}
