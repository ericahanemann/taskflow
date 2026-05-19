import { ApiProperty } from '@nestjs/swagger';

/**
 * @dto LogoutResponseDto
 * @description Response returned after successful logout
 */
export class LogoutResponseDto {
  @ApiProperty({
    example: 'Sessão encerrada com sucesso',
    description: 'Confirmation message',
  })
  message!: string;
}
