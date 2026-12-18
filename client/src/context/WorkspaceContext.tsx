import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import {
  awardXpAndBadges,
  deleteUserSubdocument,
  loadUserWorkspaceData,
  saveInterviewRecord,
  saveJobAnalysisRecord,
  saveRecommendedProjects,
  saveResumeMatchRecord,
  saveRoadmapRecord,
  saveSkillGapProgressRecord,
  updateAnalysisChecklist,
  updateProjectProgress,
  updateRoadmapWeeks
} from '../db/firestoreRepository';
import {
  deleteBackendSubdocument,
  fetchBackendWorkspace,
  patchBackendProjectProgress,
  saveBackendAnalysis,
  saveBackendInterview,
  saveBackendProjects,
  saveBackendResumeMatch,
  saveBackendRoadmap,
  saveBackendSkillGap,
  toggleBackendChecklistItem,
  toggleBackendRoadmapTask,
  type XpResultPayload
} from '../services/apiClient';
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
  SkillGapResult
} from '../types/domain';
import type { XpActionType } from '../utils/xpRules';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface WorkspaceContextValue {
  loadingData: boolean;
  analyses: SavedJobAnalysis[];
  selectedAnalysisId: string | null;
  selectedAnalysis: SavedJobAnalysis | null;
  setSelectedAnalysisId: (id: string | null) => void;
  resumeMatches: SavedResumeMatch[];
  roadmaps: SavedRoadmap[];
  interviews: SavedInterview[];
  projects: SavedProjectPlan[];
  progressSnapshots: SavedProgressSnapshot[];
  achievements: AchievementRecord[];
  refreshWorkspace: () => Promise<void>;
  addJobAnalysis: (
    payload: JobAnalysisPayload,
    rawDescription: string,
    isSampleData: boolean
  ) => Promise<SavedJobAnalysis>;
  toggleChecklistItem: (analysisId: string, itemId: string) => Promise<void>;
  addResumeMatch: (
    analysisId: string,
    jobTitle: string,
    result: ResumeMatchResult
  ) => Promise<SavedResumeMatch>;
  addSkillGapSnapshot: (
    analysisId: string,
    jobTitle: string,
    gap: SkillGapResult
  ) => Promise<SavedProgressSnapshot>;
  addRoadmap: (
    analysisId: string,
    jobTitle: string,
    payload: RoadmapPayload
  ) => Promise<SavedRoadmap>;
  toggleRoadmapTask: (roadmapId: string, taskId: string) => Promise<void>;
  addInterviewSession: (
    record: Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>
  ) => Promise<SavedInterview>;
  addRecommendedProjects: (
    analysisId: string,
    jobTitle: string,
    projects: RecommendedProject[]
  ) => Promise<SavedProjectPlan[]>;
  updateProjectPlan: (
    projectId: string,
    status: SavedProjectPlan['status'],
    completedMilestones: string[]
  ) => Promise<void>;
  removeRecord: (
    collectionName:
      | 'analyses'
      | 'resumeMatches'
      | 'roadmaps'
      | 'interviews'
      | 'projects'
      | 'progress',
    id: string
  ) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, profile, authMode, backendStorageMode, setProfileState } = useAuth();
  const { showToast } = useToast();

  const useBackendPersistence =
    authMode === 'local-backend' || backendStorageMode === 'firestore';

  const [loadingData, setLoadingData] = useState(false);
  const [analyses, setAnalyses] = useState<SavedJobAnalysis[]>([]);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);
  const [resumeMatches, setResumeMatches] = useState<SavedResumeMatch[]>([]);
  const [roadmaps, setRoadmaps] = useState<SavedRoadmap[]>([]);
  const [interviews, setInterviews] = useState<SavedInterview[]>([]);
  const [projects, setProjects] = useState<SavedProjectPlan[]>([]);
  const [progressSnapshots, setProgressSnapshots] = useState<SavedProgressSnapshot[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);

  const applyServerXpResult = useCallback(
    (xpResult?: XpResultPayload) => {
      if (!xpResult) return;
      setProfileState(xpResult.updatedProfile);
      if (xpResult.newBadges.length > 0) {
        setAchievements((prev) => [...xpResult.newBadges, ...prev]);
        showToast(
          `Badge unlocked: ${xpResult.newBadges.map((b) => b.badgeName).join(', ')}!`,
          'success'
        );
      } else if (xpResult.xpEarned > 0) {
        showToast(`+${xpResult.xpEarned} Career XP earned!`, 'success');
      }
    },
    [setProfileState, showToast]
  );

  const refreshWorkspace = useCallback(async () => {
    if (!user) {
      setAnalyses([]);
      setSelectedAnalysisId(null);
      setResumeMatches([]);
      setRoadmaps([]);
      setInterviews([]);
      setProjects([]);
      setProgressSnapshots([]);
      setAchievements([]);
      return;
    }

    setLoadingData(true);
    try {
      const data = useBackendPersistence
        ? await fetchBackendWorkspace()
        : await loadUserWorkspaceData(user.uid);

      if ('profile' in data && data.profile) {
        setProfileState(data.profile);
      }
      setAnalyses(data.analyses);
      setResumeMatches(data.resumeMatches);
      setRoadmaps(data.roadmaps);
      setInterviews(data.interviews);
      setProjects(data.projects);
      setProgressSnapshots(data.progressSnapshots);
      setAchievements(data.achievements);
      setSelectedAnalysisId((prev) =>
        prev && data.analyses.some((a) => a.id === prev)
          ? prev
          : data.analyses[0]?.id ?? null
      );
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to load saved workspace records.',
        'error'
      );
    } finally {
      setLoadingData(false);
    }
  }, [user, useBackendPersistence, setProfileState, showToast]);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const grantClientXp = useCallback(
    async (
      actionKey: string,
      actionType: XpActionType,
      overrides?: Partial<{
        analysesCount: number;
        completedChecklistCount: number;
        roadmapsCount: number;
        interviewsCount: number;
        completedProjectsCount: number;
      }>
    ) => {
      if (!user || !profile) return;
      const completedChecklistCount = analyses.reduce(
        (sum, a) => sum + a.checklist.filter((c) => c.completed).length,
        0
      );
      const completedProjectsCount = projects.filter((p) => p.status === 'completed').length;

      try {
        const result = await awardXpAndBadges({
          uid: user.uid,
          actionKey,
          actionType,
          stats: {
            analysesCount: overrides?.analysesCount ?? analyses.length,
            completedChecklistCount:
              overrides?.completedChecklistCount ?? completedChecklistCount,
            roadmapsCount: overrides?.roadmapsCount ?? roadmaps.length,
            interviewsCount: overrides?.interviewsCount ?? interviews.length,
            completedProjectsCount:
              overrides?.completedProjectsCount ?? completedProjectsCount
          }
        });
        applyServerXpResult(result);
      } catch {
        // Non-blocking XP sync
      }
    },
    [
      user,
      profile,
      analyses,
      roadmaps.length,
      interviews.length,
      projects,
      applyServerXpResult
    ]
  );

  const addJobAnalysis = useCallback(
    async (payload: JobAnalysisPayload, rawDescription: string, isSampleData: boolean) => {
      if (!user) throw new Error('Sign in required');

      if (useBackendPersistence) {
        const { record, xpResult } = await saveBackendAnalysis({
          payload,
          rawDescription,
          isSampleData
        });
        setAnalyses((prev) => [record, ...prev]);
        setSelectedAnalysisId(record.id);
        applyServerXpResult(xpResult);
        return record;
      }

      const saved = await saveJobAnalysisRecord(user.uid, payload, rawDescription, isSampleData);
      const nextList = [saved, ...analyses];
      setAnalyses(nextList);
      setSelectedAnalysisId(saved.id);
      await grantClientXp(`analysis:${saved.id}`, 'first_analysis', {
        analysesCount: nextList.length
      });
      return saved;
    },
    [user, useBackendPersistence, analyses, grantClientXp, applyServerXpResult]
  );

  const toggleChecklistItem = useCallback(
    async (analysisId: string, itemId: string) => {
      if (!user) return;

      if (useBackendPersistence) {
        const { analysis, xpResult } = await toggleBackendChecklistItem(analysisId, itemId);
        setAnalyses((prev) => prev.map((a) => (a.id === analysisId ? analysis : a)));
        applyServerXpResult(xpResult);
        return;
      }

      const target = analyses.find((a) => a.id === analysisId);
      if (!target) return;

      let becameCompleted = false;
      const updatedChecklist: ChecklistItem[] = target.checklist.map((item) => {
        if (item.id !== itemId) return item;
        becameCompleted = !item.completed;
        return { ...item, completed: !item.completed };
      });

      await updateAnalysisChecklist(user.uid, analysisId, updatedChecklist);
      const nextAnalyses = analyses.map((a) =>
        a.id === analysisId ? { ...a, checklist: updatedChecklist } : a
      );
      setAnalyses(nextAnalyses);

      if (becameCompleted) {
        const totalCompleted = nextAnalyses.reduce(
          (sum, a) => sum + a.checklist.filter((c) => c.completed).length,
          0
        );
        await grantClientXp(`checklist:${analysisId}:${itemId}`, 'checklist_task', {
          completedChecklistCount: totalCompleted
        });
      }
    },
    [user, useBackendPersistence, analyses, grantClientXp, applyServerXpResult]
  );

  const addResumeMatch = useCallback(
    async (analysisId: string, jobTitle: string, result: ResumeMatchResult) => {
      if (!user) throw new Error('Sign in required');

      if (useBackendPersistence) {
        const { record, xpResult } = await saveBackendResumeMatch({
          analysisId,
          jobTitle,
          result
        });
        setResumeMatches((prev) => [record, ...prev]);
        applyServerXpResult(xpResult);
        return record;
      }

      const saved = await saveResumeMatchRecord(user.uid, analysisId, jobTitle, result);
      setResumeMatches((prev) => [saved, ...prev]);
      await grantClientXp(`resume:${saved.id}`, 'resume_match');
      return saved;
    },
    [user, useBackendPersistence, grantClientXp, applyServerXpResult]
  );

  const addSkillGapSnapshot = useCallback(
    async (analysisId: string, jobTitle: string, gap: SkillGapResult) => {
      if (!user) throw new Error('Sign in required');

      const saved = useBackendPersistence
        ? await saveBackendSkillGap({ analysisId, jobTitle, skillGap: gap })
        : await saveSkillGapProgressRecord(user.uid, analysisId, jobTitle, gap);
      setProgressSnapshots((prev) => [saved, ...prev]);
      return saved;
    },
    [user, useBackendPersistence]
  );

  const addRoadmap = useCallback(
    async (analysisId: string, jobTitle: string, payload: RoadmapPayload) => {
      if (!user) throw new Error('Sign in required');

      if (useBackendPersistence) {
        const { record, xpResult } = await saveBackendRoadmap({
          analysisId,
          jobTitle,
          payload
        });
        setRoadmaps((prev) => [record, ...prev]);
        applyServerXpResult(xpResult);
        return record;
      }

      const saved = await saveRoadmapRecord(user.uid, analysisId, jobTitle, payload);
      const nextRoadmaps = [saved, ...roadmaps];
      setRoadmaps(nextRoadmaps);
      await grantClientXp(`roadmap_create:${saved.id}`, 'roadmap_task', {
        roadmapsCount: nextRoadmaps.length
      });
      return saved;
    },
    [user, useBackendPersistence, roadmaps, grantClientXp, applyServerXpResult]
  );

  const toggleRoadmapTask = useCallback(
    async (roadmapId: string, taskId: string) => {
      if (!user) return;

      if (useBackendPersistence) {
        const { roadmap, xpResult } = await toggleBackendRoadmapTask(roadmapId, taskId);
        setRoadmaps((prev) => prev.map((r) => (r.id === roadmapId ? roadmap : r)));
        applyServerXpResult(xpResult);
        return;
      }

      const target = roadmaps.find((r) => r.id === roadmapId);
      if (!target) return;

      let becameCompleted = false;
      const nextWeeks: RoadmapWeek[] = target.weeks.map((week) => ({
        ...week,
        dailyTasks: week.dailyTasks.map((task) => {
          if (task.id !== taskId) return task;
          becameCompleted = !task.completed;
          return { ...task, completed: !task.completed };
        })
      }));

      await updateRoadmapWeeks(user.uid, roadmapId, nextWeeks);
      setRoadmaps((prev) =>
        prev.map((r) => (r.id === roadmapId ? { ...r, weeks: nextWeeks } : r))
      );

      if (becameCompleted) {
        await grantClientXp(`roadmap_task:${roadmapId}:${taskId}`, 'roadmap_task');
      }
    },
    [user, useBackendPersistence, roadmaps, grantClientXp, applyServerXpResult]
  );

  const addInterviewSession = useCallback(
    async (record: Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>) => {
      if (!user) throw new Error('Sign in required');

      if (useBackendPersistence) {
        const { record: saved, xpResult } = await saveBackendInterview(record);
        setInterviews((prev) => [saved, ...prev]);
        applyServerXpResult(xpResult);
        return saved;
      }

      const saved = await saveInterviewRecord(user.uid, record);
      const nextInterviews = [saved, ...interviews];
      setInterviews(nextInterviews);
      await grantClientXp(`interview:${saved.id}`, 'mock_interview', {
        interviewsCount: nextInterviews.length
      });
      return saved;
    },
    [user, useBackendPersistence, interviews, grantClientXp, applyServerXpResult]
  );

  const addRecommendedProjects = useCallback(
    async (analysisId: string, jobTitle: string, recommended: RecommendedProject[]) => {
      if (!user) throw new Error('Sign in required');

      const saved = useBackendPersistence
        ? await saveBackendProjects({ analysisId, jobTitle, projects: recommended })
        : await saveRecommendedProjects(user.uid, analysisId, jobTitle, recommended);

      setProjects((prev) => [...saved, ...prev]);
      return saved;
    },
    [user, useBackendPersistence]
  );

  const updateProjectPlan = useCallback(
    async (
      projectId: string,
      status: SavedProjectPlan['status'],
      completedMilestones: string[]
    ) => {
      if (!user) return;

      if (useBackendPersistence) {
        const { project, xpResult } = await patchBackendProjectProgress(
          projectId,
          status,
          completedMilestones
        );
        setProjects((prev) => prev.map((p) => (p.id === projectId ? project : p)));
        applyServerXpResult(xpResult);
        return;
      }

      await updateProjectProgress(user.uid, projectId, status, completedMilestones);
      const nextProjects = projects.map((p) =>
        p.id === projectId ? { ...p, status, completedMilestones } : p
      );
      setProjects(nextProjects);

      if (status === 'completed') {
        const completedCount = nextProjects.filter((p) => p.status === 'completed').length;
        await grantClientXp(`project:${projectId}`, 'project_completed', {
          completedProjectsCount: completedCount
        });
      }
    },
    [user, useBackendPersistence, projects, grantClientXp, applyServerXpResult]
  );

  const removeRecord = useCallback(
    async (
      collectionName:
        | 'analyses'
        | 'resumeMatches'
        | 'roadmaps'
        | 'interviews'
        | 'projects'
        | 'progress',
      id: string
    ) => {
      if (!user) return;

      if (useBackendPersistence) {
        await deleteBackendSubdocument(collectionName, id);
      } else {
        await deleteUserSubdocument(user.uid, collectionName, id);
      }

      if (collectionName === 'analyses') {
        setAnalyses((prev) => {
          const filtered = prev.filter((item) => item.id !== id);
          if (selectedAnalysisId === id) {
            setSelectedAnalysisId(filtered[0]?.id ?? null);
          }
          return filtered;
        });
      } else if (collectionName === 'resumeMatches') {
        setResumeMatches((prev) => prev.filter((item) => item.id !== id));
      } else if (collectionName === 'roadmaps') {
        setRoadmaps((prev) => prev.filter((item) => item.id !== id));
      } else if (collectionName === 'interviews') {
        setInterviews((prev) => prev.filter((item) => item.id !== id));
      } else if (collectionName === 'projects') {
        setProjects((prev) => prev.filter((item) => item.id !== id));
      } else if (collectionName === 'progress') {
        setProgressSnapshots((prev) => prev.filter((item) => item.id !== id));
      }
      showToast('Record deleted from your history.', 'info');
    },
    [user, useBackendPersistence, selectedAnalysisId, showToast]
  );

  const selectedAnalysis = useMemo(
    () => analyses.find((a) => a.id === selectedAnalysisId) ?? analyses[0] ?? null,
    [analyses, selectedAnalysisId]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        loadingData,
        analyses,
        selectedAnalysisId,
        selectedAnalysis,
        setSelectedAnalysisId,
        resumeMatches,
        roadmaps,
        interviews,
        projects,
        progressSnapshots,
        achievements,
        refreshWorkspace,
        addJobAnalysis,
        toggleChecklistItem,
        addResumeMatch,
        addSkillGapSnapshot,
        addRoadmap,
        toggleRoadmapTask,
        addInterviewSession,
        addRecommendedProjects,
        updateProjectPlan,
        removeRecord
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return ctx;
}
