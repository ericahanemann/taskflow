import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * @guard LocalAuthGuard
 * @description Validates login credentials via LocalStrategy (email + password).
 */
@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
