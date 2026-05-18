"use client";

import {
  DndContext,
  DragOverlay,
  type CollisionDetection,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { useEffect, useRef, useState } from "react";
import { KanbanColumn } from "@/modules/kanban/components/kanban-column";
import { EditTaskDialog } from "@/modules/kanban/components/edit-task-dialog";
import { TaskCardOverlay } from "@/modules/kanban/components/task-card";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  taskToTaskItem,
  type Task,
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

type CollisionArgs = Parameters<CollisionDetection>[0];

function parseColumnStatus(id: string): TaskStatus | null {
  if (!id.startsWith("column-")) {
    return null;
  }

  const rawStatus = id.slice("column-".length);
  return STATUS_ORDER.includes(rawStatus as TaskStatus)
    ? (rawStatus as TaskStatus)
    : null;
}

function findTaskStatus(
  board: TasksByStatus,
  taskId: string,
): TaskStatus | null {
  for (const status of STATUS_ORDER) {
    if (board[status].some((task) => task.id === taskId)) {
      return status;
    }
  }

  return null;
}

function buildBoardFromTasks(tasks: TaskItem[]): TasksByStatus {
  const grouped = createEmptyBoard();

  for (const task of tasks) {
    grouped[task.status].push(task);
  }

  return grouped;
}

function buildBoardFromApiTasks(tasks: Task[] | undefined): TasksByStatus {
  if (!tasks) {
    return createEmptyBoard();
  }

  return buildBoardFromTasks(tasks.map(taskToTaskItem));
}

function getTaskContainersInColumn(args: CollisionArgs, status: TaskStatus) {
  return args.droppableContainers.filter((container) => {
    const data = container.data.current as
      | TaskDragData
      | ColumnDragData
      | undefined;
    return data?.type === "task" && data.status === status;
  });
}

function reconcileBoard(
  previousBoard: TasksByStatus,
  incomingBoard: TasksByStatus,
): TasksByStatus {
  const nextBoard = createEmptyBoard();

  for (const status of STATUS_ORDER) {
    const incomingById = new Map(
      incomingBoard[status].map((task) => [task.id, task] as const),
    );

    const keptInOrder = previousBoard[status]
      .map((task) => incomingById.get(task.id))
      .filter((task): task is TaskItem => Boolean(task));

    const keptIds = new Set(keptInOrder.map((task) => task.id));
    const newcomers = incomingBoard[status].filter(
      (task) => !keptIds.has(task.id),
    );

    nextBoard[status] = [...keptInOrder, ...newcomers];
  }

  return nextBoard;
}

/**
 * @component KanbanBoard
 * @description Main kanban board with drag-and-drop reordering, cross-column moves, and task edit modal integration.
 */
export function KanbanBoard() {
  const { data, isLoading, error } = useTasks();
  const updateStatusMutation = useUpdateTaskStatus();

  const [localBoard, setLocalBoard] = useState<TasksByStatus>(createEmptyBoard);
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [activeTaskWidth, setActiveTaskWidth] = useState<number | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);

  // Refs to track drag state without triggering re-renders
  const isDraggingRef = useRef(false);
  const activeStatusRef = useRef<TaskStatus | null>(null);
  const originalStatusRef = useRef<TaskStatus | null>(null);

  // Sync server data into local board, but only when we're not dragging
  useEffect(() => {
    if (isDraggingRef.current) return;
    const incomingBoard = buildBoardFromApiTasks(data?.data);

    setLocalBoard((previousBoard) =>
      reconcileBoard(previousBoard, incomingBoard),
    );
  }, [data]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  );

  const collisionDetectionStrategy: CollisionDetection = (args) => {
    const pointerIntersections = pointerWithin(args);

    if (pointerIntersections.length > 0) {
      const taskIntersections = pointerIntersections.filter((entry) => {
        const id = String(entry.id);
        return !id.startsWith("column-");
      });

      if (taskIntersections.length > 0) {
        return taskIntersections;
      }

      const pointerColumns = pointerIntersections.filter((entry) =>
        String(entry.id).startsWith("column-"),
      );

      if (pointerColumns.length > 0) {
        const columnStatus = parseColumnStatus(String(pointerColumns[0].id));

        if (columnStatus && localBoard[columnStatus].length > 0) {
          const containersInColumn = getTaskContainersInColumn(
            args,
            columnStatus,
          );

          if (containersInColumn.length > 0) {
            const nearestTask = closestCorners({
              ...args,
              droppableContainers: containersInColumn,
            });

            if (nearestTask.length > 0) {
              return nearestTask;
            }
          }
        }
      }

      return pointerIntersections;
    }

    // When pointer is in column gaps, resolve to nearest task in that column
    // so drops can target positions between cards.
    const columnIntersections = rectIntersection(args).filter((entry) =>
      String(entry.id).startsWith("column-"),
    );

    if (columnIntersections.length > 0) {
      const columnStatus = parseColumnStatus(String(columnIntersections[0].id));

      if (columnStatus && localBoard[columnStatus].length > 0) {
        const containersInColumn = getTaskContainersInColumn(
          args,
          columnStatus,
        );

        if (containersInColumn.length > 0) {
          const nearestTask = closestCorners({
            ...args,
            droppableContainers: containersInColumn,
          });

          if (nearestTask.length > 0) {
            return nearestTask;
          }
        }
      }

      return columnIntersections;
    }

    return rectIntersection(args);
  };

  function handleDragStart(event: DragStartEvent) {
    const activeData = event.active.data.current as TaskDragData | undefined;

    if (!activeData || activeData.type !== "task") {
      setActiveTask(null);
      setActiveTaskWidth(null);
      return;
    }

    const activeTaskId = activeData.taskId;
    const sourceStatus =
      findTaskStatus(localBoard, activeTaskId) ?? activeData.status;

    isDraggingRef.current = true;
    activeStatusRef.current = sourceStatus;
    originalStatusRef.current = sourceStatus;

    const sourceTask = localBoard[sourceStatus].find(
      (task) => task.id === activeData.taskId,
    );
    setActiveTask(sourceTask ?? null);
    setActiveTaskWidth(event.active.rect.current.initial?.width ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeData = active.data.current as TaskDragData | undefined;
    if (!activeData || activeData.type !== "task") return;

    const activeTaskId = activeData.taskId;
    const overId = String(over.id);

    const overData = over.data.current as
      | TaskDragData
      | ColumnDragData
      | undefined;

    setLocalBoard((prev) => {
      const currentStatus =
        activeStatusRef.current ?? findTaskStatus(prev, activeTaskId);
      if (!currentStatus) return prev;

      const targetStatus =
        overData?.type === "task"
          ? overData.status
          : overData?.type === "column"
            ? overData.status
            : (parseColumnStatus(overId) ?? findTaskStatus(prev, overId));

      if (!targetStatus) return prev;

      if (currentStatus === targetStatus) {
        // Reorder within same column
        if (overData?.type !== "task") return prev;
        const col = prev[currentStatus];
        const fromIndex = col.findIndex((t) => t.id === activeTaskId);
        const toIndex = col.findIndex((t) => t.id === overData.taskId);
        if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex)
          return prev;
        return { ...prev, [currentStatus]: arrayMove(col, fromIndex, toIndex) };
      }

      // Move to a different column
      const sourceCol = prev[currentStatus];
      const fromIndex = sourceCol.findIndex((t) => t.id === activeTaskId);
      if (fromIndex === -1) return prev;

      const draggedTask = sourceCol[fromIndex];
      const fromCol = sourceCol.filter((t) => t.id !== activeTaskId);
      const toCol = prev[targetStatus].filter((t) => t.id !== activeTaskId);

      let insertionIndex = toCol.length;

      if (overData?.type === "task") {
        const overIndex = toCol.findIndex((t) => t.id === overData.taskId);
        if (overIndex >= 0) {
          const translatedTop = active.rect.current.translated?.top;
          const isBelowOverItem =
            typeof translatedTop === "number"
              ? translatedTop > over.rect.top + over.rect.height / 2
              : false;
          insertionIndex = overIndex + (isBelowOverItem ? 1 : 0);
        }
      }

      toCol.splice(insertionIndex, 0, { ...draggedTask, status: targetStatus });
      activeStatusRef.current = targetStatus;
      return { ...prev, [currentStatus]: fromCol, [targetStatus]: toCol };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over) {
      handleDragCancel();
      return;
    }

    isDraggingRef.current = false;

    const activeData = active.data.current as TaskDragData | undefined;
    if (activeData && activeData.type === "task") {
      const overData = over.data.current as
        | TaskDragData
        | ColumnDragData
        | undefined;

      const original = originalStatusRef.current ?? activeData.status;
      const final =
        activeStatusRef.current ??
        (overData?.type === "task"
          ? overData.status
          : overData?.type === "column"
            ? overData.status
            : (parseColumnStatus(String(over.id)) ??
              findTaskStatus(localBoard, String(over.id)) ??
              activeData.status));

      if (original !== final) {
        updateStatusMutation.mutate({
          id: activeData.taskId,
          dto: { status: final },
        });
      }
    }

    activeStatusRef.current = null;
    originalStatusRef.current = null;
    setActiveTask(null);
    setActiveTaskWidth(null);
  }

  function handleDragCancel() {
    isDraggingRef.current = false;
    activeStatusRef.current = null;
    originalStatusRef.current = null;
    setActiveTask(null);
    setActiveTaskWidth(null);
    setLocalBoard(buildBoardFromApiTasks(data?.data));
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
        collisionDetection={collisionDetectionStrategy}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="grid auto-cols-fr gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_ORDER.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              label={STATUS_LABELS[status]}
              tasks={localBoard[status]}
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
