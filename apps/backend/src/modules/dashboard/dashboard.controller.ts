import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DashboardService } from './dashboard.service';
import { DashboardMetricsQueryDto } from './dto/dashboard-metrics-query.dto';

/**
 * @controller DashboardController
 * @description Provides dashboard metrics aggregated by task status, priority, and assignee distribution.
 */
@ApiTags('Dashboard')
@ApiCookieAuth('token')
@UseGuards(JwtAuthGuard)
@ApiUnauthorizedResponse({ description: 'Missing or invalid JWT cookie' })
@ApiForbiddenResponse({ description: 'Access forbidden' })
@ApiNotFoundResponse({ description: 'Resource not found' })
@ApiConflictResponse({ description: 'Conflict while processing request' })
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('metrics')
  @ApiOperation({ summary: 'Get dashboard metrics for the authenticated user' })
  @ApiBadRequestResponse({ description: 'Invalid date range filters' })
  getMetrics(
    @CurrentUser() user: { id: string },
    @Query() query: DashboardMetricsQueryDto,
  ) {
    return this.dashboardService.getMetrics(user.id, query);
  }
}
