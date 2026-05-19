import { ApiProperty } from '@nestjs/swagger';
import { Priority, Status } from '@prisma/client';

/**
 * @dto AssigneeDto
 * @description Nested assignee data in task response
 */
export class AssigneeDto {
  @ApiProperty({
    example: 'cm1a2b3c4d5e6f7g8h9i0j1k',
    description: 'Assignee user ID',
  })
  id!: string;

  @ApiProperty({
    example: 'Grace Hopper',
    description: 'Assignee full name',
  })
  name!: string;

  @ApiProperty({
    example: 'grace@example.com',
    description: 'Assignee email',
  })
  email!: string;
}

/**
 * @dto TaskResponseDto
 * @description Complete task data with relations
 */
export class TaskResponseDto {
  @ApiProperty({
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
    description: 'Task unique identifier',
  })
  id!: string;

  @ApiProperty({
    example: 'Implement user authentication',
    description: 'Task title',
  })
  title!: string;

  @ApiProperty({
    example: 'Add JWT-based authentication with httpOnly cookies',
    description: 'Detailed task description',
    nullable: true,
  })
  description!: string | null;

  @ApiProperty({
    enum: Status,
    example: Status.IN_PROGRESS,
    description: 'Current task status',
  })
  status!: Status;

  @ApiProperty({
    enum: Priority,
    example: Priority.HIGH,
    description: 'Task priority level',
  })
  priority!: Priority;

  @ApiProperty({
    example: '2026-06-01T23:59:59.999Z',
    description: 'Task due date',
    nullable: true,
  })
  dueDate!: string | null;

  @ApiProperty({
    example: 'cm1a2b3c4d5e6f7g8h9i0j1k',
    description: 'Assigned user ID',
    nullable: true,
  })
  assigneeId!: string | null;

  @ApiProperty({
    type: AssigneeDto,
    description: 'Assigned user data',
    nullable: true,
  })
  assignee!: AssigneeDto | null;

  @ApiProperty({
    example: 'cm0creator123456789',
    description: 'Task creator user ID',
  })
  createdById!: string;

  @ApiProperty({
    type: [String],
    example: ['frontend', 'urgent'],
    description: 'Task tags for categorization',
  })
  tags!: string[];

  @ApiProperty({
    example: '2026-05-15T10:30:00.000Z',
    description: 'Task creation timestamp',
  })
  createdAt!: string;

  @ApiProperty({
    example: '2026-05-19T14:22:00.000Z',
    description: 'Last update timestamp',
  })
  updatedAt!: string;
}
