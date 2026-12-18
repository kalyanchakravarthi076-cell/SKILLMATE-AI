import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { LocalAuthService } from '../auth/localAuthService.js';
import { LocalWorkspaceRepository } from '../db/workspaceRepository.js';
import { GeminiService } from '../services/geminiService.js';

function createTestBackend() {
  const localAuthService = new LocalAuthService({
    persistPath: null,
    secret: 'test-session-secret-0123456789abcdef'
  });
  const workspaceRepository = new LocalWorkspaceRepository(null);
  const geminiService = new GeminiService({
    apiKey: '',
    enableDemoFallback: true
  });

  const app = createApp({
    geminiService,
    workspaceRepository,
    localAuthService
  });

  return { app };
}

describe('Workspace & Local Auth Backend API', () => {
  it('supports student registration, login, and profile updates with XP & readiness tracking', async () => {
    const { app } = createTestBackend();

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Priya Nair',
      email: 'priya@college.edu',
      password: 'password123'
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.token).toMatch(/^local\./);
    expect(regRes.body.data.profile.displayName).toBe('Priya Nair');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'priya@college.edu',
      password: 'password123'
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token as string;
    const auth = { Authorization: `Bearer ${token}` };

    const profileRes = await request(app).patch('/api/workspace/profile').set(auth).send({
      college: 'MRVTC Institute of Technology',
      targetRole: 'AI/ML Intern',
      currentSkills: ['Python', 'SQL']
    });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.college).toBe('MRVTC Institute of Technology');

    // Run local preview job analyzer
    const aiRes = await request(app).post('/api/analyze/job').set(auth).send({
      jobDescription:
        'Position: AI/ML Intern. Basic Python programming, NumPy, Pandas, SQL, and Git.'
    });
    expect(aiRes.status).toBe(200);
    const payload = aiRes.body.data;

    // Save analysis -> awards XP and unlocks First Analysis badge
    const saveRes = await request(app).post('/api/workspace/analyses').set(auth).send({
      payload,
      rawDescription: 'Position: AI/ML Intern. Basic Python programming, NumPy, Pandas, SQL, and Git.',
      isSampleData: false
    });
    expect(saveRes.status).toBe(201);
    const savedAnalysisId = saveRes.body.data.record.id as string;
    const firstItemId = saveRes.body.data.record.checklist[0].id as string;
    expect(saveRes.body.data.xpResult.xpEarned).toBeGreaterThan(0);
    expect(saveRes.body.data.xpResult.newBadges.map((b: { badgeId: string }) => b.badgeId)).toContain(
      'first_analysis'
    );

    // Toggle checklist item -> awards XP once idempotently
    const toggle1 = await request(app)
      .patch(`/api/workspace/analyses/${savedAnalysisId}/checklist`)
      .set(auth)
      .send({ itemId: firstItemId });
    expect(toggle1.status).toBe(200);
    expect(toggle1.body.data.xpResult.xpEarned).toBe(15);

    const toggleOff = await request(app)
      .patch(`/api/workspace/analyses/${savedAnalysisId}/checklist`)
      .set(auth)
      .send({ itemId: firstItemId });
    expect(toggleOff.status).toBe(200);

    const toggle2 = await request(app)
      .patch(`/api/workspace/analyses/${savedAnalysisId}/checklist`)
      .set(auth)
      .send({ itemId: firstItemId });
    expect(toggle2.status).toBe(200);
    expect(toggle2.body.data.xpResult.xpEarned).toBe(0);

    const readinessRes = await request(app).get('/api/workspace/readiness').set(auth);
    expect(readinessRes.status).toBe(200);
    expect(readinessRes.body.data.summary.totalSkillsIdentified).toBeGreaterThan(0);

    const exportRes = await request(app).get('/api/workspace/export').set(auth);
    expect(exportRes.status).toBe(200);
    expect(exportRes.body.data.workspace.analyses).toHaveLength(1);
  });

  it('creates and seeds the instant demo student workspace', async () => {
    const { app } = createTestBackend();
    const demoRes = await request(app).post('/api/auth/demo');
    expect(demoRes.status).toBe(200);
    const token = demoRes.body.data.token as string;

    const wsRes = await request(app)
      .get('/api/workspace')
      .set('Authorization', `Bearer ${token}`);
    expect(wsRes.status).toBe(200);
    expect(wsRes.body.data.analyses).toHaveLength(1);
    expect(wsRes.body.data.roadmaps).toHaveLength(1);
    expect(wsRes.body.data.interviews).toHaveLength(1);
    expect(wsRes.body.data.readiness.preparationIndex).toBeGreaterThan(0);
  });
});
