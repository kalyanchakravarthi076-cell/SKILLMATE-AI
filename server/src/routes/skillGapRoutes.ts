import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import type { GeminiService } from '../services/geminiService.js';
import { SkillGapRequestSchema } from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createSkillGapRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post(
    '/analyze',
    validateBody(SkillGapRequestSchema),
    asyncHandler(async (req, res) => {
      const result = await geminiService.analyzeSkillGap(req.body);
      res.json({ data: result });
    })
  );

  return router;
}
