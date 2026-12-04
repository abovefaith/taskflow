import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { unauthorized } from '../lib/errors.js';
import type { TokenService } from '../lib/tokens.js';

export const SESSION_COOKIE = 'tf_session';

export function sessionCookieOptions(secure: boolean, maxAgeMs: number): CookieOptions {
  return {
    httpOnly: true, // not readable from JS => immune to token theft via XSS
    secure, // HTTPS only in production
    sameSite: 'lax', // not sent on cross-site POST/PATCH/DELETE => CSRF protection
    path: '/api',
    maxAge: maxAgeMs,
  };
}

export function requireAuth(tokens: TokenService) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const userId = await tokens.verify(req.cookies?.[SESSION_COOKIE]);
    if (!userId) throw unauthorized();
    req.userId = userId;
    next();
  };
}

export function currentUserId(req: Request): string {
  if (!req.userId) throw unauthorized();
  return req.userId;
}
