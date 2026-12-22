import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserProfileDto } from '@slotwise/contracts';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): UserProfileDto | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

