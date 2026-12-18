import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import type { GeminiService } from '../services/geminiService.js';
import { ChatRequestSchema } from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createChatRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post(
    '/',
    validateBody(ChatRequestSchema),
    asyncHandler(async (req, res) => {
      const chatReply = await geminiService.chatAssistant(req.body);
      res.json({ data: chatReply });
    })
  );

  return router;
}
