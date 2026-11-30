import type { FastifyInstance } from 'fastify';
import {
  createSkillHandler,
  getSkillHandler,
  listSkillsHandler,
  listSkillVersionsHandler,
  patchSkillHandler,
  publishSkillHandler,
} from '../../controllers/skills-controller.js';
import { statusHandler } from '../../controllers/health-controller.js';
import { requireProtected } from '../../middleware/auth.js';

export async function registerV1Routes(app: FastifyInstance): Promise<void> {
  app.get('/api/v1/status', statusHandler);

  app.get('/api/v1/skills', listSkillsHandler);
  app.get('/api/v1/skills/:id', getSkillHandler);
  app.get('/api/v1/skills/:id/versions', listSkillVersionsHandler);

  app.post('/api/v1/skills', { preHandler: requireProtected }, createSkillHandler);
  app.patch('/api/v1/skills/:id', { preHandler: requireProtected }, patchSkillHandler);
  app.post('/api/v1/skills/:id/publish', { preHandler: requireProtected }, publishSkillHandler);
}
