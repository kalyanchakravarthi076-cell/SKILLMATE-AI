import { Router } from 'express';
import { isFirebaseAdminConfigured } from '../auth/firebaseAdmin.js';
import { envConfig } from '../config/env.js';
import type { WorkspaceRepository } from '../db/workspaceRepository.js';
import type { GeminiService } from '../services/geminiService.js';

export function createHealthRouter(
  geminiService: GeminiService,
  workspaceRepo?: WorkspaceRepository
): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const firebaseAdminConfigured = isFirebaseAdminConfigured();
    res.json({
      status: 'ok',
      service: 'skillmate-ai-api',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      dependencies: {
        geminiConfigured: geminiService.isConfigured(),
        demoAiFallbackActive: geminiService.isDemoFallbackActive(),
        firebaseAdminConfigured,
        storageMode: workspaceRepo?.mode ?? (firebaseAdminConfigured ? 'firestore' : 'local-json'),
        authMode: firebaseAdminConfigured
          ? 'firebase'
          : envConfig.enableLocalAuthFallback
            ? 'local-session'
            : 'firebase'
      }
    });
  });

  return router;
}
