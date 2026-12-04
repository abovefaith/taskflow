import { randomUUID } from 'node:crypto';
import pg from 'pg';
import request from 'supertest';
import { afterAll, beforeAll } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { connectDatabase, type DatabaseConnection } from '../src/db/client.js';
import { createLogger } from '../src/logger.js';

/**
 * A fresh, fully migrated database per test file:
 * - default: in-memory PGlite (real Postgres engine, nothing to install)
 * - TEST_DATABASE_URL set (CI): a throwaway database on a real PostgreSQL server
 */
async function createTestDatabase(): Promise<DatabaseConnection> {
  const serverUrl = process.env['TEST_DATABASE_URL'];
  if (!serverUrl) return connectDatabase({ driver: 'pglite' });

  const name = `taskflow_test_${randomUUID().replaceAll('-', '')}`;
  const admin = async (sql: string) => {
    const client = new pg.Client({ connectionString: serverUrl });
    await client.connect();
    try {
      await client.query(sql);
    } finally {
      await client.end();
    }
  };

  await admin(`create database ${name}`);
  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  const connection = await connectDatabase({ driver: 'postgres', url: url.toString() });
  return {
    ...connection,
    close: async () => {
      await connection.close();
      await admin(`drop database if exists ${name}`);
    },
  };
}

/** Boots the real app against a fresh database with real migrations. No mocks. */
export function setupTestApp(env: Record<string, string> = {}) {
  const ctx = {} as { app: ReturnType<typeof createApp>; database: DatabaseConnection };

  beforeAll(async () => {
    const config = loadConfig({ NODE_ENV: 'test', AUTH_RATE_LIMIT: '1000', ...env });
    ctx.database = await createTestDatabase();
    await ctx.database.migrate();
    ctx.app = createApp({ config, database: ctx.database, logger: createLogger(config) });
  });

  afterAll(async () => {
    await ctx.database?.close();
  });

  return ctx;
}

let counter = 0;

/** Registers a new user and returns a cookie-carrying agent logged in as them. */
export async function signedInAgent(app: Parameters<typeof request.agent>[0], name = 'Test User') {
  const agent = request.agent(app);
  const email = `user${++counter}-${Date.now()}@example.com`;
  const res = await agent
    .post('/api/auth/register')
    .send({ name, email, password: 'correct-horse-battery' });
  if (res.status !== 201)
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, email, user: res.body.user as { id: string; email: string; name: string } };
}
