"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { format } from "date-fns";
import { Calendar, MoreHorizontal, User } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  PRIORITY_LABELS,
  type TaskItem,
  type TaskPriority,
} from "@/modules/kanban/types";
import { useDeleteTask } from "@/modules/tasks/use-tasks";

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

/**
 * @interface TaskCardContentProps
 * @description Props for reusable task card content (used in drag overlay and sortable card)
 */
interface TaskCardContentProps {
  task: TaskItem;
  className?: string;
  disableInteraction?: boolean;
  onEdit?: (task: TaskItem) => void;
  onDeleteClick?: () => void;
}

function getFirstName(fullName: string | null | undefined): string {
  if (!fullName) return "Sem responsavel";
  const firstName = fullName.split(" ")[0];
  return firstName || fullName;
}

/**
 * @component TaskCardContent
 * @description Core task card UI with priority badge, assignee, due date, and delete/edit actions.
 */
function TaskCardContent({
  task,
  className,
  disableInteraction = false,
  onEdit,
  onDeleteClick,
}: TaskCardContentProps) {
  const dueDateLabel = task.dueDate
    ? format(new Date(task.dueDate), "dd/MM/yyyy")
    : "Sem prazo";

  const handleCardClick = () => {
    if (!disableInteraction && onEdit) {
      onEdit(task);
    }
  };

  const handleEditAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) {
      onEdit(task);
    }
  };

  const handleDeleteAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDeleteClick) {
      onDeleteClick();
    }
  };

  return (
    <Card
      size="sm"
      className={cn(
        "group/card gap-3 border bg-card py-3",
        !disableInteraction && "cursor-pointer hover:border-primary/30",
        className,
      )}
      onClick={handleCardClick}
    >
      <div className="flex items-start justify-between gap-2 px-4">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-medium leading-tight">{task.title}</p>
          <p className="text-xs text-muted-foreground">{task.description}</p>
        </div>

        {!disableInteraction && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="shrink-0 opacity-0 transition-opacity group-hover/card:opacity-100"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleEditAction}>
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleDeleteAction}
                className="text-destructive focus:text-destructive"
              >
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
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

      <div className="flex items-center justify-between gap-3 px-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Calendar className="size-3.5" />
          <span>{dueDateLabel}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <User className="size-3.5" />
          <span>{getFirstName(task.assigneeName)}</span>
        </div>
      </div>
    </Card>
  );
}

/**
 * @component TaskCard
 * @description Card arrastavel do kanban com menu de acoes e confirmacao de exclusao.
 */
export function TaskCard({ task, onEdit }: TaskCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const deleteTaskMutation = useDeleteTask();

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

  const handleConfirmDelete = () => {
    deleteTaskMutation.mutate(task.id, {
      onSuccess: () => {
        setShowDeleteDialog(false);
      },
    });
  };

  return (
    <>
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
          onDeleteClick={() => setShowDeleteDialog(true)}
          className={cn(
            isDragging &&
              "bg-muted/70 opacity-45 ring-2 ring-dashed ring-primary/40 shadow-inner",
          )}
        />
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir card</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o card{" "}
              <strong>&quot;{task.title}&quot;</strong>? Esta acao nao pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction>
              <Button
                type="button"
                variant="destructive"
                onClick={handleConfirmDelete}
                disabled={deleteTaskMutation.isPending}
              >
                Excluir
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * @component TaskCardOverlay
 * @description Versao visual do card exibida no DragOverlay durante operacoes de arrastar e soltar.
 */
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
        disableInteraction
        className="shadow-2xl ring-2 ring-primary/40"
      />
    </div>
  );
}
