import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import type { GeminiService } from '../services/geminiService.js';
import { RoadmapRequestSchema } from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createRoadmapRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post(
    '/generate',
    validateBody(RoadmapRequestSchema),
    asyncHandler(async (req, res) => {
      const roadmap = await geminiService.generateLearningRoadmap(req.body);
      res.json({ data: roadmap });
    })
  );

  return router;
}
