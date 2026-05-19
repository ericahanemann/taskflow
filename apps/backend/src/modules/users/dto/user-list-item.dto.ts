import { ApiProperty } from '@nestjs/swagger';

/**
 * @dto UserListItemDto
 * @description User data for assignee selection dropdowns
 */
export class UserListItemDto {
  @ApiProperty({
    example: 'cm1a2b3c4d5e6f7g8h9i0j1k',
    description: 'User unique identifier',
  })
  id!: string;

  @ApiProperty({
    example: 'Grace Hopper',
    description: 'User full name',
  })
  name!: string;

  @ApiProperty({
    example: 'grace@example.com',
    description: 'User email address',
  })
  email!: string;
}
