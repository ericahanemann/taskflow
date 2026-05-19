import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  TaskAssignedPayload,
  TaskDueSoonPayload,
  TaskStatusChangedPayload,
} from './notification.types';

/**
 * Retry strategy applied to every notification job.
 * Exponential backoff: ~2s → ~4s → ~8s before the job is marked failed.
 */
const JOB_OPTIONS = {
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 2_000,
  },
  removeOnComplete: 1_000,
  removeOnFail: 5_000,
} as const;

/**
 * @service NotificationsService
 * @description Enqueues email notification jobs to BullMQ for task assignment, status changes, and due date reminders with deduplication.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(@InjectQueue('notifications') private readonly queue: Queue) {}

  /**
   * Enqueues a `task.assigned` job.
   * Called after a task is created or updated with a new assignee.
   */
  async notifyTaskAssigned(payload: TaskAssignedPayload): Promise<void> {
    await this.queue.add('task.assigned', payload, JOB_OPTIONS);
    this.logger.debug(
      `Enqueued task.assigned for task ${payload.taskId} → ${payload.assigneeEmail}`,
    );
  }

  /**
   * Enqueues a `task.status-changed` job.
   * Called after a task status transition is committed.
   *
   * Uses a 5-minute time window for deduplication to prevent spam when
   * a user changes status multiple times in quick succession.
   */
  async notifyStatusChanged(payload: TaskStatusChangedPayload): Promise<void> {
    const timeWindow = Math.floor(Date.now() / (5 * 60 * 1_000)); // 5-min buckets
    const jobId = `status-${payload.taskId}-${timeWindow}`;

    await this.queue.add('task.status-changed', payload, {
      ...JOB_OPTIONS,
      jobId,
    });
    this.logger.debug(
      `Enqueued task.status-changed for task ${payload.taskId} (job ${jobId}) → ${payload.assigneeEmail}`,
    );
  }

  /**
   * Enqueues a `task.due-soon` job.
   * Uses a deterministic job ID (`due-soon:{taskId}:{YYYY-MM-DD}`) so that
   * repeated cron runs on the same day do not re-enqueue an already-pending job.
   */
  async notifyDueSoon(payload: TaskDueSoonPayload): Promise<void> {
    const dueDay = new Date(payload.dueDate).toISOString().slice(0, 10);
    const jobId = `due-soon:${payload.taskId}:${dueDay}`;

    await this.queue.add('task.due-soon', payload, {
      ...JOB_OPTIONS,
      jobId,
    });
    this.logger.debug(
      `Enqueued task.due-soon for task ${payload.taskId} (job ${jobId}) → ${payload.assigneeEmail}`,
    );
  }
}
