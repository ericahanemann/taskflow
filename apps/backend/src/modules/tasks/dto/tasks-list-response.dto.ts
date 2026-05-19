import { ApiProperty } from '@nestjs/swagger';
import { TaskResponseDto } from './task-response.dto';

/**
 * @dto TasksListResponseDto
 * @description Paginated tasks list response
 */
export class TasksListResponseDto {
  @ApiProperty({
    type: [TaskResponseDto],
    description: 'Array of tasks for current page',
  })
  data!: TaskResponseDto[];

  @ApiProperty({
    example: 128,
    description: 'Total number of tasks matching filters',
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
    example: 7,
    description: 'Total number of pages',
  })
  totalPages!: number;
}
