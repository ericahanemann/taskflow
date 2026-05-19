import { ApiProperty } from '@nestjs/swagger';

/**
 * @dto DeleteTaskResponseDto
 * @description Confirmation of task deletion
 */
export class DeleteTaskResponseDto {
  @ApiProperty({
    example: 'Tarefa excluída com sucesso',
    description: 'Confirmation message',
  })
  message!: string;
}
