import crypto from 'node:crypto';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { LocalAuthService } from './auth/localAuthService.js';
import { envConfig } from './config/env.js';
import {
  createDefaultWorkspaceRepository,
  type WorkspaceRepository
} from './db/workspaceRepository.js';
import {
  createAuthMiddleware,
  createCompositeTokenVerifier,
  type TokenVerifier
} from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { aiRateLimiter, generalRateLimiter } from './middleware/rateLimiter.js';
import { createAnalyzeRouter } from './routes/analyzeRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createChatRouter } from './routes/chatRoutes.js';
import { createHealthRouter } from './routes/healthRoutes.js';
import { createInterviewRouter } from './routes/interviewRoutes.js';
import { createProjectRouter } from './routes/projectRoutes.js';
import { createResumeRouter } from './routes/resumeRoutes.js';
import { createRoadmapRouter } from './routes/roadmapRoutes.js';
import { createSkillGapRouter } from './routes/skillGapRoutes.js';
import { createWorkspaceRouter } from './routes/workspaceRoutes.js';
import { defaultGeminiService, type GeminiService } from './services/geminiService.js';
import { AppError } from './utils/jsonParser.js';
import { logger } from './utils/logger.js';

export interface CreateAppOptions {
  geminiService?: GeminiService;
  tokenVerifier?: TokenVerifier;
  workspaceRepository?: WorkspaceRepository;
  localAuthService?: LocalAuthService;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const geminiService = options.geminiService ?? defaultGeminiService;
  const workspaceRepository =
    options.workspaceRepository ?? createDefaultWorkspaceRepository();
  const localAuthService =
    options.localAuthService ?? new LocalAuthService();
  const tokenVerifier =
    options.tokenVerifier ?? createCompositeTokenVerifier(localAuthService);
  const authMiddleware = createAuthMiddleware(tokenVerifier);

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || envConfig.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError('Origin not allowed by CORS policy.', 403, 'CORS_FORBIDDEN'));
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      credentials: true
    })
  );

  // Request correlation ID + non-sensitive timing telemetry
  app.use((req, res, next) => {
    const requestId =
      typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id']
        ? req.headers['x-request-id']
        : crypto.randomUUID();
    res.setHeader('X-Request-Id', requestId);
    const startMs = Date.now();
    res.on('finish', () => {
      if (req.path.startsWith('/api') && req.path !== '/api/health') {
        logger.info('API request completed', {
          requestId,
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Date.now() - startMs
        });
      }
    });
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', generalRateLimiter);

  // Public health & auth configuration / session endpoints
  app.use('/api', createHealthRouter(geminiService, workspaceRepository));
  app.use(
    '/api/auth',
    createAuthRouter({
      localAuthService,
      workspaceRepo: workspaceRepository,
      authMiddleware
    })
  );

  // Protected workspace persistence, readiness, XP & export API
  app.use('/api/workspace', authMiddleware, createWorkspaceRouter(workspaceRepository));

  // Protected AI endpoints (Firebase or local session token + stricter AI rate limit)
  app.use('/api/analyze', authMiddleware, aiRateLimiter, createAnalyzeRouter(geminiService));
  app.use('/api/resume', authMiddleware, aiRateLimiter, createResumeRouter(geminiService));
  app.use('/api/skill-gap', authMiddleware, aiRateLimiter, createSkillGapRouter(geminiService));
  app.use('/api/roadmap', authMiddleware, aiRateLimiter, createRoadmapRouter(geminiService));
  app.use('/api/interview', authMiddleware, aiRateLimiter, createInterviewRouter(geminiService));
  app.use('/api/projects', authMiddleware, aiRateLimiter, createProjectRouter(geminiService));
  app.use('/api/chat', authMiddleware, aiRateLimiter, createChatRouter(geminiService));

  app.use('/api/*', (_req, _res, next) => {
    next(new AppError('API endpoint not found.', 404, 'NOT_FOUND'));
  });

  app.use(errorHandler);
  return app;
}
