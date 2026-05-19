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
import { UsersService } from './users.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UsersListResponseDto } from './dto/users-list-response.dto';

/**
 * @controller UsersController
 * @description Provides user listing for assignee selection in task forms.
 */
@ApiTags('Users')
@ApiCookieAuth('token')
@UseGuards(JwtAuthGuard)
@ApiUnauthorizedResponse({ description: 'Missing or invalid JWT cookie' })
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({
    summary: 'List users for assignee selection',
    description:
      'Returns a paginated list of users. Supports search by name or email. Used primarily for populating assignee dropdowns in task forms.',
  })
  @ApiOkResponse({
    description: 'Paginated list of users',
    type: UsersListResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid query parameters - check page, limit, or search format',
  })
  listUsers(@Query() query: ListUsersQueryDto) {
    return this.usersService.list(query);
  }
}
