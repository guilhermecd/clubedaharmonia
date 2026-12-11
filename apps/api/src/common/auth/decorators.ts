import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { UserKind } from '../../generated/prisma/enums.js';
import type { AuthUser } from './auth-user.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Route open to anyone, without an access token. Every other route requires login. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Route restricted to these kinds of user. */
export const Roles = (...kinds: UserKind[]) => SetMetadata(ROLES_KEY, kinds);

/** Injects the logged-in user into a route handler. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser =>
    context.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
