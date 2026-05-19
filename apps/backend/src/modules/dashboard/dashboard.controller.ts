import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DashboardService } from './dashboard.service';
import { DashboardMetricsQueryDto } from './dto/dashboard-metrics-query.dto';
import { DashboardMetricsResponseDto } from './dto/dashboard-metrics-response.dto';

/**
 * @controller DashboardController
 * @description Provides dashboard metrics aggregated by task status, priority, and assignee distribution.
 */
@ApiTags('Dashboard')
@ApiCookieAuth('token')
@UseGuards(JwtAuthGuard)
@ApiUnauthorizedResponse({ description: 'Missing or invalid JWT cookie' })
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('metrics')
  @ApiOperation({
    summary: 'Get comprehensive dashboard metrics',
    description:
      'Returns aggregated metrics for hybrid board view (tasks created by or assigned to user): status distribution, priority breakdown, assignee distribution, overdue count, completion timeline, and total active tasks. Defaults to last 30 days if no date range provided.',
  })
  @ApiOkResponse({
    description: 'Dashboard metrics successfully calculated',
    type: DashboardMetricsResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid date range - ensure ISO 8601 format and valid date window (max 366 days)',
  })
  getMetrics(
    @CurrentUser() user: { id: string },
    @Query() query: DashboardMetricsQueryDto,
  ) {
    return this.dashboardService.getMetrics(user.id, query);
  }
}
