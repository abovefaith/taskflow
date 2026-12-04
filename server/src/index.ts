import { existsSync } from 'node:fs';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connectFromConfig } from './db/connect-from-config.js';
import { createLogger } from './logger.js';

if (existsSync('.env')) process.loadEnvFile('.env');

const config = loadConfig();
const logger = createLogger(config);
const database = await connectFromConfig(config);

await database.migrate();
logger.info({ driver: database.driver }, 'Database ready');

const server = createApp({ config, database, logger }).listen(config.PORT, () => {
  logger.info(`TaskFlow API listening on http://localhost:${config.PORT}`);
});

// Graceful shutdown: Cloud Run / Kubernetes send SIGTERM before stopping the container.
let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');
  const forceExit = setTimeout(() => process.exit(1), 10_000).unref();
  server.close(async () => {
    await database.close();
    clearTimeout(forceExit);
    process.exit(0);
  });
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
