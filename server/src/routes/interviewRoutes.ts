import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import type { GeminiService } from '../services/geminiService.js';
import {
  InterviewEvaluateRequestSchema,
  InterviewQuestionRequestSchema
} from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createInterviewRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post(
    '/question',
    validateBody(InterviewQuestionRequestSchema),
    asyncHandler(async (req, res) => {
      const question = await geminiService.generateInterviewQuestion(req.body);
      res.json({ data: question });
    })
  );

  router.post(
    '/evaluate',
    validateBody(InterviewEvaluateRequestSchema),
    asyncHandler(async (req, res) => {
      const evaluation = await geminiService.evaluateInterviewAnswer(req.body);
      res.json({ data: evaluation });
    })
  );

  return router;
}
