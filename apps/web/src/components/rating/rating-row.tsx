import { Button } from "@/components/ui/button";
import type Task from "@/types/task";
import type { Hint } from "./hint";
import { RATINGS, type Rating } from "./use-rate-task";

const PRIORITIES: Record<string, string> = {
  urgent: "pilne",
  high: "wysoki priorytet",
};

export function RatingRow({
  task,
  slug,
  hint,
  rating,
  disabled,
  onRate,
  onOpen,
}: {
  task: Task;
  slug: string;
  hint: Hint;
  rating: Rating | null;
  disabled: boolean;
  onRate: (rating: Rating | null) => void;
  onOpen: () => void;
}) {
  const ticket = `${slug}-${task.number}`;
  const meta = [
    ticket,
    PRIORITIES[task.priority ?? ""],
    task.assigneeName,
  ].filter(Boolean);

  return (
    <li className="flex flex-wrap items-start gap-x-6 gap-y-3 border-border border-b py-3.5">
      <div className="min-w-0 flex-[1_1_20rem] text-pretty">
        <p className="text-muted-foreground text-xs tabular-nums">
          {meta.join(" · ")}
        </p>
        <button
          type="button"
          onClick={onOpen}
          className="cursor-pointer rounded-sm text-left font-medium outline-none wrap-anywhere hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {task.title}
        </button>
        {hint.summary && <p>{hint.summary}</p>}
        {hint.reason && <p className="text-muted-foreground">{hint.reason}</p>}
      </div>
      <div
        role="group"
        aria-label={`Ocena ${ticket}`}
        className="grid grow grid-cols-2 gap-2 sm:grow-0"
      >
        {RATINGS.map((name) => (
          <Button
            key={name}
            variant={rating === name ? "default" : "outline"}
            aria-pressed={rating === name}
            disabled={disabled}
            onClick={() => onRate(rating === name ? null : name)}
          >
            {name === "taśma" ? "Taśma" : "Warsztat"}
          </Button>
        ))}
      </div>
    </li>
  );
}
