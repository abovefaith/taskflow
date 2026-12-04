import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { TokenService } from '../../lib/tokens.js';
import { SESSION_COOKIE, sessionCookieOptions } from '../../middleware/auth.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import type { AuthService, PublicUser } from './auth.service.js';

interface AuthRouterDeps {
  auth: AuthService;
  tokens: TokenService;
  secureCookies: boolean;
  sessionTtlMs: number;
  rateLimitPerWindow: number;
}

export function authRouter({
  auth,
  tokens,
  secureCookies,
  sessionTtlMs,
  rateLimitPerWindow,
}: AuthRouterDeps) {
  const router = Router();
  const cookieOptions = sessionCookieOptions(secureCookies, sessionTtlMs);

  // Brute-force protection on credential endpoints only.
  const credentialLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: rateLimitPerWindow,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: { code: 'RATE_LIMITED', message: 'Too many attempts, please try again later' },
    },
  });

  const startSession = async (
    res: import('express').Response,
    user: PublicUser,
    status: number,
  ) => {
    res.cookie(SESSION_COOKIE, await tokens.sign(user.id), cookieOptions);
    res.status(status).json({ user });
  };

  router.post('/register', credentialLimiter, async (req, res) => {
    const user = await auth.register(registerSchema.parse(req.body));
    await startSession(res, user, 201);
  });

  router.post('/login', credentialLimiter, async (req, res) => {
    const user = await auth.login(loginSchema.parse(req.body));
    await startSession(res, user, 200);
  });

  router.post('/logout', (_req, res) => {
    const { maxAge: _ignored, ...clearOptions } = cookieOptions;
    res.clearCookie(SESSION_COOKIE, clearOptions);
    res.status(204).end();
  });

  // Anonymous is a normal state, not an error: { user: null } keeps the browser console clean
  // when the SPA checks for an existing session on startup.
  router.get('/me', async (req, res) => {
    const userId = await tokens.verify(req.cookies?.[SESSION_COOKIE]);
    const user = userId ? await auth.getById(userId) : null; // null also covers deleted accounts
    res.json({ user });
  });

  return router;
}
