import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * @decorator CurrentUser
 * @description Parameter decorator to extract authenticated user from request object (populated by guards).
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user: unknown }>();
    return request.user;
  },
);
