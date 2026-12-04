import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { setupTestApp, signedInAgent } from './helpers.js';

const ctx = setupTestApp();
type Agent = Awaited<ReturnType<typeof signedInAgent>>['agent'];

describe('tasks API', () => {
  it('requires authentication', async () => {
    await request(ctx.app).get('/api/tasks').expect(401);
    await request(ctx.app).post('/api/tasks').send({ title: 'x' }).expect(401);
  });

  it('creates a task with sensible defaults', async () => {
    const { agent } = await signedInAgent(ctx.app);
    const res = await agent.post('/api/tasks').send({ title: '  Write tests  ' });

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/tasks/${res.body.id}`);
    expect(res.body).toMatchObject({
      title: 'Write tests',
      description: '',
      status: 'todo',
      priority: 'medium',
      dueDate: null,
      completedAt: null,
    });
  });

  it('rejects invalid payloads', async () => {
    const { agent } = await signedInAgent(ctx.app);
    const res = await agent
      .post('/api/tasks')
      .send({ title: '', priority: 'urgent', dueDate: '31/12/2026' });
    expect(res.status).toBe(400);
    const paths = res.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['title', 'priority', 'dueDate']));
  });

  it('updates a task and tracks completion time', async () => {
    const { agent } = await signedInAgent(ctx.app);
    const { body: task } = await agent.post('/api/tasks').send({ title: 'Ship it' });

    const done = await agent.patch(`/api/tasks/${task.id}`).send({ status: 'done' }).expect(200);
    expect(done.body.completedAt).not.toBeNull();

    // Editing a done task again must keep the original completion time.
    const renamed = await agent
      .patch(`/api/tasks/${task.id}`)
      .send({ status: 'done', title: 'Shipped' });
    expect(renamed.body.completedAt).toBe(done.body.completedAt);
    expect(renamed.body.title).toBe('Shipped');

    const reopened = await agent.patch(`/api/tasks/${task.id}`).send({ status: 'in_progress' });
    expect(reopened.body.completedAt).toBeNull();
  });

  it('rejects unknown fields and empty updates', async () => {
    const { agent } = await signedInAgent(ctx.app);
    const { body: task } = await agent.post('/api/tasks').send({ title: 'T' });

    await agent.patch(`/api/tasks/${task.id}`).send({}).expect(400);
    await agent.patch(`/api/tasks/${task.id}`).send({ userId: crypto.randomUUID() }).expect(400);
  });

  it('deletes a task', async () => {
    const { agent } = await signedInAgent(ctx.app);
    const { body: task } = await agent.post('/api/tasks').send({ title: 'Temp' });

    await agent.delete(`/api/tasks/${task.id}`).expect(204);
    await agent.get(`/api/tasks/${task.id}`).expect(404);
    await agent.delete(`/api/tasks/${task.id}`).expect(404);
  });

  it("isolates users: you can't read, edit or delete someone else's task", async () => {
    const alice = await signedInAgent(ctx.app, 'Alice');
    const bob = await signedInAgent(ctx.app, 'Bob');
    const { body: task } = await alice.agent.post('/api/tasks').send({ title: "Alice's secret" });

    await bob.agent.get(`/api/tasks/${task.id}`).expect(404);
    await bob.agent.patch(`/api/tasks/${task.id}`).send({ title: 'pwned' }).expect(404);
    await bob.agent.delete(`/api/tasks/${task.id}`).expect(404);

    const bobList = await bob.agent.get('/api/tasks').expect(200);
    expect(bobList.body.total).toBe(0);

    const still = await alice.agent.get(`/api/tasks/${task.id}`).expect(200);
    expect(still.body.title).toBe("Alice's secret");
  });

  it('returns 400 for a malformed id instead of a database error', async () => {
    const { agent } = await signedInAgent(ctx.app);
    await agent.get('/api/tasks/not-a-uuid').expect(400);
  });
});

describe('listing, filtering and stats', () => {
  let agent: Agent;

  beforeAll(async () => {
    ({ agent } = await signedInAgent(ctx.app));
    const seed = [
      { title: 'Plan sprint', priority: 'high', status: 'done' },
      { title: 'Fix login bug', priority: 'high', status: 'in_progress', dueDate: '2000-01-01' },
      {
        title: 'Update docs',
        priority: 'low',
        description: 'README and API reference',
        dueDate: '2999-01-01',
      },
      { title: 'Refactor 100% of the code', priority: 'medium' },
      { title: 'Review PRs', priority: 'medium', status: 'done' },
    ];
    for (const t of seed) await agent.post('/api/tasks').send(t).expect(201);
  });

  it('paginates', async () => {
    const res = await agent.get('/api/tasks?pageSize=2&page=2').expect(200);
    expect(res.body).toMatchObject({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    expect(res.body.data).toHaveLength(2);
  });

  it('filters by status and priority', async () => {
    const done = await agent.get('/api/tasks?status=done').expect(200);
    expect(done.body.data.map((t: { title: string }) => t.title).sort()).toEqual([
      'Plan sprint',
      'Review PRs',
    ]);

    const high = await agent.get('/api/tasks?priority=high&status=in_progress').expect(200);
    expect(high.body.data).toHaveLength(1);
    expect(high.body.data[0].title).toBe('Fix login bug');
  });

  it('searches title and description case-insensitively, treating wildcards literally', async () => {
    const byDescription = await agent.get('/api/tasks?q=readme').expect(200);
    expect(byDescription.body.data.map((t: { title: string }) => t.title)).toEqual(['Update docs']);

    const literalPercent = await agent
      .get(`/api/tasks?q=${encodeURIComponent('100%')}`)
      .expect(200);
    expect(literalPercent.body.total).toBe(1);

    const wildcardOnly = await agent.get(`/api/tasks?q=${encodeURIComponent('%')}`).expect(200);
    expect(wildcardOnly.body.total).toBe(1);
  });

  it('sorts by priority and by due date with undated tasks last', async () => {
    const byPriority = await agent.get('/api/tasks?sort=priority&order=desc').expect(200);
    const priorities = byPriority.body.data.map((t: { priority: string }) => t.priority);
    expect(priorities).toEqual(['high', 'high', 'medium', 'medium', 'low']);

    const byDue = await agent.get('/api/tasks?sort=dueDate&order=asc').expect(200);
    const dates = byDue.body.data.map((t: { dueDate: string | null }) => t.dueDate);
    expect(dates).toEqual(['2000-01-01', '2999-01-01', null, null, null]);
  });

  it('rejects unsupported query parameters values', async () => {
    await agent.get('/api/tasks?sort=password').expect(400);
    await agent.get('/api/tasks?pageSize=1000').expect(400);
  });

  it('computes stats in the database', async () => {
    const res = await agent.get('/api/tasks/stats').expect(200);
    expect(res.body).toEqual({
      total: 5,
      todo: 2,
      inProgress: 1,
      done: 2,
      overdue: 1,
      completionRate: 40,
    });
  });
});

describe('health', () => {
  it('reports database connectivity', async () => {
    const res = await request(ctx.app).get('/api/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', database: ctx.database.driver });
  });

  it('returns JSON 404 for unknown API routes', async () => {
    const res = await request(ctx.app).get('/api/nope').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
