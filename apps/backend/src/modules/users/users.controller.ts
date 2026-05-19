import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';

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
  @ApiOperation({ summary: 'List users for assignee selection' })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  listUsers(@Query() query: ListUsersQueryDto) {
    return this.usersService.list(query);
  }
}
