import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { LogoutResponseDto } from './dto/logout-response.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

/**
 * @controller AuthController
 * @description Handles user registration, login, logout, and session validation with JWT cookies.
 */
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Register a new user account',
    description:
      'Creates a new user account with email and password. Automatically logs in the user and sets an httpOnly JWT cookie. Rate limited to 30 requests per minute.',
  })
  @ApiBody({ type: RegisterDto })
  @ApiCreatedResponse({
    description: 'User registered successfully and logged in',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid request payload - check name, email, and password requirements',
  })
  @ApiConflictResponse({
    description: 'Email address already registered',
  })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.authService.register(dto);
    // auto-login after registration — set the JWT cookie
    return this.authService.login(user, res);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @UseGuards(LocalAuthGuard)
  @ApiOperation({
    summary: 'Authenticate user and set JWT cookie',
    description:
      'Validates user credentials and sets an httpOnly JWT cookie valid for 7 days. Rate limited to 30 requests per minute.',
  })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({
    description: 'User authenticated successfully',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid request payload - email and password required',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid email or password combination',
  })
  login(
    @CurrentUser() user: { id: string; email: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.login(user, res);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth('token')
  @ApiOperation({
    summary: 'Get current authenticated user',
    description:
      'Returns the currently authenticated user data from JWT token. Requires valid httpOnly cookie.',
  })
  @ApiOkResponse({
    description: 'Current authenticated user data',
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing, expired, or invalid JWT cookie',
  })
  getMe(@CurrentUser() user: unknown) {
    return user;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth('token')
  @ApiOperation({
    summary: 'Clear authentication cookie',
    description:
      'Clears the httpOnly JWT cookie, effectively logging out the user.',
  })
  @ApiOkResponse({
    description: 'Session ended successfully',
    type: LogoutResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT cookie',
  })
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('token', { path: '/' });
    return { message: 'Sessão encerrada com sucesso' };
  }
}
