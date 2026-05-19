import { ApiProperty } from '@nestjs/swagger';
import { UserListItemDto } from './user-list-item.dto';

/**
 * @dto UsersListResponseDto
 * @description Paginated users list response
 */
export class UsersListResponseDto {
  @ApiProperty({
    type: [UserListItemDto],
    description: 'Array of users for current page',
  })
  data!: UserListItemDto[];

  @ApiProperty({
    example: 42,
    description: 'Total number of users matching filters',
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
    example: 3,
    description: 'Total number of pages',
  })
  totalPages!: number;
}
