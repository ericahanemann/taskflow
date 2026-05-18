/**
 * Shared job payload types for the `notifications` BullMQ queue.
 *
 * These interfaces mirror `apps/backend/src/modules/notifications/notification.types.ts`.
 * Both files must be kept in sync whenever a field is added or removed.
 *
 * Payloads are intentionally self-contained — the worker never queries the
 * database. All data needed to render and send the email is embedded in the
 * job at enqueue time by the backend.
 */

export type NotificationJobName =
  | "task.assigned"
  | "task.status-changed"
  | "task.due-soon";

export interface TaskAssignedPayload {
  taskId: string;
  taskTitle: string;
  assigneeId: string;
  assigneeEmail: string;
  assigneeName: string;
  assignedByName: string;
}

export interface TaskStatusChangedPayload {
  taskId: string;
  taskTitle: string;
  assigneeEmail: string;
  assigneeName: string;
  fromStatus: string;
  toStatus: string;
  changedByName: string;
}

export interface TaskDueSoonPayload {
  taskId: string;
  taskTitle: string;
  assigneeEmail: string;
  assigneeName: string;
  dueDate: string; // ISO 8601 string
}
