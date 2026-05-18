"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  PRIORITY_LABELS,
  type TaskItem,
  type TaskPriority,
} from "@/modules/kanban/types";

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  MEDIUM:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  HIGH: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

interface TaskCardProps {
  task: TaskItem;
  onEdit: (task: TaskItem) => void;
}

interface TaskCardContentProps {
  task: TaskItem;
  className?: string;
  disableEdit?: boolean;
  onEdit?: (task: TaskItem) => void;
}

function TaskCardContent({
  task,
  className,
  disableEdit = false,
  onEdit,
}: TaskCardContentProps) {
  const dueDateLabel = task.dueDate
    ? format(new Date(task.dueDate), "dd/MM/yyyy")
    : "Sem prazo";

  return (
    <Card size="sm" className={cn("gap-3 border bg-card py-3", className)}>
      <div className="space-y-1 px-4">
        <p className="font-medium leading-tight">{task.title}</p>
        <p className="text-xs text-muted-foreground">{task.description}</p>
      </div>

      <div className="flex flex-wrap gap-1 px-4">
        <Badge variant="outline" className={PRIORITY_STYLES[task.priority]}>
          {PRIORITY_LABELS[task.priority]}
        </Badge>

        {task.tags.map((tag) => (
          <Badge key={`${task.id}-${tag}`} variant="secondary">
            {tag}
          </Badge>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 px-4">
        <div className="space-y-0.5">
          <p className="text-xs text-muted-foreground">
            Responsavel: {task.assigneeName ?? "Sem responsavel"}
          </p>
          <p className="text-xs text-muted-foreground">Prazo: {dueDateLabel}</p>
        </div>

        {!disableEdit && onEdit ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onEdit(task)}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
            onTouchStart={(event) => event.stopPropagation()}
          >
            Editar
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

export function TaskCard({ task, onEdit }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: "task",
      taskId: task.id,
      status: task.status,
    },
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: isDragging ? undefined : CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "cursor-grab active:cursor-grabbing transition-shadow",
        isDragging && "z-10",
      )}
      {...attributes}
      {...listeners}
    >
      <TaskCardContent
        task={task}
        onEdit={onEdit}
        className={cn(
          isDragging &&
            "bg-muted/70 opacity-45 ring-2 ring-dashed ring-primary/40 shadow-inner",
        )}
      />
    </div>
  );
}

export function TaskCardOverlay({
  task,
  width,
}: {
  task: TaskItem;
  width?: number | null;
}) {
  return (
    <div
      className="max-w-[calc(100vw-2rem)] cursor-grabbing"
      style={{ width: width ? `${width}px` : undefined }}
    >
      <TaskCardContent
        task={task}
        disableEdit
        className="shadow-2xl ring-2 ring-primary/40"
      />
    </div>
  );
}
