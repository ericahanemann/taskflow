"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { TaskCard } from "@/modules/kanban/components/task-card";
import { type TaskItem, type TaskStatus } from "@/modules/kanban/types";

interface KanbanColumnProps {
  status: TaskStatus;
  label: string;
  tasks: TaskItem[];
  onEditTask: (task: TaskItem) => void;
}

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
    <section className="flex h-[calc(100vh-14rem)] min-h-[30rem] flex-col rounded-xl border bg-card/60">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <p className="text-sm font-semibold">{label}</p>
        <Badge variant="outline">{tasks.length}</Badge>
      </header>

      <ScrollArea className="flex-1 p-3">
        <SortableContext
          items={tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div
            ref={setNodeRef}
            className={cn(
              "flex min-h-full flex-col gap-3 rounded-lg p-2 transition-colors",
              isOver && "bg-primary/5 ring-1 ring-primary/30",
            )}
          >
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} onEdit={onEditTask} />
            ))}
          </div>
        </SortableContext>
      </ScrollArea>
    </section>
  );
}
