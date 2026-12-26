import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type Task from "@/types/task";
import { type Hint, parseHint } from "./hint";
import { RatingRow } from "./rating-row";
import { type Rating, taskRating, useRateTask } from "./use-rate-task";

type Tab = "do oceny" | Rating;
type Item = { task: Task; hint: Hint; rating: Rating | null };

const TABS: ReadonlyArray<{ id: Tab; title: string }> = [
  { id: "do oceny", title: "Do oceny" },
  { id: "taśma", title: "Taśma" },
  { id: "warsztat", title: "Warsztat" },
];

const skipsRating = ({ task, hint }: Item) =>
  task.status === "in-progress" ||
  task.status === "in-review" ||
  hint.suggestion === "nie trzeba";

const SECTIONS: ReadonlyArray<{
  title: string;
  note: string;
  includes: (item: Item) => boolean;
}> = [
  {
    title: "Sugestia: taśma",
    note: "Agent może to zrobić sam, od początku do wdrożenia.",
    includes: (item) => !skipsRating(item) && item.hint.suggestion === "taśma",
  },
  {
    title: "Sugestia: warsztat",
    note: "Najpierw potrzebny jest człowiek: decyzja, projekt albo dostęp.",
    includes: (item) =>
      !skipsRating(item) && item.hint.suggestion === "warsztat",
  },
  {
    title: "Jeszcze bez sugestii",
    note: "Agent dopisze ją w dzień roboczy o 8:00 albo 20:00.",
    includes: (item) => !skipsRating(item) && item.hint.suggestion === null,
  },
  {
    title: "Oceny nie trzeba",
    note: "Zadania w toku, odłożone albo z wykonawcą.",
    includes: skipsRating,
  },
];

export function RatingList({
  tasks,
  slug,
  workspaceId,
  onOpen,
}: {
  tasks: Task[];
  slug: string;
  workspaceId: string;
  onOpen: (taskId: string) => void;
}) {
  const rate = useRateTask(workspaceId);
  const [tab, setTab] = useState<Tab>("do oceny");
  // A task rated here keeps its place until the tab changes, so the list does
  // not jump and a wrong click is easy to take back.
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());

  const rating = (task: Task) =>
    rate.isPending && rate.variables.task.id === task.id
      ? rate.variables.rating
      : taskRating(task);
  const hints = useMemo(
    () => new Map(tasks.map((task) => [task.id, parseHint(task.description)])),
    [tasks],
  );
  const items = [...tasks]
    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0))
    .map((task) => ({
      task,
      hint: hints.get(task.id) as Hint,
      rating: rating(task),
    }));

  const belongs = (item: Item, id: Tab) => (item.rating ?? "do oceny") === id;
  const count = (id: Tab) =>
    items.filter(
      (item) => belongs(item, id) && (id !== "do oceny" || !skipsRating(item)),
    ).length;
  const shown = items.filter(
    (item) => belongs(item, tab) || kept.has(item.task.id),
  );

  const list = (rows: Item[]) => (
    <ul className="border-border border-t">
      {rows.map((item) => (
        <RatingRow
          key={item.task.id}
          {...item}
          slug={slug}
          disabled={rate.isPending}
          onOpen={() => onOpen(item.task.id)}
          onRate={(next) => {
            setKept((ids) => new Set(ids).add(item.task.id));
            rate.mutate({ task: item.task, rating: next });
          }}
        />
      ))}
    </ul>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-7 px-4 pt-4 pb-16 text-sm sm:px-6">
      <div className="-mx-2 flex flex-wrap gap-1">
        {TABS.map(({ id, title }) => (
          <Button
            key={id}
            size="sm"
            variant={tab === id ? "secondary" : "ghost"}
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id);
              setKept(new Set());
            }}
          >
            {title}
            <span className="text-muted-foreground tabular-nums">
              {count(id)}
            </span>
          </Button>
        ))}
      </div>
      {shown.length === 0 && (
        <p className="text-muted-foreground">Nie ma tu żadnych zadań.</p>
      )}
      {tab !== "do oceny" && shown.length > 0 && list(shown)}
      {tab === "do oceny" &&
        SECTIONS.map(({ title, note, includes }) => {
          const rows = shown.filter(includes);
          return (
            rows.length > 0 && (
              <section key={title}>
                <h2 className="font-semibold text-base">{title}</h2>
                <p className="mb-3 text-muted-foreground">{note}</p>
                {list(rows)}
              </section>
            )
          );
        })}
    </div>
  );
}
