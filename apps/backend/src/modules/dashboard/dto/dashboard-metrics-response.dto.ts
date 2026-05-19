import { ApiProperty } from '@nestjs/swagger';
import { Priority, Status } from '@prisma/client';

/**
 * @dto DateRangeDto
 * @description Date range applied to metrics calculation
 */
export class DateRangeDto {
  @ApiProperty({
    example: '2026-04-19T00:00:00.000Z',
    description: 'Start date of the metrics window',
  })
  from!: string;

  @ApiProperty({
    example: '2026-05-19T23:59:59.999Z',
    description: 'End date of the metrics window',
  })
  to!: string;
}

/**
 * @dto StatusCountDto
 * @description Task count by status
 */
export class StatusCountDto {
  @ApiProperty({
    enum: Status,
    example: Status.IN_PROGRESS,
    description: 'Task status',
  })
  status!: Status;

  @ApiProperty({
    example: 12,
    description: 'Number of tasks in this status',
  })
  count!: number;
}

/**
 * @dto PriorityCountDto
 * @description Task count by priority
 */
export class PriorityCountDto {
  @ApiProperty({
    enum: Priority,
    example: Priority.HIGH,
    description: 'Task priority',
  })
  priority!: Priority;

  @ApiProperty({
    example: 8,
    description: 'Number of tasks with this priority',
  })
  count!: number;
}

/**
 * @dto AssigneeDistributionDto
 * @description Task distribution by assignee
 */
export class AssigneeDistributionDto {
  @ApiProperty({
    example: 'cm1a2b3c4d5e6f7g8h9i0j1k',
    description: 'Assignee user ID',
    nullable: true,
  })
  assigneeId!: string | null;

  @ApiProperty({
    example: 'Grace Hopper',
    description: 'Assignee full name',
    nullable: true,
  })
  assigneeName!: string | null;

  @ApiProperty({
    example: 15,
    description: 'Number of tasks assigned to this user',
  })
  count!: number;
}

/**
 * @dto CompletionDataPointDto
 * @description Single data point in completion timeline
 */
export class CompletionDataPointDto {
  @ApiProperty({
    example: '2026-05-15',
    description: 'Date in YYYY-MM-DD format',
  })
  date!: string;

  @ApiProperty({
    example: 5,
    description: 'Number of tasks completed on this date',
  })
  count!: number;
}

/**
 * @dto DashboardMetricsResponseDto
 * @description Complete dashboard metrics with aggregations
 */
export class DashboardMetricsResponseDto {
  @ApiProperty({
    type: DateRangeDto,
    description: 'Date range applied to metrics',
  })
  range!: DateRangeDto;

  @ApiProperty({
    type: [StatusCountDto],
    description: 'Task count grouped by status',
    example: [
      { status: 'TODO', count: 8 },
      { status: 'IN_PROGRESS', count: 12 },
      { status: 'IN_REVIEW', count: 4 },
      { status: 'DONE', count: 23 },
    ],
  })
  cardsByStatus!: StatusCountDto[];

  @ApiProperty({
    type: [PriorityCountDto],
    description: 'Task count grouped by priority',
    example: [
      { priority: 'LOW', count: 10 },
      { priority: 'MEDIUM', count: 20 },
      { priority: 'HIGH', count: 8 },
    ],
  })
  tasksByPriority!: PriorityCountDto[];

  @ApiProperty({
    type: [AssigneeDistributionDto],
    description: 'Task distribution across assignees',
  })
  tasksByAssignee!: AssigneeDistributionDto[];

  @ApiProperty({
    example: 15,
    description: 'Number of tasks with due date past and status not DONE',
  })
  overdueCount!: number;

  @ApiProperty({
    type: [CompletionDataPointDto],
    description: 'Daily completion counts over time range',
  })
  completionSeriesOverTime!: CompletionDataPointDto[];

  @ApiProperty({
    example: 35,
    description: 'Total active tasks (status not DONE)',
  })
  totalActiveTasks!: number;
}
