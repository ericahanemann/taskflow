import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional } from 'class-validator';

/**
 * @dto DashboardMetricsQueryDto
 * @description Optional date range filters for dashboard metrics (defaults to last 30 days).
 */
export class DashboardMetricsQueryDto {
  @ApiPropertyOptional({
    example: '2026-05-01T00:00:00.000Z',
    description: 'Start date in ISO 8601 format',
  })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({
    example: '2026-05-31T23:59:59.999Z',
    description: 'End date in ISO 8601 format',
  })
  @IsOptional()
  @IsISO8601()
  to?: string;
}
