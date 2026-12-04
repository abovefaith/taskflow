import { pino } from 'pino';
import type { Config } from './config.js';

export function createLogger(config: Pick<Config, 'LOG_LEVEL' | 'NODE_ENV'>) {
  return pino({
    level: config.NODE_ENV === 'test' ? 'silent' : config.LOG_LEVEL,
    // Never write credentials or session tokens to logs.
    redact: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
    ],
    // Cloud Logging / most log platforms understand "severity" better than numeric levels.
    formatters: { level: (label) => ({ level: label, severity: label.toUpperCase() }) },
  });
}

export type Logger = ReturnType<typeof createLogger>;
