import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { setupTestApp, signedInAgent } from './helpers.js';

const ctx = setupTestApp();

describe('auth', () => {
  it('registers a user, sets an httpOnly session cookie and never returns the password hash', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Ada Lovelace', email: '  Ada@Example.com ', password: 'analytical-engine' });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com' });
    expect(res.body.user).not.toHaveProperty('passwordHash');

    const cookie = res.headers['set-cookie']?.[0] ?? '';
    expect(cookie).toMatch(/^tf_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('rejects duplicate emails case-insensitively', async () => {
    const body = { name: 'A', email: 'dup@example.com', password: 'password123' };
    await request(ctx.app).post('/api/auth/register').send(body).expect(201);

    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...body, email: 'DUP@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('validates input and reports field errors', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: '', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const paths = res.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('logs in with valid credentials and rejects invalid ones with the same message', async () => {
    const { email } = await signedInAgent(ctx.app);

    await request(ctx.app)
      .post('/api/auth/login')
      .send({ email, password: 'correct-horse-battery' })
      .expect(200);

    const wrongPassword = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email, password: 'nope-nope' });
    const unknownUser = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'nope-nope' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    // Same response for both => no account enumeration.
    expect(wrongPassword.body).toEqual(unknownUser.body);
  });

  it('returns the current user from the session and clears it on logout', async () => {
    const { agent, user } = await signedInAgent(ctx.app, 'Grace');

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user).toMatchObject({ id: user.id, name: 'Grace' });

    await agent.post('/api/auth/logout').expect(204);
    expect((await agent.get('/api/auth/me').expect(200)).body).toEqual({ user: null });
  });

  it('treats forged or missing session tokens as signed out', async () => {
    const anonymous = await request(ctx.app).get('/api/auth/me').expect(200);
    expect(anonymous.body).toEqual({ user: null });
    const forged = await request(ctx.app)
      .get('/api/auth/me')
      .set('Cookie', 'tf_session=not.a.jwt')
      .expect(200);
    expect(forged.body).toEqual({ user: null });
    // Protected routes still reject them outright.
    await request(ctx.app).get('/api/tasks').set('Cookie', 'tf_session=not.a.jwt').expect(401);
  });

  it('rejects malformed JSON with 400 rather than 500', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
  });
});

describe('auth rate limiting', () => {
  const limited = setupTestApp({ AUTH_RATE_LIMIT: '3' });

  it('returns 429 after too many attempts', async () => {
    const attempt = () =>
      request(limited.app)
        .post('/api/auth/login')
        .send({ email: 'x@example.com', password: 'whatever' });

    for (let i = 0; i < 3; i++) expect((await attempt()).status).toBe(401);
    const res = await attempt();
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
