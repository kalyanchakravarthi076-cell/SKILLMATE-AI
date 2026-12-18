import type { NextFunction, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { createAuthMiddleware, type AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../utils/jsonParser.js';

describe('authMiddleware', () => {
  it('rejects requests without an Authorization header', async () => {
    const middleware = createAuthMiddleware(vi.fn());
    const req = { headers: {}, path: '/api/analyze/job' } as AuthenticatedRequest;
    const next = vi.fn() as unknown as NextFunction;

    await middleware(req, {} as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).statusCode).toBe(401);
  });

  it('rejects requests with an invalid token', async () => {
    const verifier = vi.fn().mockRejectedValue(new Error('Token expired'));
    const middleware = createAuthMiddleware(verifier);
    const req = {
      headers: { authorization: 'Bearer bad-token' },
      path: '/api/analyze/job'
    } as AuthenticatedRequest;
    const next = vi.fn() as unknown as NextFunction;

    await middleware(req, {} as Response, next);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).statusCode).toBe(401);
    expect((err as AppError).code).toBe('INVALID_TOKEN');
  });

  it('attaches verified user on valid Bearer token', async () => {
    const verifier = vi.fn().mockResolvedValue({
      uid: 'user-123',
      email: 'student@example.edu'
    });
    const middleware = createAuthMiddleware(verifier);
    const req = {
      headers: { authorization: 'Bearer valid-token' },
      path: '/api/analyze/job'
    } as AuthenticatedRequest;
    const next = vi.fn() as unknown as NextFunction;

    await middleware(req, {} as Response, next);
    expect(req.user).toEqual({ uid: 'user-123', email: 'student@example.edu' });
    expect(next).toHaveBeenCalledWith();
  });
});
