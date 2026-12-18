import type { NextFunction, Request, Response } from 'express';
import {
  isFirebaseAdminConfigured,
  verifyFirebaseIdToken,
  type AuthenticatedUser
} from '../auth/firebaseAdmin.js';
import { LocalAuthService } from '../auth/localAuthService.js';
import { envConfig } from '../config/env.js';
import { AppError } from '../utils/jsonParser.js';
import { logger } from '../utils/logger.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export type TokenVerifier = (token: string) => Promise<AuthenticatedUser>;

export function createCompositeTokenVerifier(
  localAuthService?: LocalAuthService
): TokenVerifier {
  return async (token: string): Promise<AuthenticatedUser> => {
    if (
      localAuthService &&
      envConfig.enableLocalAuthFallback &&
      LocalAuthService.isLocalToken(token)
    ) {
      return localAuthService.verifyToken(token);
    }

    if (isFirebaseAdminConfigured()) {
      return verifyFirebaseIdToken(token);
    }

    if (localAuthService && envConfig.enableLocalAuthFallback) {
      return localAuthService.verifyToken(token);
    }

    return verifyFirebaseIdToken(token);
  };
}

export function createAuthMiddleware(verifier: TokenVerifier = verifyFirebaseIdToken) {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken) {
      next(new AppError('Authentication token is missing.', 401, 'UNAUTHORIZED'));
      return;
    }

    try {
      req.user = await verifier(idToken);
      next();
    } catch (error) {
      if (error instanceof AppError) {
        next(error);
        return;
      }
      logger.warn('Session token verification failed.', {
        path: req.path,
        reason: error instanceof Error ? error.message : 'Invalid token'
      });
      next(new AppError('Invalid or expired session token. Please log in again.', 401, 'INVALID_TOKEN'));
    }
  };
}

export const requireAuth = createAuthMiddleware();
