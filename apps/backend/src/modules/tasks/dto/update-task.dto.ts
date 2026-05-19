import { Priority } from '@prisma/client';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * @dto UpdateTaskDto
 * @description Validates partial task update (all fields optional). Does not update status (use UpdateTaskStatusDto).
 */
export class UpdateTaskDto {
  @ApiPropertyOptional({
    example: 'Prepare sprint review',
    minLength: 1,
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  title?: string;

  @ApiPropertyOptional({
    example: 'Collect updates and prepare metrics for Friday review',
    maxLength: 2000,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  description?: string | null;

  @ApiPropertyOptional({ enum: Priority, example: Priority.HIGH })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional({
    example: '2026-06-01T12:00:00.000Z',
    description: 'ISO 8601 date-time string',
    nullable: true,
  })
  @IsOptional()
  @IsISO8601()
  dueDate?: string | null;

  @ApiPropertyOptional({ example: 'ckx123abc456', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  assigneeId?: string | null;

  @ApiPropertyOptional({
    type: [String],
    example: ['frontend', 'api'],
    nullable: true,
    description: 'Provide [] (or null) to clear all tags.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(30, { each: true })
  @Transform(({ value }: { value: unknown }) => {
    if (value === null) {
      return [];
    }

    if (!Array.isArray(value)) {
      return value;
    }

    const normalized = value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.length > 0);

    return Array.from(new Set(normalized));
  })
  tags?: string[];
}
