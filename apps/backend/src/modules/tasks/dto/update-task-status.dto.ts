import { Status } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

/**
 * @dto UpdateTaskStatusDto
 * @description Validates task status update and triggers history tracking + email notifications.
 */
export class UpdateTaskStatusDto {
  @ApiProperty({ enum: Status, example: Status.IN_PROGRESS })
  @IsEnum(Status)
  status!: Status;
}
