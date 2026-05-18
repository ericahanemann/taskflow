/**
 * Shared job payload types for the `notifications` BullMQ queue.
 *
 * These interfaces are mirrored in `apps/worker/src/notifications/notification.types.ts`.
 * Both files must be kept in sync whenever a field is added or removed.
 *
 * Payloads are intentionally self-contained — the worker never queries the
 * database. All data needed to render and send the email is embedded in the
 * job at enqueue time.
 */

export type NotificationJobName =
  | 'task.assigned'
  | 'task.status-changed'
  | 'task.due-soon';

/** Fired when a task is assigned to a user who is not the actor. */
export interface TaskAssignedPayload {
  taskId: string;
  taskTitle: string;
  assigneeId: string;
  assigneeEmail: string;
  assigneeName: string;
  assignedByName: string;
}

/** Fired when a task's status changes and the task has an assignee who is not the actor. */
export interface TaskStatusChangedPayload {
  taskId: string;
  taskTitle: string;
  assigneeEmail: string;
  assigneeName: string;
  fromStatus: string;
  toStatus: string;
  changedByName: string;
}

/** Fired by the due-date cron job when a task's due date is within 24 hours. */
export interface TaskDueSoonPayload {
  taskId: string;
  taskTitle: string;
  assigneeEmail: string;
  assigneeName: string;
  dueDate: string; // ISO 8601 string
}
