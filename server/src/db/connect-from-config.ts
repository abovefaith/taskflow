import { mkdirSync } from 'node:fs';
import type { Config } from '../config.js';
import { connectDatabase } from './client.js';

export function connectFromConfig(config: Config) {
  if (config.DATABASE_URL) {
    return connectDatabase({ driver: 'postgres', url: config.DATABASE_URL });
  }
  mkdirSync(config.PGLITE_DIR, { recursive: true });
  return connectDatabase({ driver: 'pglite', dataDir: config.PGLITE_DIR });
}
