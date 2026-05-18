import { Processor, WorkerHost, OnWorkerEvent } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { MailerService } from "../mailer/mailer.service";
import { taskAssignedEmail } from "../mailer/templates/task-assigned.template";
import { statusChangedEmail } from "../mailer/templates/status-changed.template";
import { dueSoonEmail } from "../mailer/templates/due-soon.template";
import {
  TaskAssignedPayload,
  TaskDueSoonPayload,
  TaskStatusChangedPayload,
} from "./notification.types";

/**
 * Consumes all jobs from the `notifications` BullMQ queue.
 *
 * Each `process()` call is retried up to 3 times with exponential backoff
 * (configured at enqueue time by the backend's NotificationsService).
 * If all retries are exhausted, the job moves to the "failed" state and
 * can be inspected / re-queued via the BullMQ dashboard or CLI.
 */
@Processor("notifications")
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly mailer: MailerService) {
    super();
  }

  async process(job: Job): Promise<void> {
    this.logger.debug(
      `Processing job ${job.id ?? "unknown"} — name: ${job.name}`,
    );

    switch (job.name) {
      case "task.assigned":
        await this.handleAssigned(job as Job<TaskAssignedPayload>);
        break;

      case "task.status-changed":
        await this.handleStatusChanged(job as Job<TaskStatusChangedPayload>);
        break;

      case "task.due-soon":
        await this.handleDueSoon(job as Job<TaskDueSoonPayload>);
        break;

      default:
        this.logger.warn(`Unknown job name "${job.name}" — skipping`);
    }
  }

  private async handleAssigned(job: Job<TaskAssignedPayload>): Promise<void> {
    const { subject, text, html } = taskAssignedEmail(job.data);
    await this.mailer.send({ to: job.data.assigneeEmail, subject, text, html });
    this.logger.log(
      `task.assigned sent to ${job.data.assigneeEmail} for task ${job.data.taskId}`,
    );
  }

  private async handleStatusChanged(
    job: Job<TaskStatusChangedPayload>,
  ): Promise<void> {
    const { subject, text, html } = statusChangedEmail(job.data);
    await this.mailer.send({ to: job.data.assigneeEmail, subject, text, html });
    this.logger.log(
      `task.status-changed sent to ${job.data.assigneeEmail} for task ${job.data.taskId}`,
    );
  }

  private async handleDueSoon(job: Job<TaskDueSoonPayload>): Promise<void> {
    const { subject, text, html } = dueSoonEmail(job.data);
    await this.mailer.send({ to: job.data.assigneeEmail, subject, text, html });
    this.logger.log(
      `task.due-soon sent to ${job.data.assigneeEmail} for task ${job.data.taskId}`,
    );
  }

  /**
   * Emitted when a job completes successfully.
   */
  @OnWorkerEvent("completed")
  onCompleted(job: Job): void {
    const duration =
      job.finishedOn && job.processedOn
        ? job.finishedOn - job.processedOn
        : "unknown";
    this.logger.debug(
      `Job ${job.id ?? "unknown"} (${job.name}) completed in ${duration}ms`,
    );
  }

  /**
   * Emitted when a job fails after all retry attempts are exhausted.
   * This is where you'd send alerts to Sentry, PagerDuty, etc.
   */
  @OnWorkerEvent("failed")
  onFailed(job: Job, error: Error): void {
    this.logger.error(
      `Job ${job.id ?? "unknown"} (${job.name}) failed after ${job.attemptsMade} attempts`,
      error.stack,
    );
    // TODO: Send to error tracking service (Sentry, etc.)
  }
}
