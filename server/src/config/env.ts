import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');
const localEnvPath = path.resolve(__dirname, '../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config({ path: localEnvPath, override: false });

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

function resolveSessionSecret(dataDir: string, nodeEnv: string): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) {
    return configured;
  }
  if (nodeEnv === 'production' || nodeEnv === 'test') {
    return crypto.randomBytes(32).toString('hex');
  }
  const secretFile = path.join(dataDir, '.session-secret');
  try {
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    fs.mkdirSync(dataDir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  corsOrigins: string[];
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  maxResumeUploadBytes: number;
  geminiApiKey: string;
  geminiModel: string;
  geminiFallbackModels: string[];
  firebaseProjectId: string;
  firebaseClientEmail: string;
  firebasePrivateKey: string;
  firestoreDatabaseId: string;
  localDataDir: string;
  localDbPath: string;
  localAuthPath: string;
  sessionSecret: string;
  enableLocalAuthFallback: boolean;
  enableLocalAiFallback: boolean;
}

export function loadConfig(): ServerConfig {
  const corsRaw = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const corsOrigins = corsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
  const fallbackCandidates = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  const geminiFallbackModels = Array.from(
    new Set([primaryModel, ...fallbackCandidates])
  );

  const maxUploadMb = parsePositiveInt(process.env.MAX_RESUME_UPLOAD_MB, 5);
  const localDataDir = process.env.LOCAL_DATA_DIR?.trim() || path.resolve(__dirname, '../../data');

  return {
    port: parsePositiveInt(process.env.PORT, 8080),
    nodeEnv,
    corsOrigins,
    rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
    rateLimitMaxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 30),
    maxResumeUploadBytes: maxUploadMb * 1024 * 1024,
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
    geminiModel: primaryModel,
    geminiFallbackModels,
    firebaseProjectId:
      process.env.FIREBASE_PROJECT_ID?.trim() ||
      process.env.GCLOUD_PROJECT?.trim() ||
      '',
    firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim() || '',
    firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n'),
    firestoreDatabaseId: process.env.FIRESTORE_DATABASE_ID?.trim() || '(default)',
    localDataDir,
    localDbPath: path.join(localDataDir, 'skillmate-db.json'),
    localAuthPath: path.join(localDataDir, 'skillmate-auth.json'),
    sessionSecret: resolveSessionSecret(localDataDir, nodeEnv),
    enableLocalAuthFallback:
      process.env.ENABLE_LOCAL_AUTH_FALLBACK !== undefined
        ? process.env.ENABLE_LOCAL_AUTH_FALLBACK === 'true'
        : nodeEnv !== 'production',
    enableLocalAiFallback:
      process.env.ENABLE_LOCAL_AI_FALLBACK !== undefined
        ? process.env.ENABLE_LOCAL_AI_FALLBACK === 'true'
        : nodeEnv === 'development'
  };
}

export const envConfig = loadConfig();
