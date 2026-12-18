import admin from 'firebase-admin';
import type { Auth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import { getFirestore } from 'firebase-admin/firestore';
import { envConfig } from '../config/env.js';
import { AppError } from '../utils/jsonParser.js';
import { logger } from '../utils/logger.js';

let initializedApp: admin.app.App | null = null;

function initFirebaseAdmin(): admin.app.App | null {
  if (initializedApp) {
    return initializedApp;
  }

  if (admin.apps.length > 0 && admin.apps[0]) {
    initializedApp = admin.apps[0];
    return initializedApp;
  }

  try {
    if (
      envConfig.firebaseProjectId &&
      envConfig.firebaseClientEmail &&
      envConfig.firebasePrivateKey
    ) {
      initializedApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: envConfig.firebaseProjectId,
          clientEmail: envConfig.firebaseClientEmail,
          privateKey: envConfig.firebasePrivateKey
        }),
        projectId: envConfig.firebaseProjectId
      });
      logger.info('Firebase Admin initialized using service account env variables.');
      return initializedApp;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
      initializedApp = admin.initializeApp(
        envConfig.firebaseProjectId ? { projectId: envConfig.firebaseProjectId } : undefined
      );
      logger.info('Firebase Admin initialized using application default credentials.');
      return initializedApp;
    }

    if (envConfig.firebaseProjectId && process.env.FIREBASE_AUTH_EMULATOR_HOST) {
      initializedApp = admin.initializeApp({ projectId: envConfig.firebaseProjectId });
      logger.info('Firebase Admin initialized for local emulator.');
      return initializedApp;
    }

    logger.warn(
      'Firebase Admin credentials are not configured yet. Protected API routes will reject tokens until configured.'
    );
    return null;
  } catch (error) {
    logger.error('Failed to initialize Firebase Admin SDK.', {
      error: error instanceof Error ? error.message : 'Unknown initialization error'
    });
    return null;
  }
}

export function isFirebaseAdminConfigured(): boolean {
  return initFirebaseAdmin() !== null;
}

export function getFirebaseAuth(): Auth {
  const app = initFirebaseAdmin();
  if (!app) {
    throw new AppError(
      'Firebase Admin is not configured on the server. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY or GOOGLE_APPLICATION_CREDENTIALS.',
      503,
      'FIREBASE_ADMIN_UNCONFIGURED'
    );
  }
  return admin.auth(app);
}

export function getAdminFirestore(): Firestore {
  const app = initFirebaseAdmin();
  if (!app) {
    throw new AppError(
      'Firebase Admin Firestore is not configured on the server.',
      503,
      'FIREBASE_ADMIN_UNCONFIGURED'
    );
  }
  return envConfig.firestoreDatabaseId && envConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, envConfig.firestoreDatabaseId)
    : getFirestore(app);
}

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  name?: string;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<AuthenticatedUser> {
  const auth = getFirebaseAuth();
  const decoded = await auth.verifyIdToken(idToken, true);
  return {
    uid: decoded.uid,
    email: decoded.email,
    name: typeof decoded.name === 'string' ? decoded.name : undefined
  };
}
