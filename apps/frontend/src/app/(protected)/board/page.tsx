import { KanbanBoard } from "@/modules/kanban/components/kanban-board";
import { CreateTaskDialog } from "@/modules/kanban/components/create-task-dialog";

/**
 * @page BoardPage
 * @description Kanban board page with drag-and-drop task management and card creation modal.
 */
export default function BoardPage() {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Kanban</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie o fluxo de tarefas com drag and drop.
          </p>
        </div>

        <CreateTaskDialog />
      </div>

      <KanbanBoard />
    </section>
  );
}
