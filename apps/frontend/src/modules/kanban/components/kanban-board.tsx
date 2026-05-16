"use client";

import {
  DndContext,
  DragOverlay,
  type DragStartEvent,
  type DragEndEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useMemo, useState } from "react";
import { KanbanColumn } from "@/modules/kanban/components/kanban-column";
import { EditTaskDialog } from "@/modules/kanban/components/edit-task-dialog";
import { TaskCardOverlay } from "@/modules/kanban/components/task-card";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  taskToTaskItem,
  type TaskItem,
  type TaskStatus,
  type TasksByStatus,
  createEmptyBoard,
} from "@/modules/kanban/types";
import { useTasks, useUpdateTaskStatus } from "@/modules/tasks/use-tasks";

type TaskDragData = {
  type: "task";
  taskId: string;
  status: TaskStatus;
};

type ColumnDragData = {
  type: "column";
  status: TaskStatus;
};

export function KanbanBoard() {
  const { data, isLoading, error } = useTasks();
  const updateStatusMutation = useUpdateTaskStatus();

  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [activeTaskWidth, setActiveTaskWidth] = useState<number | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);

  // transform flat task list into board structure
  const board = useMemo<TasksByStatus>(() => {
    if (!data?.data) {
      return createEmptyBoard();
    }

    const taskItems = data.data.map(taskToTaskItem);
    const grouped = createEmptyBoard();

    for (const task of taskItems) {
      grouped[task.status].push(task);
    }

    return grouped;
  }, [data]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  function handleDragStart(event: DragStartEvent) {
    const activeData = event.active.data.current as TaskDragData | undefined;

    if (!activeData || activeData.type !== "task") {
      setActiveTask(null);
      setActiveTaskWidth(null);
      return;
    }

    const sourceTask = board[activeData.status].find(
      (task) => task.id === activeData.taskId,
    );

    setActiveTask(sourceTask ?? null);
    setActiveTaskWidth(event.active.rect.current.initial?.width ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over) {
      setActiveTask(null);
      setActiveTaskWidth(null);
      return;
    }

    const activeData = active.data.current as TaskDragData | undefined;

    if (!activeData || activeData.type !== "task") {
      setActiveTask(null);
      setActiveTaskWidth(null);
      return;
    }

    const overData = over.data.current as
      | TaskDragData
      | ColumnDragData
      | undefined;

    if (!overData) {
      setActiveTask(null);
      setActiveTaskWidth(null);
      return;
    }

    let targetStatus: TaskStatus;

    if (overData.type === "task") {
      if (activeData.taskId === overData.taskId) {
        setActiveTask(null);
        setActiveTaskWidth(null);
        return;
      }
      targetStatus = overData.status;
    } else if (overData.type === "column") {
      targetStatus = overData.status;
    } else {
      setActiveTask(null);
      setActiveTaskWidth(null);
      return;
    }

    // only update if status changed
    if (activeData.status !== targetStatus) {
      updateStatusMutation.mutate({
        id: activeData.taskId,
        dto: { status: targetStatus },
      });
    }

    setActiveTask(null);
    setActiveTaskWidth(null);
  }

  function handleDragCancel() {
    setActiveTask(null);
    setActiveTaskWidth(null);
  }

  function handleOpenEdit(task: TaskItem) {
    setSelectedTask(task);
    setIsEditOpen(true);
  }

  function handleOpenChange(open: boolean) {
    setIsEditOpen(open);
    if (!open) {
      setSelectedTask(null);
    }
  }

  if (isLoading) {
    return (
      <div className="grid gap-4 xl:grid-cols-4">
        {STATUS_ORDER.map((status) => (
          <div
            key={status}
            className="flex h-[600px] flex-col rounded-lg border bg-muted/20"
          >
            <div className="border-b px-4 py-3">
              <div className="h-5 w-32 animate-pulse rounded bg-muted" />
            </div>
            <div className="flex-1 space-y-3 p-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-lg bg-muted"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[400px] items-center justify-center rounded-lg border border-destructive/50 bg-destructive/10">
        <div className="text-center">
          <p className="text-lg font-medium text-destructive">
            Erro ao carregar tarefas
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tente recarregar a página
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="grid gap-4 xl:grid-cols-4">
          {STATUS_ORDER.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              label={STATUS_LABELS[status]}
              tasks={board[status]}
              onEditTask={handleOpenEdit}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <TaskCardOverlay task={activeTask} width={activeTaskWidth} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <EditTaskDialog
        task={selectedTask}
        open={isEditOpen}
        onOpenChange={handleOpenChange}
      />
    </>
  );
}
