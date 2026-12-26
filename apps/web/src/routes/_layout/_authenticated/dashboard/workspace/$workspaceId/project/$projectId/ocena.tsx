import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import ProjectLayout from "@/components/common/project-layout";
import PageTitle from "@/components/page-title";
import { DisplaySection } from "@/components/project/display/display-section";
import { ActiveFiltersBar } from "@/components/project/task-filters/active-filters-bar";
import { ProjectToolbar } from "@/components/project/toolbar/project-toolbar";
import { scopeTasks } from "@/components/project/toolbar/scope-tasks";
import { useProjectTaskView } from "@/components/project/toolbar/use-project-task-view";
import { LayoutSwitch } from "@/components/project/views/layout-switch";
import { RatingList } from "@/components/rating/rating-list";
import TaskDetailsSheet from "@/components/task/task-details-sheet";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";

type RatingSearchParams = {
  taskId?: string;
};

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/project/$projectId/ocena",
)({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>): RatingSearchParams => ({
    taskId: typeof search.taskId === "string" ? search.taskId : undefined,
  }),
});

function RouteComponent() {
  const { projectId, workspaceId } = Route.useParams();
  const { taskId } = Route.useSearch();
  const navigate = useNavigate();
  const { data, isError } = useGetTasks(projectId);
  const project = useMemo(
    () =>
      data && {
        ...data,
        columns: data.columns.filter((column) => !column.isFinal),
      },
    [data],
  );
  const view = useProjectTaskView({
    project,
    projectId,
    workspaceId,
    scope: "schedule",
  });
  const tasks = scopeTasks(view.filters.filteredProject, "schedule");

  return (
    <ProjectLayout
      projectId={projectId}
      workspaceId={workspaceId}
      activeView="ocena"
      toolbar={
        <ProjectToolbar
          view={view}
          display={
            <DisplaySection>
              <LayoutSwitch
                workspaceId={workspaceId}
                projectId={projectId}
                currentRoute="ocena"
                currentView="ocena"
              />
            </DisplaySection>
          }
        />
      }
      filterBar={
        <ActiveFiltersBar
          subjects={view.subjects}
          onClear={view.filters.clearFilters}
          customFieldValues={view.filters.customFieldValues}
        />
      }
    >
      <PageTitle title={project ? `${project.name} · Ocena` : undefined} />
      <div className="h-full overflow-auto">
        {project ? (
          <RatingList
            tasks={tasks}
            slug={project.slug}
            workspaceId={workspaceId}
            onOpen={(id) =>
              navigate({ to: ".", search: { taskId: id }, replace: true })
            }
          />
        ) : (
          isError && (
            <p className="p-6 text-muted-foreground text-sm">
              Nie udało się wczytać zadań. Odśwież stronę.
            </p>
          )
        )}
      </div>
      <TaskDetailsSheet
        taskId={taskId}
        projectId={projectId}
        workspaceId={workspaceId}
        onClose={() => navigate({ to: ".", search: {}, replace: true })}
      />
    </ProjectLayout>
  );
}
