import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import type { GeminiService } from '../services/geminiService.js';
import { JobAnalysisRequestSchema } from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createAnalyzeRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post(
    '/job',
    validateBody(JobAnalysisRequestSchema),
    asyncHandler(async (req, res) => {
      const { jobDescription } = req.body as { jobDescription: string };
      const analysis = await geminiService.analyzeJobDescription(jobDescription);
      res.json({ data: analysis });
    })
  );

  return router;
}
