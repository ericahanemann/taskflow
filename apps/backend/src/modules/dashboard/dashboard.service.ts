import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, Status, Priority } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DashboardMetricsQueryDto } from './dto/dashboard-metrics-query.dto';

const DEFAULT_WINDOW_DAYS = 30;
const MAX_WINDOW_DAYS = 366;

/**
 * @service DashboardService
 * @description Aggregates task metrics for hybrid board view (createdBy OR assignee), including status counts, priority distribution, completion timeline, and assignee distribution.
 */
@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getMetrics(userId: string, query: DashboardMetricsQueryDto) {
    const { from, to } = this.resolveRange(query);

    // Hybrid view: show metrics for tasks created by user OR assigned to user
    const baseWhere: Prisma.TaskWhereInput = {
      OR: [{ createdById: userId }, { assigneeId: userId }],
      createdAt: {
        gte: from,
        lte: to,
      },
    };

    const [
      cardsByStatusRaw,
      tasksByAssigneeRaw,
      overdueCount,
      completionRows,
      tasksByPriorityRaw,
      totalActiveTasks,
    ] = await Promise.all([
      this.prisma.task.groupBy({
        by: ['status'],
        where: baseWhere,
        _count: {
          _all: true,
        },
      }),
      this.prisma.task.groupBy({
        by: ['assigneeId'],
        where: baseWhere,
        _count: {
          _all: true,
        },
      }),
      this.prisma.task.count({
        where: {
          OR: [{ createdById: userId }, { assigneeId: userId }],
          dueDate: {
            lt: new Date(),
          },
          status: {
            not: Status.DONE,
          },
        },
      }),
      this.prisma.$queryRaw<Array<{ date: Date; count: number }>>`
          SELECT DATE(th."createdAt") AS "date", COUNT(*)::int AS "count"
          FROM "TaskHistory" th
          INNER JOIN "Task" t ON t."id" = th."taskId"
          WHERE (t."createdById" = ${userId} OR t."assigneeId" = ${userId})
            AND th."toStatus" = 'DONE'::"Status"
            AND th."createdAt" >= ${from}
            AND th."createdAt" <= ${to}
          GROUP BY DATE(th."createdAt")
          ORDER BY DATE(th."createdAt") ASC
        `,
      this.prisma.task.groupBy({
        by: ['priority'],
        where: baseWhere,
        _count: {
          _all: true,
        },
      }),
      this.prisma.task.count({
        where: {
          OR: [{ createdById: userId }, { assigneeId: userId }],
          status: {
            not: Status.DONE,
          },
        },
      }),
    ]);

    const cardsByStatus = this.buildCardsByStatus(cardsByStatusRaw);
    const tasksByAssignee = await this.buildTasksByAssignee(tasksByAssigneeRaw);
    const tasksByPriority = this.buildCardsByPriority(tasksByPriorityRaw);
    const completionSeriesOverTime = this.buildCompletionSeries(
      completionRows,
      from,
      to,
    );

    return {
      range: {
        from: from.toISOString(),
        to: to.toISOString(),
      },
      cardsByStatus,
      tasksByAssignee,
      tasksByPriority,
      overdueCount,
      totalActiveTasks,
      completionSeriesOverTime,
    };
  }

  private resolveRange(query: DashboardMetricsQueryDto) {
    const to = query.to ? new Date(query.to) : new Date();
    const from = query.from
      ? new Date(query.from)
      : new Date(to.getTime() - DEFAULT_WINDOW_DAYS * 24 * 60 * 60 * 1000);

    if (from > to) {
      throw new BadRequestException('from must be less than or equal to to');
    }

    const diffMs = to.getTime() - from.getTime();
    const diffDays = diffMs / (24 * 60 * 60 * 1000);

    if (diffDays > MAX_WINDOW_DAYS) {
      throw new BadRequestException(
        `Date range cannot exceed ${MAX_WINDOW_DAYS} days`,
      );
    }

    return { from, to };
  }

  private buildCardsByStatus(
    grouped: Array<{ status: Status; _count: { _all: number } }>,
  ) {
    const countByStatus = new Map(
      grouped.map((item) => [item.status, item._count._all]),
    );

    return [Status.TODO, Status.IN_PROGRESS, Status.IN_REVIEW, Status.DONE].map(
      (status) => ({
        status,
        count: countByStatus.get(status) ?? 0,
      }),
    );
  }

  private buildCardsByPriority(
    grouped: Array<{ priority: Priority; _count: { _all: number } }>,
  ) {
    const countByPriority = new Map(
      grouped.map((item) => [item.priority, item._count._all]),
    );

    return [Priority.HIGH, Priority.MEDIUM, Priority.LOW].map((priority) => ({
      priority,
      count: countByPriority.get(priority) ?? 0,
    }));
  }

  private async buildTasksByAssignee(
    grouped: Array<{ assigneeId: string | null; _count: { _all: number } }>,
  ) {
    const assigneeIds = grouped
      .map((item) => item.assigneeId)
      .filter((id): id is string => id !== null);

    const users = assigneeIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: assigneeIds } },
          select: { id: true, name: true },
        })
      : [];

    const nameById = new Map(users.map((user) => [user.id, user.name]));

    return grouped.map((item) => ({
      assigneeId: item.assigneeId,
      assigneeName: item.assigneeId
        ? (nameById.get(item.assigneeId) ?? 'Unknown')
        : 'Unassigned',
      count: item._count._all,
    }));
  }

  private buildCompletionSeries(
    rows: Array<{ date: Date; count: number }>,
    from: Date,
    to: Date,
  ) {
    const rowByDay = new Map(
      rows.map((row) => [this.toDayKey(new Date(row.date)), Number(row.count)]),
    );

    const start = new Date(
      Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()),
    );
    const end = new Date(
      Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()),
    );

    const output: Array<{ date: string; count: number }> = [];

    for (
      const day = new Date(start);
      day <= end;
      day.setUTCDate(day.getUTCDate() + 1)
    ) {
      const dayKey = this.toDayKey(day);
      output.push({
        date: dayKey,
        count: rowByDay.get(dayKey) ?? 0,
      });
    }

    return output;
  }

  private toDayKey(date: Date) {
    return date.toISOString().slice(0, 10);
  }
}
