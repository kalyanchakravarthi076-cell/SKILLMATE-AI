import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { getFirebaseClient } from '../auth/firebaseClient';
import type {
  AchievementRecord,
  ChecklistItem,
  JobAnalysisPayload,
  RecommendedProject,
  ResumeMatchResult,
  RoadmapPayload,
  RoadmapWeek,
  SavedInterview,
  SavedJobAnalysis,
  SavedProgressSnapshot,
  SavedProjectPlan,
  SavedResumeMatch,
  SavedRoadmap,
  SkillGapResult,
  UserProfile
} from '../types/domain';
import {
  XP_REWARDS,
  evaluateNewlyUnlockedBadges,
  getLevelInfo,
  type XpActionType
} from '../utils/xpRules';

function requireDb() {
  const { db } = getFirebaseClient();
  if (!db) {
    throw new Error('Cloud Firestore is not configured yet.');
  }
  return db;
}

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function computeNextStreak(lastActiveDate: string | undefined, currentStreak: number): number {
  const today = todayDateKey();
  if (!lastActiveDate) return 1;
  if (lastActiveDate === today) return Math.max(1, currentStreak);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (lastActiveDate === yesterday) return currentStreak + 1;
  return 1;
}

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<UserProfile> {
  const db = requireDb();
  const userRef = doc(db, 'users', params.uid);
  const snap = await getDoc(userRef);
  const now = new Date().toISOString();

  if (snap.exists()) {
    const existing = snap.data() as UserProfile;
    const nextStreak = computeNextStreak(existing.lastActiveDate, existing.streakDays ?? 0);
    if (existing.lastActiveDate !== todayDateKey()) {
      await updateDoc(userRef, {
        streakDays: nextStreak,
        lastActiveDate: todayDateKey(),
        updatedAt: now
      });
      return { ...existing, streakDays: nextStreak, lastActiveDate: todayDateKey(), updatedAt: now };
    }
    return existing;
  }

  const profile: UserProfile = {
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

  await setDoc(userRef, profile);
  return profile;
}

export async function updateUserProfileFields(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'college'
      | 'degree'
      | 'graduationYear'
      | 'targetRole'
      | 'currentSkills'
      | 'partialSkills'
      | 'experienceLevel'
    >
  >
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: new Date().toISOString()
  });
}

async function listSubcollection<T>(
  uid: string,
  subcollectionName: string
): Promise<T[]> {
  const db = requireDb();
  const q = query(
    collection(db, 'users', uid, subcollectionName),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
}

export async function loadUserWorkspaceData(uid: string): Promise<{
  analyses: SavedJobAnalysis[];
  resumeMatches: SavedResumeMatch[];
  roadmaps: SavedRoadmap[];
  interviews: SavedInterview[];
  projects: SavedProjectPlan[];
  progressSnapshots: SavedProgressSnapshot[];
  achievements: AchievementRecord[];
}> {
  const [analyses, resumeMatches, roadmaps, interviews, projects, progressSnapshots, achievements] =
    await Promise.all([
      listSubcollection<SavedJobAnalysis>(uid, 'analyses'),
      listSubcollection<SavedResumeMatch>(uid, 'resumeMatches'),
      listSubcollection<SavedRoadmap>(uid, 'roadmaps'),
      listSubcollection<SavedInterview>(uid, 'interviews'),
      listSubcollection<SavedProjectPlan>(uid, 'projects'),
      listSubcollection<SavedProgressSnapshot>(uid, 'progress'),
      listSubcollection<AchievementRecord>(uid, 'achievements')
    ]);

  return {
    analyses,
    resumeMatches,
    roadmaps,
    interviews,
    projects,
    progressSnapshots,
    achievements
  };
}

export async function saveJobAnalysisRecord(
  uid: string,
  payload: JobAnalysisPayload,
  rawDescription: string,
  isSampleData: boolean
): Promise<SavedJobAnalysis> {
  const db = requireDb();
  const colRef = collection(db, 'users', uid, 'analyses');
  const newRef = doc(colRef);
  const now = new Date().toISOString();

  const record: SavedJobAnalysis = {
    ...payload,
    id: newRef.id,
    userId: uid,
    rawDescription,
    isSampleData,
    createdAt: now,
    updatedAt: now
  };

  await setDoc(newRef, record);
  return record;
}

export async function updateAnalysisChecklist(
  uid: string,
  analysisId: string,
  checklist: ChecklistItem[]
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'users', uid, 'analyses', analysisId), {
    checklist,
    updatedAt: new Date().toISOString()
  });
}

export async function deleteUserSubdocument(
  uid: string,
  subcollectionName:
    | 'analyses'
    | 'resumeMatches'
    | 'roadmaps'
    | 'interviews'
    | 'projects'
    | 'progress',
  docId: string
): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, 'users', uid, subcollectionName, docId));
}

export async function saveResumeMatchRecord(
  uid: string,
  analysisId: string,
  jobTitle: string,
  result: ResumeMatchResult
): Promise<SavedResumeMatch> {
  const db = requireDb();
  const newRef = doc(collection(db, 'users', uid, 'resumeMatches'));
  const record: SavedResumeMatch = {
    ...result,
    id: newRef.id,
    userId: uid,
    analysisId,
    jobTitle,
    createdAt: new Date().toISOString()
  };
  await setDoc(newRef, record);
  return record;
}

export async function saveSkillGapProgressRecord(
  uid: string,
  analysisId: string,
  jobTitle: string,
  skillGap: SkillGapResult
): Promise<SavedProgressSnapshot> {
  const db = requireDb();
  const newRef = doc(collection(db, 'users', uid, 'progress'));
  const record: SavedProgressSnapshot = {
    id: newRef.id,
    userId: uid,
    analysisId,
    jobTitle,
    type: 'skill_gap',
    skillGap,
    readinessScore: Math.round(skillGap.coveragePercent),
    createdAt: new Date().toISOString()
  };
  await setDoc(newRef, record);
  return record;
}

export async function saveRoadmapRecord(
  uid: string,
  analysisId: string,
  jobTitle: string,
  payload: RoadmapPayload
): Promise<SavedRoadmap> {
  const db = requireDb();
  const newRef = doc(collection(db, 'users', uid, 'roadmaps'));
  const now = new Date().toISOString();
  const record: SavedRoadmap = {
    ...payload,
    id: newRef.id,
    userId: uid,
    analysisId,
    jobTitle,
    createdAt: now,
    updatedAt: now
  };
  await setDoc(newRef, record);
  return record;
}

export async function updateRoadmapWeeks(
  uid: string,
  roadmapId: string,
  weeks: RoadmapWeek[]
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'users', uid, 'roadmaps', roadmapId), {
    weeks,
    updatedAt: new Date().toISOString()
  });
}

export async function saveInterviewRecord(
  uid: string,
  recordInput: Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>
): Promise<SavedInterview> {
  const db = requireDb();
  const newRef = doc(collection(db, 'users', uid, 'interviews'));
  const record: SavedInterview = {
    ...recordInput,
    id: newRef.id,
    userId: uid,
    createdAt: new Date().toISOString()
  };
  await setDoc(newRef, record);
  return record;
}

export async function saveRecommendedProjects(
  uid: string,
  analysisId: string,
  jobTitle: string,
  projects: RecommendedProject[]
): Promise<SavedProjectPlan[]> {
  const db = requireDb();
  const now = new Date().toISOString();
  const saved: SavedProjectPlan[] = [];

  for (const project of projects) {
    const newRef = doc(collection(db, 'users', uid, 'projects'));
    const record: SavedProjectPlan = {
      id: newRef.id,
      userId: uid,
      analysisId,
      jobTitle,
      status: 'recommended',
      completedMilestones: [],
      project,
      createdAt: now,
      updatedAt: now
    };
    await setDoc(newRef, record);
    saved.push(record);
  }

  return saved;
}

export async function updateProjectProgress(
  uid: string,
  projectId: string,
  status: SavedProjectPlan['status'],
  completedMilestones: string[]
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'users', uid, 'projects', projectId), {
    status,
    completedMilestones,
    updatedAt: new Date().toISOString()
  });
}

/**
 * Awards XP idempotently using a Firestore transaction and unlocks any newly
 * earned badges with records in users/{uid}/achievements.
 */
export async function awardXpAndBadges(params: {
  uid: string;
  actionKey: string;
  actionType: XpActionType;
  stats: {
    analysesCount: number;
    completedChecklistCount: number;
    roadmapsCount: number;
    interviewsCount: number;
    completedProjectsCount: number;
  };
}): Promise<{
  updatedProfile: UserProfile;
  xpEarned: number;
  newBadges: AchievementRecord[];
}> {
  const db = requireDb();
  const userRef = doc(db, 'users', params.uid);
  const createdAchievements: AchievementRecord[] = [];

  const { updatedProfile, actionXpAdded } = await runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists()) {
      throw new Error('User profile does not exist.');
    }

    const profile = snap.data() as UserProfile;
    const awardedActions = profile.awardedActions ?? [];
    const streakDays = computeNextStreak(profile.lastActiveDate, profile.streakDays ?? 1);

    let xp = profile.xp ?? 0;
    let actionXp = 0;
    let nextActions = awardedActions;
    if (!awardedActions.includes(params.actionKey)) {
      actionXp = XP_REWARDS[params.actionType];
      xp += actionXp;
      nextActions = [...awardedActions, params.actionKey].slice(-500);
    }

    const newlyUnlocked = evaluateNewlyUnlockedBadges({
      unlockedBadges: profile.unlockedBadges ?? [],
      analysesCount: params.stats.analysesCount,
      completedChecklistCount: params.stats.completedChecklistCount,
      roadmapsCount: params.stats.roadmapsCount,
      interviewsCount: params.stats.interviewsCount,
      completedProjectsCount: params.stats.completedProjectsCount,
      streakDays
    });

    for (const badge of newlyUnlocked) {
      xp += badge.xpBonus;
      const achRef = doc(db, 'users', params.uid, 'achievements', badge.id);
      const record: AchievementRecord = {
        id: badge.id,
        userId: params.uid,
        badgeId: badge.id,
        badgeName: badge.name,
        description: badge.description,
        xpBonus: badge.xpBonus,
        unlockedAt: new Date().toISOString()
      };
      // Include createdAt so ordered queries return achievements reliably
      tx.set(achRef, { ...record, createdAt: record.unlockedAt });
      createdAchievements.push(record);
    }

    const unlockedBadges = Array.from(
      new Set([...(profile.unlockedBadges ?? []), ...newlyUnlocked.map((b) => b.id)])
    );
    const { level } = getLevelInfo(xp);
    const nextProfile: UserProfile = {
      ...profile,
      xp,
      level,
      streakDays,
      lastActiveDate: todayDateKey(),
      unlockedBadges,
      awardedActions: nextActions,
      updatedAt: new Date().toISOString()
    };

    tx.update(userRef, {
      xp: nextProfile.xp,
      level: nextProfile.level,
      streakDays: nextProfile.streakDays,
      lastActiveDate: nextProfile.lastActiveDate,
      unlockedBadges: nextProfile.unlockedBadges,
      awardedActions: nextProfile.awardedActions,
      updatedAt: nextProfile.updatedAt
    });

    return { updatedProfile: nextProfile, actionXpAdded: actionXp };
  });

  const xpEarned =
    actionXpAdded + createdAchievements.reduce((acc, b) => acc + b.xpBonus, 0);

  return {
    updatedProfile,
    xpEarned,
    newBadges: createdAchievements
  };
}
