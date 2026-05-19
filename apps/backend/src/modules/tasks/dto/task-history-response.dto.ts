import { ApiProperty } from '@nestjs/swagger';
import { Status } from '@prisma/client';

/**
 * @dto TaskHistoryItemDto
 * @description Single task status change history entry
 */
export class TaskHistoryItemDto {
  @ApiProperty({
    example: 'cm3h1i2s3t4o5r6y7id',
    description: 'History entry unique identifier',
  })
  id!: string;

  @ApiProperty({
    enum: Status,
    example: Status.TODO,
    description: 'Previous status',
    nullable: true,
  })
  fromStatus!: Status | null;

  @ApiProperty({
    enum: Status,
    example: Status.IN_PROGRESS,
    description: 'New status',
  })
  toStatus!: Status;

  @ApiProperty({
    example: '2026-05-19T14:22:00.000Z',
    description: 'Status change timestamp',
  })
  createdAt!: string;
}

/**
 * @dto TaskHistoryResponseDto
 * @description Paginated task history list
 */
export class TaskHistoryResponseDto {
  @ApiProperty({
    type: [TaskHistoryItemDto],
    description: 'Array of status changes for current page',
  })
  data!: TaskHistoryItemDto[];

  @ApiProperty({
    example: 12,
    description: 'Total number of history entries',
  })
  total!: number;

  @ApiProperty({
    example: 1,
    description: 'Current page number',
  })
  page!: number;

  @ApiProperty({
    example: 20,
    description: 'Number of items per page',
  })
  limit!: number;

  @ApiProperty({
    example: 1,
    description: 'Total number of pages',
  })
  totalPages!: number;
}
