import { Router } from 'express';
import { z } from 'zod';
import { resumeUploadMiddleware } from '../middleware/upload.js';
import type { GeminiService } from '../services/geminiService.js';
import { extractTextFromPdfBuffer } from '../services/pdfService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/jsonParser.js';

const ResumeMatchFieldsSchema = z.object({
  jobTitle: z.string().trim().min(1, 'Target job title is required.').max(200),
  jobDescription: z
    .string()
    .trim()
    .min(30, 'Please select or enter a valid job description first.')
    .max(25000)
});

export function createResumeRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post(
    '/match',
    resumeUploadMiddleware.single('resume'),
    asyncHandler(async (req, res) => {
      if (!req.file?.buffer) {
        throw new AppError('Please upload a PDF resume file.', 400, 'MISSING_RESUME_FILE');
      }

      const parsedFields = ResumeMatchFieldsSchema.safeParse(req.body);
      if (!parsedFields.success) {
        throw new AppError(
          parsedFields.error.issues[0]?.message || 'Invalid job context supplied.',
          400,
          'VALIDATION_ERROR'
        );
      }

      const { text: resumeText, pageCount } = await extractTextFromPdfBuffer(req.file.buffer);
      const match = await geminiService.matchResumeToJob({
        jobTitle: parsedFields.data.jobTitle,
        jobDescription: parsedFields.data.jobDescription,
        resumeText
      });

      res.json({
        data: {
          ...match,
          fileName: req.file.originalname,
          pageCount
        }
      });
    })
  );

  return router;
}
