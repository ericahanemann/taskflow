"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { CreateTaskDialog } from "@/modules/kanban/components/create-task-dialog";
import { TaskCard } from "@/modules/kanban/components/task-card";
import { type TaskItem, type TaskStatus } from "@/modules/kanban/types";

interface KanbanColumnProps {
  status: TaskStatus;
  label: string;
  tasks: TaskItem[];
  onEditTask: (task: TaskItem) => void;
}

/**
 * @component KanbanColumn
 * @description Renderiza uma coluna do kanban com cards ordenaveis e criacao rapida de card no status da coluna.
 */
export function KanbanColumn({
  status,
  label,
  tasks,
  onEditTask,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column-${status}`,
    data: {
      type: "column",
      status,
    },
  });

  return (
    <section className="flex min-h-[30rem] flex-col rounded-xl border bg-card/60">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <p className="text-sm font-semibold">{label}</p>
        <Badge variant="outline">{tasks.length}</Badge>
      </header>

      <ScrollArea
        ref={setNodeRef}
        className={cn(
          "flex-1 p-3 transition-colors",
          isOver && "bg-primary/5 ring-1 ring-primary/30",
        )}
      >
        <SortableContext
          items={tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex min-h-full flex-col gap-3 rounded-lg p-2">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} onEdit={onEditTask} />
            ))}

            <CreateTaskDialog
              defaultStatus={status}
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full border border-dashed border-muted-foreground/20 bg-muted/30 hover:border-muted-foreground/40 hover:bg-muted/50"
                >
                  <Plus className="size-4" />
                </Button>
              }
            />
          </div>
        </SortableContext>
      </ScrollArea>
    </section>
  );
}
