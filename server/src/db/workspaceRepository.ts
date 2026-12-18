import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';
import { getAdminFirestore, isFirebaseAdminConfigured } from '../auth/firebaseAdmin.js';
import { envConfig } from '../config/env.js';
import { computeReadinessSummary } from '../services/readinessService.js';
import {
  applyXpAction,
  computeNextStreak,
  evaluateNewlyUnlockedBadges,
  getLevelInfo,
  todayDateKey,
  type XpActionType
} from '../services/xpService.js';
import type {
  AchievementRecord,
  RecommendedProject,
  SavedInterview,
  SavedJobAnalysis,
  SavedProgressSnapshot,
  SavedProjectPlan,
  SavedResumeMatch,
  SavedRoadmap,
  UserProfile,
  WorkspaceSnapshot,
  WorkspaceSubcollection
} from '../types/domain.js';
import type {
  JobAnalysisResult,
  ProfileUpdateSchema,
  ResumeMatchResult,
  RoadmapResult,
  SkillGapResult
} from '../types/schemas.js';
import { AppError } from '../utils/jsonParser.js';

export interface XpGrantResult {
  updatedProfile: UserProfile;
  xpEarned: number;
  newBadges: AchievementRecord[];
}

export interface WorkspaceStats {
  analysesCount: number;
  completedChecklistCount: number;
  roadmapsCount: number;
  interviewsCount: number;
  completedProjectsCount: number;
}

export interface WorkspaceRepository {
  readonly mode: 'firestore' | 'local-json' | 'memory';
  ensureUserProfile(params: {
    uid: string;
    email: string;
    displayName: string;
  }): Promise<UserProfile>;
  getUserProfile(uid: string): Promise<UserProfile | null>;
  updateUserProfile(
    uid: string,
    updates: z.infer<typeof ProfileUpdateSchema>
  ): Promise<UserProfile>;
  getWorkspace(uid: string): Promise<WorkspaceSnapshot>;
  saveJobAnalysis(
    uid: string,
    params: { payload: JobAnalysisResult; rawDescription: string; isSampleData: boolean }
  ): Promise<{ record: SavedJobAnalysis; xpResult: XpGrantResult }>;
  toggleChecklistItem(
    uid: string,
    analysisId: string,
    itemId: string
  ): Promise<{ analysis: SavedJobAnalysis; xpResult?: XpGrantResult }>;
  saveResumeMatch(
    uid: string,
    params: {
      analysisId: string;
      jobTitle: string;
      result: ResumeMatchResult & { fileName: string; pageCount?: number };
    }
  ): Promise<{ record: SavedResumeMatch; xpResult: XpGrantResult }>;
  saveSkillGapSnapshot(
    uid: string,
    params: { analysisId: string; jobTitle: string; skillGap: SkillGapResult }
  ): Promise<SavedProgressSnapshot>;
  saveRoadmap(
    uid: string,
    params: { analysisId: string; jobTitle: string; payload: RoadmapResult }
  ): Promise<{ record: SavedRoadmap; xpResult: XpGrantResult }>;
  toggleRoadmapTask(
    uid: string,
    roadmapId: string,
    taskId: string
  ): Promise<{ roadmap: SavedRoadmap; xpResult?: XpGrantResult }>;
  saveInterview(
    uid: string,
    input: Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>
  ): Promise<{ record: SavedInterview; xpResult: XpGrantResult }>;
  saveRecommendedProjects(
    uid: string,
    params: { analysisId: string; jobTitle: string; projects: RecommendedProject[] }
  ): Promise<SavedProjectPlan[]>;
  updateProjectProgress(
    uid: string,
    projectId: string,
    status: SavedProjectPlan['status'],
    completedMilestones: string[]
  ): Promise<{ project: SavedProjectPlan; xpResult?: XpGrantResult }>;
  deleteSubdocument(
    uid: string,
    subcollection: WorkspaceSubcollection,
    docId: string
  ): Promise<void>;
}

function createInitialProfile(params: {
  uid: string;
  email: string;
  displayName: string;
}): UserProfile {
  const now = new Date().toISOString();
  return {
    uid: params.uid,
    displayName: params.displayName || 'Student Learner',
    email: params.email,
    college: '',
    degree: '',
    graduationYear: '',
    targetRole: '',
    currentSkills: [],
    partialSkills: [],
    experienceLevel: 'beginner',
    xp: 0,
    level: 1,
    streakDays: 1,
    lastActiveDate: todayDateKey(),
    unlockedBadges: [],
    awardedActions: [],
    createdAt: now,
    updatedAt: now
  };
}

function computeXpTransition(params: {
  profile: UserProfile;
  actionKey: string;
  actionType: XpActionType;
  stats: WorkspaceStats;
}): {
  updatedProfile: UserProfile;
  xpEarned: number;
  newBadges: AchievementRecord[];
} {
  const now = new Date().toISOString();
  const streakDays = computeNextStreak(
    params.profile.lastActiveDate,
    params.profile.streakDays ?? 1
  );
  const xpOutcome = applyXpAction({
    currentXp: params.profile.xp ?? 0,
    awardedActions: params.profile.awardedActions ?? [],
    actionKey: params.actionKey,
    actionType: params.actionType
  });

  const newlyUnlocked = evaluateNewlyUnlockedBadges({
    unlockedBadges: params.profile.unlockedBadges ?? [],
    analysesCount: params.stats.analysesCount,
    completedChecklistCount: params.stats.completedChecklistCount,
    roadmapsCount: params.stats.roadmapsCount,
    interviewsCount: params.stats.interviewsCount,
    completedProjectsCount: params.stats.completedProjectsCount,
    streakDays
  });

  let totalXp = xpOutcome.newXp;
  const newBadges: AchievementRecord[] = newlyUnlocked.map((badge) => {
    totalXp += badge.xpBonus;
    return {
      id: badge.id,
      userId: params.profile.uid,
      badgeId: badge.id,
      badgeName: badge.name,
      description: badge.description,
      xpBonus: badge.xpBonus,
      unlockedAt: now,
      createdAt: now
    };
  });

  const { level } = getLevelInfo(totalXp);
  const unlockedBadges = Array.from(
    new Set([
      ...(params.profile.unlockedBadges ?? []),
      ...newlyUnlocked.map((b) => b.id)
    ])
  );

  const updatedProfile: UserProfile = {
    ...params.profile,
    xp: totalXp,
    level,
    streakDays,
    lastActiveDate: todayDateKey(),
    unlockedBadges,
    awardedActions: xpOutcome.awardedActions,
    updatedAt: now
  };

  const xpEarned =
    xpOutcome.xpDelta + newBadges.reduce((sum, b) => sum + b.xpBonus, 0);

  return { updatedProfile, xpEarned, newBadges };
}

interface LocalUserBucket {
  profile: UserProfile;
  analyses: SavedJobAnalysis[];
  resumeMatches: SavedResumeMatch[];
  roadmaps: SavedRoadmap[];
  interviews: SavedInterview[];
  projects: SavedProjectPlan[];
  progress: SavedProgressSnapshot[];
  achievements: AchievementRecord[];
}

interface LocalDbSchema {
  users: Record<string, LocalUserBucket>;
}

/**
 * Local JSON-backed (or in-memory for tests) WorkspaceRepository.
 * Mirrors Firestore subcollection semantics and idempotent XP/badge awarding.
 */
export class LocalWorkspaceRepository implements WorkspaceRepository {
  public readonly mode: 'local-json' | 'memory';
  private readonly persistPath: string | null;
  private state: LocalDbSchema;

  constructor(persistPath: string | null = envConfig.localDbPath) {
    this.persistPath = persistPath;
    this.mode = persistPath ? 'local-json' : 'memory';
    this.state = this.loadState();
  }

  private loadState(): LocalDbSchema {
    if (!this.persistPath) return { users: {} };
    try {
      if (fs.existsSync(this.persistPath)) {
        const raw = fs.readFileSync(this.persistPath, 'utf8');
        const parsed = JSON.parse(raw) as LocalDbSchema;
        if (parsed && typeof parsed === 'object' && parsed.users) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh empty store on unreadable file
    }
    return { users: {} };
  }

  private flush(): void {
    if (!this.persistPath) return;
    const dir = path.dirname(this.persistPath);
    fs.mkdirSync(dir, { recursive: true });
    const tempPath = `${this.persistPath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tempPath, this.persistPath);
  }

  private getOrCreateBucket(uid: string, defaults?: { email?: string; displayName?: string }): LocalUserBucket {
    const existing = this.state.users[uid];
    if (existing) return existing;
    const bucket: LocalUserBucket = {
      profile: createInitialProfile({
        uid,
        email: defaults?.email ?? `${uid}@local.skillmate`,
        displayName: defaults?.displayName ?? 'Student Learner'
      }),
      analyses: [],
      resumeMatches: [],
      roadmaps: [],
      interviews: [],
      projects: [],
      progress: [],
      achievements: []
    };
    this.state.users[uid] = bucket;
    this.flush();
    return bucket;
  }

  private computeStats(bucket: LocalUserBucket): WorkspaceStats {
    return {
      analysesCount: bucket.analyses.length,
      completedChecklistCount: bucket.analyses.reduce(
        (sum, a) => sum + a.checklist.filter((c) => c.completed).length,
        0
      ),
      roadmapsCount: bucket.roadmaps.length,
      interviewsCount: bucket.interviews.length,
      completedProjectsCount: bucket.projects.filter((p) => p.status === 'completed').length
    };
  }

  private awardXp(
    bucket: LocalUserBucket,
    actionKey: string,
    actionType: XpActionType
  ): XpGrantResult {
    const transition = computeXpTransition({
      profile: bucket.profile,
      actionKey,
      actionType,
      stats: this.computeStats(bucket)
    });
    bucket.profile = transition.updatedProfile;
    if (transition.newBadges.length > 0) {
      bucket.achievements = [...transition.newBadges, ...bucket.achievements];
    }
    return transition;
  }

  public async ensureUserProfile(params: {
    uid: string;
    email: string;
    displayName: string;
  }): Promise<UserProfile> {
    const existing = this.state.users[params.uid];
    if (existing) {
      const today = todayDateKey();
      if (existing.profile.lastActiveDate !== today) {
        existing.profile = {
          ...existing.profile,
          streakDays: computeNextStreak(
            existing.profile.lastActiveDate,
            existing.profile.streakDays
          ),
          lastActiveDate: today,
          updatedAt: new Date().toISOString()
        };
        this.flush();
      }
      return existing.profile;
    }

    const bucket = this.getOrCreateBucket(params.uid, {
      email: params.email,
      displayName: params.displayName
    });
    return bucket.profile;
  }

  public async getUserProfile(uid: string): Promise<UserProfile | null> {
    return this.state.users[uid]?.profile ?? null;
  }

  public async updateUserProfile(
    uid: string,
    updates: z.infer<typeof ProfileUpdateSchema>
  ): Promise<UserProfile> {
    const bucket = this.getOrCreateBucket(uid);
    bucket.profile = {
      ...bucket.profile,
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.flush();
    return bucket.profile;
  }

  public async getWorkspace(uid: string): Promise<WorkspaceSnapshot> {
    const bucket = this.getOrCreateBucket(uid);
    const analyses = [...bucket.analyses].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const resumeMatches = [...bucket.resumeMatches].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const roadmaps = [...bucket.roadmaps].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const interviews = [...bucket.interviews].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const projects = [...bucket.projects].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const progressSnapshots = [...bucket.progress].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const achievements = [...bucket.achievements].sort((a, b) =>
      b.unlockedAt.localeCompare(a.unlockedAt)
    );

    const readiness = computeReadinessSummary({
      analysis: analyses[0] ?? null,
      roadmaps,
      resumeMatches,
      interviews,
      projects
    });

    return {
      profile: bucket.profile,
      analyses,
      resumeMatches,
      roadmaps,
      interviews,
      projects,
      progressSnapshots,
      achievements,
      readiness
    };
  }

  public async saveJobAnalysis(
    uid: string,
    params: { payload: JobAnalysisResult; rawDescription: string; isSampleData: boolean }
  ): Promise<{ record: SavedJobAnalysis; xpResult: XpGrantResult }> {
    const bucket = this.getOrCreateBucket(uid);
    const now = new Date().toISOString();
    const record: SavedJobAnalysis = {
      ...params.payload,
      id: crypto.randomUUID(),
      userId: uid,
      rawDescription: params.rawDescription,
      isSampleData: params.isSampleData,
      createdAt: now,
      updatedAt: now
    };
    bucket.analyses.unshift(record);
    const xpResult = this.awardXp(bucket, `analysis:${record.id}`, 'first_analysis');
    this.flush();
    return { record, xpResult };
  }

  public async toggleChecklistItem(
    uid: string,
    analysisId: string,
    itemId: string
  ): Promise<{ analysis: SavedJobAnalysis; xpResult?: XpGrantResult }> {
    const bucket = this.getOrCreateBucket(uid);
    const target = bucket.analyses.find((a) => a.id === analysisId);
    if (!target) {
      throw new AppError('Job analysis record not found.', 404, 'ANALYSIS_NOT_FOUND');
    }

    let found = false;
    let becameCompleted = false;
    target.checklist = target.checklist.map((item) => {
      if (item.id !== itemId) return item;
      found = true;
      becameCompleted = !item.completed;
      return { ...item, completed: !item.completed };
    });

    if (!found) {
      throw new AppError('Checklist item not found.', 404, 'CHECKLIST_ITEM_NOT_FOUND');
    }

    target.updatedAt = new Date().toISOString();
    const xpResult = becameCompleted
      ? this.awardXp(bucket, `checklist:${analysisId}:${itemId}`, 'checklist_task')
      : undefined;
    this.flush();
    return { analysis: target, xpResult };
  }

  public async saveResumeMatch(
    uid: string,
    params: {
      analysisId: string;
      jobTitle: string;
      result: ResumeMatchResult & { fileName: string; pageCount?: number };
    }
  ): Promise<{ record: SavedResumeMatch; xpResult: XpGrantResult }> {
    const bucket = this.getOrCreateBucket(uid);
    const record: SavedResumeMatch = {
      ...params.result,
      id: crypto.randomUUID(),
      userId: uid,
      analysisId: params.analysisId,
      jobTitle: params.jobTitle,
      createdAt: new Date().toISOString()
    };
    bucket.resumeMatches.unshift(record);
    const xpResult = this.awardXp(bucket, `resume:${record.id}`, 'resume_match');
    this.flush();
    return { record, xpResult };
  }

  public async saveSkillGapSnapshot(
    uid: string,
    params: { analysisId: string; jobTitle: string; skillGap: SkillGapResult }
  ): Promise<SavedProgressSnapshot> {
    const bucket = this.getOrCreateBucket(uid);
    const record: SavedProgressSnapshot = {
      id: crypto.randomUUID(),
      userId: uid,
      analysisId: params.analysisId,
      jobTitle: params.jobTitle,
      type: 'skill_gap',
      skillGap: params.skillGap,
      readinessScore: Math.round(params.skillGap.coveragePercent),
      createdAt: new Date().toISOString()
    };
    bucket.progress.unshift(record);
    this.flush();
    return record;
  }

  public async saveRoadmap(
    uid: string,
    params: { analysisId: string; jobTitle: string; payload: RoadmapResult }
  ): Promise<{ record: SavedRoadmap; xpResult: XpGrantResult }> {
    const bucket = this.getOrCreateBucket(uid);
    const now = new Date().toISOString();
    const record: SavedRoadmap = {
      ...params.payload,
      id: crypto.randomUUID(),
      userId: uid,
      analysisId: params.analysisId,
      jobTitle: params.jobTitle,
      createdAt: now,
      updatedAt: now
    };
    bucket.roadmaps.unshift(record);
    const xpResult = this.awardXp(bucket, `roadmap_create:${record.id}`, 'roadmap_task');
    this.flush();
    return { record, xpResult };
  }

  public async toggleRoadmapTask(
    uid: string,
    roadmapId: string,
    taskId: string
  ): Promise<{ roadmap: SavedRoadmap; xpResult?: XpGrantResult }> {
    const bucket = this.getOrCreateBucket(uid);
    const target = bucket.roadmaps.find((r) => r.id === roadmapId);
    if (!target) {
      throw new AppError('Roadmap not found.', 404, 'ROADMAP_NOT_FOUND');
    }

    let found = false;
    let becameCompleted = false;
    target.weeks = target.weeks.map((week) => ({
      ...week,
      dailyTasks: week.dailyTasks.map((task) => {
        if (task.id !== taskId) return task;
        found = true;
        becameCompleted = !task.completed;
        return { ...task, completed: !task.completed };
      })
    }));

    if (!found) {
      throw new AppError('Roadmap task not found.', 404, 'ROADMAP_TASK_NOT_FOUND');
    }

    target.updatedAt = new Date().toISOString();
    const xpResult = becameCompleted
      ? this.awardXp(bucket, `roadmap_task:${roadmapId}:${taskId}`, 'roadmap_task')
      : undefined;
    this.flush();
    return { roadmap: target, xpResult };
  }

  public async saveInterview(
    uid: string,
    input: Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>
  ): Promise<{ record: SavedInterview; xpResult: XpGrantResult }> {
    const bucket = this.getOrCreateBucket(uid);
    const record: SavedInterview = {
      ...input,
      id: crypto.randomUUID(),
      userId: uid,
      createdAt: new Date().toISOString()
    };
    bucket.interviews.unshift(record);
    const xpResult = this.awardXp(bucket, `interview:${record.id}`, 'mock_interview');
    this.flush();
    return { record, xpResult };
  }

  public async saveRecommendedProjects(
    uid: string,
    params: { analysisId: string; jobTitle: string; projects: RecommendedProject[] }
  ): Promise<SavedProjectPlan[]> {
    const bucket = this.getOrCreateBucket(uid);
    const now = new Date().toISOString();
    const created: SavedProjectPlan[] = params.projects.map((project) => ({
      id: crypto.randomUUID(),
      userId: uid,
      analysisId: params.analysisId,
      jobTitle: params.jobTitle,
      status: 'recommended',
      completedMilestones: [],
      project,
      createdAt: now,
      updatedAt: now
    }));
    bucket.projects = [...created, ...bucket.projects];
    this.flush();
    return created;
  }

  public async updateProjectProgress(
    uid: string,
    projectId: string,
    status: SavedProjectPlan['status'],
    completedMilestones: string[]
  ): Promise<{ project: SavedProjectPlan; xpResult?: XpGrantResult }> {
    const bucket = this.getOrCreateBucket(uid);
    const target = bucket.projects.find((p) => p.id === projectId);
    if (!target) {
      throw new AppError('Project plan not found.', 404, 'PROJECT_NOT_FOUND');
    }

    target.status = status;
    target.completedMilestones = completedMilestones;
    target.updatedAt = new Date().toISOString();

    const xpResult =
      status === 'completed'
        ? this.awardXp(bucket, `project:${projectId}`, 'project_completed')
        : undefined;
    this.flush();
    return { project: target, xpResult };
  }

  public async deleteSubdocument(
    uid: string,
    subcollection: WorkspaceSubcollection,
    docId: string
  ): Promise<void> {
    const bucket = this.getOrCreateBucket(uid);
    if (subcollection === 'analyses') {
      bucket.analyses = bucket.analyses.filter((item) => item.id !== docId);
    } else if (subcollection === 'resumeMatches') {
      bucket.resumeMatches = bucket.resumeMatches.filter((item) => item.id !== docId);
    } else if (subcollection === 'roadmaps') {
      bucket.roadmaps = bucket.roadmaps.filter((item) => item.id !== docId);
    } else if (subcollection === 'interviews') {
      bucket.interviews = bucket.interviews.filter((item) => item.id !== docId);
    } else if (subcollection === 'projects') {
      bucket.projects = bucket.projects.filter((item) => item.id !== docId);
    } else if (subcollection === 'progress') {
      bucket.progress = bucket.progress.filter((item) => item.id !== docId);
    }
    this.flush();
  }
}

/**
 * Cloud Firestore Admin repository used in production / configured Firebase projects.
 */
export class FirestoreWorkspaceRepository implements WorkspaceRepository {
  public readonly mode = 'firestore' as const;

  private async listSubcollection<T>(
    uid: string,
    subcollectionName: string
  ): Promise<T[]> {
    const db = getAdminFirestore();
    const snap = await db
      .collection('users')
      .doc(uid)
      .collection(subcollectionName)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
  }

  private async computeStats(uid: string): Promise<WorkspaceStats> {
    const [analyses, roadmaps, interviews, projects] = await Promise.all([
      this.listSubcollection<SavedJobAnalysis>(uid, 'analyses'),
      this.listSubcollection<SavedRoadmap>(uid, 'roadmaps'),
      this.listSubcollection<SavedInterview>(uid, 'interviews'),
      this.listSubcollection<SavedProjectPlan>(uid, 'projects')
    ]);
    return {
      analysesCount: analyses.length,
      completedChecklistCount: analyses.reduce(
        (sum, a) => sum + a.checklist.filter((c) => c.completed).length,
        0
      ),
      roadmapsCount: roadmaps.length,
      interviewsCount: interviews.length,
      completedProjectsCount: projects.filter((p) => p.status === 'completed').length
    };
  }

  private async runXpTransaction(
    uid: string,
    actionKey: string,
    actionType: XpActionType
  ): Promise<XpGrantResult> {
    const db = getAdminFirestore();
    const stats = await this.computeStats(uid);
    const userRef = db.collection('users').doc(uid);

    return db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        throw new AppError('User profile not found.', 404, 'PROFILE_NOT_FOUND');
      }
      const profile = snap.data() as UserProfile;
      const transition = computeXpTransition({
        profile,
        actionKey,
        actionType,
        stats
      });

      for (const badge of transition.newBadges) {
        const achRef = userRef.collection('achievements').doc(badge.id);
        tx.set(achRef, badge);
      }

      tx.update(userRef, {
        xp: transition.updatedProfile.xp,
        level: transition.updatedProfile.level,
        streakDays: transition.updatedProfile.streakDays,
        lastActiveDate: transition.updatedProfile.lastActiveDate,
        unlockedBadges: transition.updatedProfile.unlockedBadges,
        awardedActions: transition.updatedProfile.awardedActions,
        updatedAt: transition.updatedProfile.updatedAt
      });

      return transition;
    });
  }

  public async ensureUserProfile(params: {
    uid: string;
    email: string;
    displayName: string;
  }): Promise<UserProfile> {
    const db = getAdminFirestore();
    const userRef = db.collection('users').doc(params.uid);
    const snap = await userRef.get();

    if (snap.exists) {
      const existing = snap.data() as UserProfile;
      const today = todayDateKey();
      if (existing.lastActiveDate !== today) {
        const streakDays = computeNextStreak(existing.lastActiveDate, existing.streakDays ?? 0);
        const updatedAt = new Date().toISOString();
        await userRef.update({ streakDays, lastActiveDate: today, updatedAt });
        return { ...existing, streakDays, lastActiveDate: today, updatedAt };
      }
      return existing;
    }

    const profile = createInitialProfile(params);
    await userRef.set(profile);
    return profile;
  }

  public async getUserProfile(uid: string): Promise<UserProfile | null> {
    const db = getAdminFirestore();
    const snap = await db.collection('users').doc(uid).get();
    return snap.exists ? (snap.data() as UserProfile) : null;
  }

  public async updateUserProfile(
    uid: string,
    updates: z.infer<typeof ProfileUpdateSchema>
  ): Promise<UserProfile> {
    const db = getAdminFirestore();
    const userRef = db.collection('users').doc(uid);
    const updatedAt = new Date().toISOString();
    await userRef.update({ ...updates, updatedAt });
    const snap = await userRef.get();
    return snap.data() as UserProfile;
  }

  public async getWorkspace(uid: string): Promise<WorkspaceSnapshot> {
    const [
      profileSnap,
      analyses,
      resumeMatches,
      roadmaps,
      interviews,
      projects,
      progressSnapshots,
      achievements
    ] = await Promise.all([
      this.getUserProfile(uid),
      this.listSubcollection<SavedJobAnalysis>(uid, 'analyses'),
      this.listSubcollection<SavedResumeMatch>(uid, 'resumeMatches'),
      this.listSubcollection<SavedRoadmap>(uid, 'roadmaps'),
      this.listSubcollection<SavedInterview>(uid, 'interviews'),
      this.listSubcollection<SavedProjectPlan>(uid, 'projects'),
      this.listSubcollection<SavedProgressSnapshot>(uid, 'progress'),
      this.listSubcollection<AchievementRecord>(uid, 'achievements')
    ]);

    const profile =
      profileSnap ??
      (await this.ensureUserProfile({
        uid,
        email: '',
        displayName: 'Student Learner'
      }));

    const readiness = computeReadinessSummary({
      analysis: analyses[0] ?? null,
      roadmaps,
      resumeMatches,
      interviews,
      projects
    });

    return {
      profile,
      analyses,
      resumeMatches,
      roadmaps,
      interviews,
      projects,
      progressSnapshots,
      achievements,
      readiness
    };
  }

  public async saveJobAnalysis(
    uid: string,
    params: { payload: JobAnalysisResult; rawDescription: string; isSampleData: boolean }
  ): Promise<{ record: SavedJobAnalysis; xpResult: XpGrantResult }> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('analyses').doc();
    const now = new Date().toISOString();
    const record: SavedJobAnalysis = {
      ...params.payload,
      id: docRef.id,
      userId: uid,
      rawDescription: params.rawDescription,
      isSampleData: params.isSampleData,
      createdAt: now,
      updatedAt: now
    };
    await docRef.set(record);
    const xpResult = await this.runXpTransaction(uid, `analysis:${record.id}`, 'first_analysis');
    return { record, xpResult };
  }

  public async toggleChecklistItem(
    uid: string,
    analysisId: string,
    itemId: string
  ): Promise<{ analysis: SavedJobAnalysis; xpResult?: XpGrantResult }> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('analyses').doc(analysisId);
    const snap = await docRef.get();
    if (!snap.exists) {
      throw new AppError('Job analysis record not found.', 404, 'ANALYSIS_NOT_FOUND');
    }
    const analysis = snap.data() as SavedJobAnalysis;
    let found = false;
    let becameCompleted = false;
    analysis.checklist = analysis.checklist.map((item) => {
      if (item.id !== itemId) return item;
      found = true;
      becameCompleted = !item.completed;
      return { ...item, completed: !item.completed };
    });
    if (!found) {
      throw new AppError('Checklist item not found.', 404, 'CHECKLIST_ITEM_NOT_FOUND');
    }
    analysis.updatedAt = new Date().toISOString();
    await docRef.update({ checklist: analysis.checklist, updatedAt: analysis.updatedAt });
    const xpResult = becameCompleted
      ? await this.runXpTransaction(uid, `checklist:${analysisId}:${itemId}`, 'checklist_task')
      : undefined;
    return { analysis, xpResult };
  }

  public async saveResumeMatch(
    uid: string,
    params: {
      analysisId: string;
      jobTitle: string;
      result: ResumeMatchResult & { fileName: string; pageCount?: number };
    }
  ): Promise<{ record: SavedResumeMatch; xpResult: XpGrantResult }> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('resumeMatches').doc();
    const record: SavedResumeMatch = {
      ...params.result,
      id: docRef.id,
      userId: uid,
      analysisId: params.analysisId,
      jobTitle: params.jobTitle,
      createdAt: new Date().toISOString()
    };
    await docRef.set(record);
    const xpResult = await this.runXpTransaction(uid, `resume:${record.id}`, 'resume_match');
    return { record, xpResult };
  }

  public async saveSkillGapSnapshot(
    uid: string,
    params: { analysisId: string; jobTitle: string; skillGap: SkillGapResult }
  ): Promise<SavedProgressSnapshot> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('progress').doc();
    const record: SavedProgressSnapshot = {
      id: docRef.id,
      userId: uid,
      analysisId: params.analysisId,
      jobTitle: params.jobTitle,
      type: 'skill_gap',
      skillGap: params.skillGap,
      readinessScore: Math.round(params.skillGap.coveragePercent),
      createdAt: new Date().toISOString()
    };
    await docRef.set(record);
    return record;
  }

  public async saveRoadmap(
    uid: string,
    params: { analysisId: string; jobTitle: string; payload: RoadmapResult }
  ): Promise<{ record: SavedRoadmap; xpResult: XpGrantResult }> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('roadmaps').doc();
    const now = new Date().toISOString();
    const record: SavedRoadmap = {
      ...params.payload,
      id: docRef.id,
      userId: uid,
      analysisId: params.analysisId,
      jobTitle: params.jobTitle,
      createdAt: now,
      updatedAt: now
    };
    await docRef.set(record);
    const xpResult = await this.runXpTransaction(
      uid,
      `roadmap_create:${record.id}`,
      'roadmap_task'
    );
    return { record, xpResult };
  }

  public async toggleRoadmapTask(
    uid: string,
    roadmapId: string,
    taskId: string
  ): Promise<{ roadmap: SavedRoadmap; xpResult?: XpGrantResult }> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('roadmaps').doc(roadmapId);
    const snap = await docRef.get();
    if (!snap.exists) {
      throw new AppError('Roadmap not found.', 404, 'ROADMAP_NOT_FOUND');
    }
    const roadmap = snap.data() as SavedRoadmap;
    let found = false;
    let becameCompleted = false;
    roadmap.weeks = roadmap.weeks.map((week) => ({
      ...week,
      dailyTasks: week.dailyTasks.map((task) => {
        if (task.id !== taskId) return task;
        found = true;
        becameCompleted = !task.completed;
        return { ...task, completed: !task.completed };
      })
    }));
    if (!found) {
      throw new AppError('Roadmap task not found.', 404, 'ROADMAP_TASK_NOT_FOUND');
    }
    roadmap.updatedAt = new Date().toISOString();
    await docRef.update({ weeks: roadmap.weeks, updatedAt: roadmap.updatedAt });
    const xpResult = becameCompleted
      ? await this.runXpTransaction(uid, `roadmap_task:${roadmapId}:${taskId}`, 'roadmap_task')
      : undefined;
    return { roadmap, xpResult };
  }

  public async saveInterview(
    uid: string,
    input: Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>
  ): Promise<{ record: SavedInterview; xpResult: XpGrantResult }> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('interviews').doc();
    const record: SavedInterview = {
      ...input,
      id: docRef.id,
      userId: uid,
      createdAt: new Date().toISOString()
    };
    await docRef.set(record);
    const xpResult = await this.runXpTransaction(uid, `interview:${record.id}`, 'mock_interview');
    return { record, xpResult };
  }

  public async saveRecommendedProjects(
    uid: string,
    params: { analysisId: string; jobTitle: string; projects: RecommendedProject[] }
  ): Promise<SavedProjectPlan[]> {
    const db = getAdminFirestore();
    const now = new Date().toISOString();
    const created: SavedProjectPlan[] = [];
    for (const project of params.projects) {
      const docRef = db.collection('users').doc(uid).collection('projects').doc();
      const record: SavedProjectPlan = {
        id: docRef.id,
        userId: uid,
        analysisId: params.analysisId,
        jobTitle: params.jobTitle,
        status: 'recommended',
        completedMilestones: [],
        project,
        createdAt: now,
        updatedAt: now
      };
      await docRef.set(record);
      created.push(record);
    }
    return created;
  }

  public async updateProjectProgress(
    uid: string,
    projectId: string,
    status: SavedProjectPlan['status'],
    completedMilestones: string[]
  ): Promise<{ project: SavedProjectPlan; xpResult?: XpGrantResult }> {
    const db = getAdminFirestore();
    const docRef = db.collection('users').doc(uid).collection('projects').doc(projectId);
    const snap = await docRef.get();
    if (!snap.exists) {
      throw new AppError('Project plan not found.', 404, 'PROJECT_NOT_FOUND');
    }
    const project = snap.data() as SavedProjectPlan;
    project.status = status;
    project.completedMilestones = completedMilestones;
    project.updatedAt = new Date().toISOString();
    await docRef.update({
      status: project.status,
      completedMilestones: project.completedMilestones,
      updatedAt: project.updatedAt
    });
    const xpResult =
      status === 'completed'
        ? await this.runXpTransaction(uid, `project:${projectId}`, 'project_completed')
        : undefined;
    return { project, xpResult };
  }

  public async deleteSubdocument(
    uid: string,
    subcollection: WorkspaceSubcollection,
    docId: string
  ): Promise<void> {
    const db = getAdminFirestore();
    await db.collection('users').doc(uid).collection(subcollection).doc(docId).delete();
  }
}

let cachedDefaultRepo: WorkspaceRepository | null = null;

export function createDefaultWorkspaceRepository(): WorkspaceRepository {
  if (cachedDefaultRepo) return cachedDefaultRepo;
  cachedDefaultRepo = isFirebaseAdminConfigured()
    ? new FirestoreWorkspaceRepository()
    : new LocalWorkspaceRepository(envConfig.localDbPath);
  return cachedDefaultRepo;
}
