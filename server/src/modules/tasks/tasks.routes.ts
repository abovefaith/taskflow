import { Router } from 'express';
import { currentUserId } from '../../middleware/auth.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdSchema,
  updateTaskSchema,
} from './tasks.schemas.js';
import type { TaskService } from './tasks.service.js';

export function tasksRouter(taskService: TaskService) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await taskService.list(currentUserId(req), listTasksQuerySchema.parse(req.query)));
  });

  // Registered before "/:id" so "stats" isn't treated as an id.
  router.get('/stats', async (req, res) => {
    res.json(await taskService.stats(currentUserId(req)));
  });

  router.post('/', async (req, res) => {
    const task = await taskService.create(currentUserId(req), createTaskSchema.parse(req.body));
    res.status(201).location(`${req.baseUrl}/${task.id}`).json(task);
  });

  router.get('/:id', async (req, res) => {
    const { id } = taskIdSchema.parse(req.params);
    res.json(await taskService.get(currentUserId(req), id));
  });

  router.patch('/:id', async (req, res) => {
    const { id } = taskIdSchema.parse(req.params);
    res.json(await taskService.update(currentUserId(req), id, updateTaskSchema.parse(req.body)));
  });

  router.delete('/:id', async (req, res) => {
    const { id } = taskIdSchema.parse(req.params);
    await taskService.remove(currentUserId(req), id);
    res.status(204).end();
  });

  return router;
}
