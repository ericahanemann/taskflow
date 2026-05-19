import { ApiProperty } from '@nestjs/swagger';

/**
 * @dto UserResponseDto
 * @description Public user data returned by auth endpoints (excludes password hash)
 */
export class UserResponseDto {
  @ApiProperty({
    example: 'cm1a2b3c4d5e6f7g8h9i0j1k',
    description: 'Unique user identifier',
  })
  id!: string;

  @ApiProperty({
    example: 'Ada Lovelace',
    description: 'User full name',
  })
  name!: string;

  @ApiProperty({
    example: 'ada@example.com',
    description: 'User email address',
  })
  email!: string;

  @ApiProperty({
    example: '2026-05-01T10:30:00.000Z',
    description: 'Account creation timestamp',
  })
  createdAt!: string;

  @ApiProperty({
    example: '2026-05-19T14:22:00.000Z',
    description: 'Last update timestamp',
  })
  updatedAt!: string;
}
