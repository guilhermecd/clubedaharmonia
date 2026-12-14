import { type ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerModuleOptions } from '@nestjs/throttler';

const MINUTE = 60_000;

/**
 * Attempts on the login routes, per internet address, every 15 minutes. A whole school shares
 * one address (its Wi-Fi), so the limit has room for several classes logging in together; wrong
 * passwords of one account are limited by the account lock (AuthService).
 */
export const LOGIN_LIMIT = { ttl: 15 * MINUTE, limit: 300 };
/** New teacher accounts per internet address: nobody needs many. */
export const REGISTER_LIMIT = { ttl: 15 * MINUTE, limit: 20 };

export const rateLimitOptions: ThrottlerModuleOptions = {
  throttlers: [LOGIN_LIMIT],
  errorMessage: 'too many attempts, try again later',
};

/** Limits attempts per visitor. Only in production: tests and development share one address. */
@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  protected override async shouldSkip(_context: ExecutionContext): Promise<boolean> {
    return process.env.NODE_ENV !== 'production';
  }

  /** Behind DigitalOcean the visitor's address comes in this header, set by its proxy. */
  protected override async getTracker(request: Record<string, unknown>): Promise<string> {
    const headers = request.headers as Record<string, string | undefined>;
    return headers['do-connecting-ip'] ?? String(request.ip);
  }
}
