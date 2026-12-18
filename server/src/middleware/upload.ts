import multer from 'multer';
import { envConfig } from '../config/env.js';
import { AppError } from '../utils/jsonParser.js';

export const resumeUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: envConfig.maxResumeUploadBytes,
    files: 1
  },
  fileFilter: (_req, file, callback) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');

    if (!isPdfMime && !isPdfExt) {
      callback(new AppError('Only PDF resume files are accepted.', 400, 'INVALID_FILE_TYPE'));
      return;
    }

    callback(null, true);
  }
});
