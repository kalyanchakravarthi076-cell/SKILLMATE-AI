import type {
  InterviewEvaluateResult,
  InterviewMode,
  JobAnalysisResult,
  ProjectRecommendationResult,
  ResumeMatchResult,
  RoadmapResult,
  SkillGapResult
} from './schemas.js';

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  college: string;
  degree: string;
  graduationYear: string;
  targetRole: string;
  currentSkills: string[];
  partialSkills: string[];
  experienceLevel: SkillLevel;
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDate: string;
  unlockedBadges: string[];
  awardedActions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedJobAnalysis extends JobAnalysisResult {
  id: string;
  userId: string;
  rawDescription: string;
  isSampleData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedResumeMatch extends ResumeMatchResult {
  id: string;
  userId: string;
  analysisId: string;
  jobTitle: string;
  fileName: string;
  pageCount?: number;
  createdAt: string;
}

export interface SavedProgressSnapshot {
  id: string;
  userId: string;
  analysisId: string;
  jobTitle: string;
  type: 'skill_gap' | 'readiness_snapshot';
  skillGap?: SkillGapResult;
  readinessScore?: number;
  notes?: string;
  createdAt: string;
}

export interface SavedRoadmap extends RoadmapResult {
  id: string;
  userId: string;
  analysisId: string;
  jobTitle: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedInterview {
  id: string;
  userId: string;
  analysisId: string;
  jobTitle: string;
  mode: InterviewMode;
  question: string;
  focusSkill: string;
  answer: string;
  evaluation: InterviewEvaluateResult;
  createdAt: string;
}

export type RecommendedProject = ProjectRecommendationResult['projects'][number];

export interface SavedProjectPlan {
  id: string;
  userId: string;
  analysisId: string;
  jobTitle: string;
  status: 'recommended' | 'in_progress' | 'completed';
  completedMilestones: string[];
  project: RecommendedProject;
  createdAt: string;
  updatedAt: string;
}

export interface AchievementRecord {
  id: string;
  userId: string;
  badgeId: string;
  badgeName: string;
  description: string;
  xpBonus: number;
  unlockedAt: string;
  createdAt?: string;
}

export interface ReadinessSummary {
  totalSkillsIdentified: number;
  skillsCompleted: number;
  skillsRemaining: number;
  checklistCompletionPct: number;
  roadmapTotalTasks: number;
  roadmapCompletedTasks: number;
  roadmapProgressPct: number;
  latestResumeMatchScore: number | null;
  interviewPracticeCount: number;
  averageInterviewScore: number | null;
  projectsCompletedCount: number;
  preparationIndex: number;
  explanation: string;
}

export interface WorkspaceSnapshot {
  profile: UserProfile;
  analyses: SavedJobAnalysis[];
  resumeMatches: SavedResumeMatch[];
  roadmaps: SavedRoadmap[];
  interviews: SavedInterview[];
  projects: SavedProjectPlan[];
  progressSnapshots: SavedProgressSnapshot[];
  achievements: AchievementRecord[];
  readiness: ReadinessSummary;
}

export type WorkspaceSubcollection =
  | 'analyses'
  | 'resumeMatches'
  | 'roadmaps'
  | 'interviews'
  | 'projects'
  | 'progress';
