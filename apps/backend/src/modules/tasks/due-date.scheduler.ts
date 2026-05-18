import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Status } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

/**
 * Runs at 9am and 3pm on weekdays and enqueues a `task.due-soon` notification
 * for each task whose due date falls within the next 24 hours.
 *
 * Deduplication: each job gets the ID `due-soon:{taskId}:{YYYY-MM-DD}`.
 * BullMQ will silently discard a new job whose ID already exists in a
 * non-terminal state (waiting / active / delayed), so the user receives at
 * most one email per (task, due-date day) — even across multiple cron runs.
 *
 * Notification rules:
 * - Only tasks that have an assignee are notified.
 * - Tasks with status DONE are skipped.
 */
@Injectable()
export class DueDateScheduler {
  private readonly logger = new Logger(DueDateScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron('0 9,15 * * 1-5') // 9am and 3pm on weekdays
  async checkDueDates(): Promise<void> {
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1_000);

    const tasks = await this.prisma.task.findMany({
      where: {
        status: { not: Status.DONE },
        assigneeId: { not: null },
        dueDate: { gte: now, lte: in24h },
      },
      select: {
        id: true,
        title: true,
        dueDate: true,
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    this.logger.log(`Due-date check: ${tasks.length} task(s) due within 24h`);

    for (const task of tasks) {
      if (!task.assignee || !task.dueDate) {
        continue;
      }

      try {
        await this.notifications.notifyDueSoon({
          taskId: task.id,
          taskTitle: task.title,
          assigneeEmail: task.assignee.email,
          assigneeName: task.assignee.name,
          dueDate: task.dueDate.toISOString(),
        });
      } catch (err) {
        this.logger.error(
          `Failed to enqueue due-soon notification for task ${task.id}`,
          err,
        );
      }
    }
  }
}
