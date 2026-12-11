import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';
import { AuthGuard } from './auth.guard.js';
import { IS_PUBLIC_KEY, ROLES_KEY } from './decorators.js';

const jwt = new JwtService({ secret: 'unit-test-secret-unit-test-secret-000' });

function contextFor(headers: Record<string, string>, metadata: Record<string, unknown> = {}) {
  const handler = () => undefined;
  for (const [key, value] of Object.entries(metadata)) Reflect.defineMetadata(key, value, handler);
  const request: { headers: Record<string, string>; user?: unknown } = { headers };
  const context = {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

describe('AuthGuard', () => {
  const guard = new AuthGuard(jwt, new Reflector());

  it('lets public routes through without a token', async () => {
    const { context } = contextFor({}, { [IS_PUBLIC_KEY]: true });
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('refuses a missing or invalid token', async () => {
    await expect(guard.canActivate(contextFor({}).context)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(guard.canActivate(contextFor({ authorization: 'Bearer nope' }).context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('puts the user on the request', async () => {
    const token = await jwt.signAsync({ sub: 'user-1', kind: 'student' });
    const { context, request } = contextFor({ authorization: `Bearer ${token}` });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'user-1', kind: 'student' });
  });

  it('checks the kind of user on @Roles routes', async () => {
    const token = await jwt.signAsync({ sub: 'user-1', kind: 'student' });
    const { context } = contextFor({ authorization: `Bearer ${token}` }, { [ROLES_KEY]: ['teacher'] });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
