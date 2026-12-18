import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import type { GeminiService } from '../services/geminiService.js';
import { ProjectRecommendationRequestSchema } from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createProjectRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post(
    '/recommend',
    validateBody(ProjectRecommendationRequestSchema),
    asyncHandler(async (req, res) => {
      const projects = await geminiService.recommendProjects(req.body);
      res.json({ data: projects });
    })
  );

  return router;
}
