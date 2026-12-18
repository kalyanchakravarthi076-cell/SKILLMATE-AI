import { Router } from 'express';
import type { z } from 'zod';
import type { WorkspaceRepository } from '../db/workspaceRepository.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import {
  computeInterviewTrend,
  computeReadinessSummary
} from '../services/readinessService.js';
import { BADGE_CATALOG, getLevelInfo } from '../services/xpService.js';
import type { SavedInterview, WorkspaceSubcollection } from '../types/domain.js';
import {
  ProfileUpdateSchema,
  SaveInterviewRequestSchema,
  SaveJobAnalysisRequestSchema,
  SaveProjectsRequestSchema,
  SaveResumeMatchRequestSchema,
  SaveRoadmapRequestSchema,
  SaveSkillGapRequestSchema,
  ToggleChecklistRequestSchema,
  ToggleRoadmapTaskRequestSchema,
  UpdateProjectProgressRequestSchema
} from '../types/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/jsonParser.js';

const ALLOWED_COLLECTIONS = new Set<WorkspaceSubcollection>([
  'analyses',
  'resumeMatches',
  'roadmaps',
  'interviews',
  'projects',
  'progress'
]);

function requireUserUid(req: AuthenticatedRequest): string {
  const uid = req.user?.uid;
  if (!uid) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }
  return uid;
}

export function createWorkspaceRouter(repo: WorkspaceRepository): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      await repo.ensureUserProfile({
        uid,
        email: authReq.user?.email ?? '',
        displayName: authReq.user?.name ?? 'Student Learner'
      });
      const snapshot = await repo.getWorkspace(uid);
      res.json({ data: snapshot });
    })
  );

  router.patch(
    '/profile',
    validateBody(ProfileUpdateSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      await repo.ensureUserProfile({
        uid,
        email: authReq.user?.email ?? '',
        displayName: authReq.user?.name ?? 'Student Learner'
      });
      const updated = await repo.updateUserProfile(
        uid,
        req.body as z.infer<typeof ProfileUpdateSchema>
      );
      res.json({ data: updated });
    })
  );

  router.get(
    '/readiness',
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const analysisId =
        typeof req.query.analysisId === 'string' ? req.query.analysisId : undefined;
      const workspace = await repo.getWorkspace(uid);
      const targetAnalysis =
        (analysisId
          ? workspace.analyses.find((a) => a.id === analysisId)
          : workspace.analyses[0]) ?? null;

      const summary = computeReadinessSummary({
        analysis: targetAnalysis,
        roadmaps: workspace.roadmaps,
        resumeMatches: workspace.resumeMatches,
        interviews: workspace.interviews,
        projects: workspace.projects
      });

      res.json({
        data: {
          summary,
          interviewTrend: computeInterviewTrend(workspace.interviews),
          levelInfo: getLevelInfo(workspace.profile.xp),
          badges: BADGE_CATALOG.map((badge) => ({
            ...badge,
            unlocked: workspace.profile.unlockedBadges.includes(badge.id)
          }))
        }
      });
    })
  );

  router.get(
    '/export',
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const workspace = await repo.getWorkspace(uid);
      res.json({
        data: {
          exportedAt: new Date().toISOString(),
          service: 'skillmate-ai',
          workspace
        }
      });
    })
  );

  router.post(
    '/analyses',
    validateBody(SaveJobAnalysisRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      await repo.ensureUserProfile({
        uid,
        email: authReq.user?.email ?? '',
        displayName: authReq.user?.name ?? 'Student Learner'
      });
      const body = req.body as z.infer<typeof SaveJobAnalysisRequestSchema>;
      const result = await repo.saveJobAnalysis(uid, body);
      res.status(201).json({ data: result });
    })
  );

  router.patch(
    '/analyses/:analysisId/checklist',
    validateBody(ToggleChecklistRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const analysisId = req.params.analysisId ?? '';
      const { itemId } = req.body as z.infer<typeof ToggleChecklistRequestSchema>;
      const result = await repo.toggleChecklistItem(uid, analysisId, itemId);
      res.json({ data: result });
    })
  );

  router.post(
    '/resume-matches',
    validateBody(SaveResumeMatchRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const body = req.body as z.infer<typeof SaveResumeMatchRequestSchema>;
      const result = await repo.saveResumeMatch(uid, body);
      res.status(201).json({ data: result });
    })
  );

  router.post(
    '/skill-gaps',
    validateBody(SaveSkillGapRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const body = req.body as z.infer<typeof SaveSkillGapRequestSchema>;
      const record = await repo.saveSkillGapSnapshot(uid, body);
      res.status(201).json({ data: record });
    })
  );

  router.post(
    '/roadmaps',
    validateBody(SaveRoadmapRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const body = req.body as z.infer<typeof SaveRoadmapRequestSchema>;
      const result = await repo.saveRoadmap(uid, body);
      res.status(201).json({ data: result });
    })
  );

  router.patch(
    '/roadmaps/:roadmapId/tasks',
    validateBody(ToggleRoadmapTaskRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const roadmapId = req.params.roadmapId ?? '';
      const { taskId } = req.body as z.infer<typeof ToggleRoadmapTaskRequestSchema>;
      const result = await repo.toggleRoadmapTask(uid, roadmapId, taskId);
      res.json({ data: result });
    })
  );

  router.post(
    '/interviews',
    validateBody(SaveInterviewRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const body = req.body as Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>;
      const result = await repo.saveInterview(uid, body);
      res.status(201).json({ data: result });
    })
  );

  router.post(
    '/projects',
    validateBody(SaveProjectsRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const body = req.body as z.infer<typeof SaveProjectsRequestSchema>;
      const records = await repo.saveRecommendedProjects(uid, body);
      res.status(201).json({ data: records });
    })
  );

  router.patch(
    '/projects/:projectId',
    validateBody(UpdateProjectProgressRequestSchema),
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const projectId = req.params.projectId ?? '';
      const body = req.body as z.infer<typeof UpdateProjectProgressRequestSchema>;
      const result = await repo.updateProjectProgress(
        uid,
        projectId,
        body.status,
        body.completedMilestones
      );
      res.json({ data: result });
    })
  );

  router.delete(
    '/:collectionName/:docId',
    asyncHandler(async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const uid = requireUserUid(authReq);
      const collectionName = req.params.collectionName as WorkspaceSubcollection;
      const docId = req.params.docId ?? '';
      if (!ALLOWED_COLLECTIONS.has(collectionName) || !docId) {
        throw new AppError('Invalid workspace resource path.', 400, 'INVALID_RESOURCE');
      }
      await repo.deleteSubdocument(uid, collectionName, docId);
      res.json({ data: { deleted: true, collectionName, id: docId } });
    })
  );

  return router;
}
