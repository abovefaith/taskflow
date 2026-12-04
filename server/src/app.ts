import { existsSync } from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Config } from './config.js';
import type { DatabaseConnection } from './db/client.js';
import { TokenService } from './lib/tokens.js';
import type { Logger } from './logger.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { tasksRouter } from './modules/tasks/tasks.routes.js';
import { TaskService } from './modules/tasks/tasks.service.js';

export interface AppDeps {
  config: Config;
  database: DatabaseConnection;
  logger: Logger;
}

/** Builds the Express app. Pure wiring: no listening, no I/O — easy to test. */
export function createApp({ config, database, logger }: AppDeps) {
  const app = express();
  const sessionTtlMs = config.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
  const tokens = new TokenService(config.JWT_SECRET, sessionTtlMs / 1000);

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind Cloud Run / a load balancer: real client IP for rate limiting
  app.use(helmet());
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === '/api/health' },
      // Keep access logs lean: no headers (cookies!), no bodies.
      serializers: {
        req: (req: { id: unknown; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    try {
      await database.ping();
      res.json({ status: 'ok', database: database.driver });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  app.use(
    '/api/auth',
    authRouter({
      auth: new AuthService(database.db),
      tokens,
      secureCookies: config.NODE_ENV === 'production',
      sessionTtlMs,
      rateLimitPerWindow: config.AUTH_RATE_LIMIT,
    }),
  );
  app.use('/api/tasks', requireAuth(tokens), tasksRouter(new TaskService(database.db)));
  app.use('/api', notFoundHandler);

  // In production the API also serves the compiled Angular app (single deployable container).
  if (config.CLIENT_DIST && existsSync(config.CLIENT_DIST)) {
    const dist = path.resolve(config.CLIENT_DIST);
    app.use(express.static(dist, { index: false, maxAge: '1y', immutable: true }));
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(dist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
