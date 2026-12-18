import { Router, type RequestHandler } from 'express';
import { isFirebaseAdminConfigured } from '../auth/firebaseAdmin.js';
import type { LocalAuthService } from '../auth/localAuthService.js';
import { envConfig } from '../config/env.js';
import { seedDemoWorkspaceIfEmpty } from '../db/demoSeed.js';
import type { WorkspaceRepository } from '../db/workspaceRepository.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import { AuthLoginSchema, AuthRegisterSchema } from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/jsonParser.js';

export function createAuthRouter(params: {
  localAuthService: LocalAuthService;
  workspaceRepo: WorkspaceRepository;
  authMiddleware: RequestHandler;
}): Router {
  const router = Router();
  const { localAuthService, workspaceRepo, authMiddleware } = params;

  const ensureLocalAuthAllowed = () => {
    if (!envConfig.enableLocalAuthFallback) {
      throw new AppError(
        'Local session authentication is disabled. Use Firebase Authentication.',
        403,
        'LOCAL_AUTH_DISABLED'
      );
    }
  };

  router.get('/config', (_req, res) => {
    res.json({
      data: {
        firebaseAdminConfigured: isFirebaseAdminConfigured(),
        localAuthEnabled: envConfig.enableLocalAuthFallback,
        demoLoginEnabled: envConfig.enableLocalAuthFallback,
        storageMode: workspaceRepo.mode
      }
    });
  });

  router.post(
    '/register',
    validateBody(AuthRegisterSchema),
    asyncHandler(async (req, res) => {
      ensureLocalAuthAllowed();
      const { name, email, password } = req.body as {
        name: string;
        email: string;
        password: string;
      };
      const { token, user } = localAuthService.register({ name, email, password });
      const profile = await workspaceRepo.ensureUserProfile({
        uid: user.uid,
        email: user.email ?? email,
        displayName: user.name ?? name
      });
      res.status(201).json({ data: { token, user, profile } });
    })
  );

  router.post(
    '/login',
    validateBody(AuthLoginSchema),
    asyncHandler(async (req, res) => {
      ensureLocalAuthAllowed();
      const { email, password } = req.body as { email: string; password: string };
      const { token, user } = localAuthService.login({ email, password });
      const profile = await workspaceRepo.ensureUserProfile({
        uid: user.uid,
        email: user.email ?? email,
        displayName: user.name ?? 'Student Learner'
      });
      res.json({ data: { token, user, profile } });
    })
  );

  router.post(
    '/demo',
    asyncHandler(async (_req, res) => {
      ensureLocalAuthAllowed();
      const { token, user } = localAuthService.getOrCreateDemoUser();
      await workspaceRepo.ensureUserProfile({
        uid: user.uid,
        email: user.email ?? 'demo@skillmate.ai',
        displayName: user.name ?? 'Aarav (Demo Student)'
      });
      await seedDemoWorkspaceIfEmpty(user.uid, workspaceRepo);
      const profile = await workspaceRepo.getUserProfile(user.uid);
      res.json({ data: { token, user, profile } });
    })
  );

  router.get(
    '/me',
    authMiddleware,
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const user = authReq.user!;
      const profile = await workspaceRepo.ensureUserProfile({
        uid: user.uid,
        email: user.email ?? '',
        displayName: user.name ?? 'Student Learner'
      });
      res.json({ data: { user, profile } });
    })
  );

  return router;
}
