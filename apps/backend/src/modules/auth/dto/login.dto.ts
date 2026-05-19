import { IsEmail, IsString, IsNotEmpty } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * @dto LoginDto
 * @description Validates login credentials: email (normalized to lowercase) and password.
 */
export class LoginDto {
  @ApiProperty({
    example: 'ada@example.com',
    description: 'User email address (case-insensitive, trimmed)',
  })
  @IsEmail({}, { message: 'Informe um endereço de email válido' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value?.toLowerCase().trim() : value,
  )
  email!: string;

  @ApiProperty({
    example: 'supersecurepassword',
    description: 'User password (validated against bcrypt hash)',
  })
  @IsString()
  @IsNotEmpty({ message: 'A senha é obrigatória' })
  password!: string;
}
