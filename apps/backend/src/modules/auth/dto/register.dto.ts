import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * @dto RegisterDto
 * @description Validates user registration: name (2-100 chars), email (normalized), password (8-72 chars for bcrypt compatibility).
 */
export class RegisterDto {
  @ApiProperty({
    example: 'Ada Lovelace',
    minLength: 2,
    maxLength: 100,
    description: 'User full name (trimmed)',
  })
  @IsString()
  @MinLength(2, { message: 'O nome deve ter pelo menos 2 caracteres' })
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name!: string;

  @ApiProperty({
    example: 'ada@example.com',
    description: 'User email address (must be unique, case-insensitive)',
  })
  @IsEmail({}, { message: 'Informe um endereço de email válido' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email!: string;

  @ApiProperty({
    example: 'supersecurepassword',
    minLength: 8,
    maxLength: 72,
    description:
      'Password (8-72 chars due to bcrypt limitation, hashed with 12 rounds)',
  })
  @IsString()
  @MinLength(8, { message: 'A senha deve ter pelo menos 8 caracteres' })
  @MaxLength(72, { message: 'A senha não pode ultrapassar 72 caracteres' })
  password!: string;
}
