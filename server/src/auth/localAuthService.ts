import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { envConfig } from '../config/env.js';
import { AppError } from '../utils/jsonParser.js';
import type { AuthenticatedUser } from './firebaseAdmin.js';

interface LocalCredentialRecord {
  uid: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface LocalAuthDb {
  accounts: Record<string, LocalCredentialRecord>;
}

const TOKEN_PREFIX = 'local.';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPasswordHash(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Signed HMAC-SHA256 local session manager for development / preview when
 * Firebase Authentication is not configured in .env.
 */
export class LocalAuthService {
  private readonly persistPath: string | null;
  private readonly secret: string;
  private store: LocalAuthDb;

  constructor(options?: { persistPath?: string | null; secret?: string }) {
    this.persistPath =
      options && 'persistPath' in options
        ? options.persistPath ?? null
        : envConfig.localAuthPath;
    this.secret = options?.secret ?? envConfig.sessionSecret;
    this.store = this.loadStore();
  }

  private loadStore(): LocalAuthDb {
    if (!this.persistPath) return { accounts: {} };
    try {
      if (fs.existsSync(this.persistPath)) {
        const raw = fs.readFileSync(this.persistPath, 'utf8');
        const parsed = JSON.parse(raw) as LocalAuthDb;
        if (parsed && typeof parsed === 'object' && parsed.accounts) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh store
    }
    return { accounts: {} };
  }

  private flush(): void {
    if (!this.persistPath) return;
    fs.mkdirSync(path.dirname(this.persistPath), { recursive: true });
    const tmp = `${this.persistPath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.store, null, 2), 'utf8');
    fs.renameSync(tmp, this.persistPath);
  }

  private signToken(user: AuthenticatedUser): string {
    const payload = Buffer.from(
      JSON.stringify({
        uid: user.uid,
        email: user.email,
        name: user.name,
        exp: Date.now() + TOKEN_TTL_MS
      }),
      'utf8'
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.secret)
      .update(payload)
      .digest('base64url');
    return `${TOKEN_PREFIX}${payload}.${sig}`;
  }

  public static isLocalToken(token: string): boolean {
    return token.startsWith(TOKEN_PREFIX);
  }

  public verifyToken(token: string): AuthenticatedUser {
    if (!token.startsWith(TOKEN_PREFIX)) {
      throw new AppError('Invalid local session token format.', 401, 'INVALID_TOKEN');
    }
    const raw = token.slice(TOKEN_PREFIX.length);
    const parts = raw.split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new AppError('Malformed local session token.', 401, 'INVALID_TOKEN');
    }
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.secret)
      .update(payloadB64)
      .digest('base64url');

    const sigBuf = Buffer.from(sigB64);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      throw new AppError('Invalid local session signature.', 401, 'INVALID_TOKEN');
    }

    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { uid?: string; email?: string; name?: string; exp?: number };

    if (!decoded.uid || !decoded.exp || Date.now() > decoded.exp) {
      throw new AppError('Session expired. Please sign in again.', 401, 'TOKEN_EXPIRED');
    }

    return {
      uid: decoded.uid,
      email: decoded.email,
      name: decoded.name
    };
  }

  public register(params: {
    name: string;
    email: string;
    password: string;
  }): { token: string; user: AuthenticatedUser } {
    const emailKey = params.email.trim().toLowerCase();
    if (this.store.accounts[emailKey]) {
      throw new AppError(
        'An account with this email already exists. Please sign in.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const record: LocalCredentialRecord = {
      uid: `local-${crypto.randomUUID()}`,
      email: emailKey,
      displayName: params.name.trim(),
      passwordSalt: salt,
      passwordHash: hashPassword(params.password, salt),
      createdAt: new Date().toISOString()
    };

    this.store.accounts[emailKey] = record;
    this.flush();

    const user: AuthenticatedUser = {
      uid: record.uid,
      email: record.email,
      name: record.displayName
    };
    return { token: this.signToken(user), user };
  }

  public login(params: {
    email: string;
    password: string;
  }): { token: string; user: AuthenticatedUser } {
    const emailKey = params.email.trim().toLowerCase();
    const record = this.store.accounts[emailKey];
    if (!record || !verifyPasswordHash(params.password, record.passwordSalt, record.passwordHash)) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const user: AuthenticatedUser = {
      uid: record.uid,
      email: record.email,
      name: record.displayName
    };
    return { token: this.signToken(user), user };
  }

  public getOrCreateDemoUser(): {
    token: string;
    user: AuthenticatedUser;
    isNewDemoAccount: boolean;
  } {
    const emailKey = 'demo@skillmate.ai';
    const existing = this.store.accounts[emailKey];
    if (existing) {
      const user: AuthenticatedUser = {
        uid: existing.uid,
        email: existing.email,
        name: existing.displayName
      };
      return { token: this.signToken(user), user, isNewDemoAccount: false };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const record: LocalCredentialRecord = {
      uid: 'demo-student-skillmate',
      email: emailKey,
      displayName: 'Aarav (Demo Student)',
      passwordSalt: salt,
      passwordHash: hashPassword(crypto.randomBytes(16).toString('hex'), salt),
      createdAt: new Date().toISOString()
    };
    this.store.accounts[emailKey] = record;
    this.flush();

    const user: AuthenticatedUser = {
      uid: record.uid,
      email: record.email,
      name: record.displayName
    };
    return { token: this.signToken(user), user, isNewDemoAccount: true };
  }
}
