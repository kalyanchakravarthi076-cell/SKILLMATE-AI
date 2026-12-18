export type Importance = 'mandatory' | 'preferred';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export interface SkillItem {
  name: string;
  importance: Importance;
  level: SkillLevel;
  evidence: string;
}

export interface SoftSkillItem {
  name: string;
  importance: Importance;
  context: string;
}

export interface ChecklistItem {
  id: string;
  skillName: string;
  category: string;
  whyImportant: string;
  priority: 'high' | 'medium' | 'low';
  level: SkillLevel;
  practicalActivity: string;
  completed: boolean;
}

export interface SkillDependencyNode {
  id: string;
  skillName: string;
  prerequisites: string[];
  category: string;
  learningOrder: number;
  relationshipNote: string;
  confidenceType: 'established_prerequisite' | 'suggested_learning_order';
}

export interface JobAnalysisPayload {
  jobTitle: string;
  companyName: string;
  experienceLevel: string;
  requiredQualifications: string[];
  responsibilities: string[];
  toolsAndTechnologies: string[];
  roleExplanation: {
    whatJobMeans: string;
    dailyWork: string[];
    mainResponsibilities: string[];
    requiredKnowledge: string[];
    suitableFor: string;
    beginnerSummary: string;
  };
  technicalSkills: {
    programmingLanguages: SkillItem[];
    frameworks: SkillItem[];
    databases: SkillItem[];
    tools: SkillItem[];
    platforms: SkillItem[];
    technicalConcepts: SkillItem[];
  };
  softSkills: SoftSkillItem[];
  checklist: ChecklistItem[];
  skillDependencies: SkillDependencyNode[];
  groundingNote: string;
}

export interface SavedJobAnalysis extends JobAnalysisPayload {
  id: string;
  userId: string;
  rawDescription: string;
  isSampleData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeMatchResult {
  matchScore: number;
  scoreBreakdown: {
    matchedMandatoryCount: number;
    totalMandatoryCount: number;
    matchedPreferredCount: number;
    totalPreferredCount: number;
    formulaExplanation: string;
  };
  matchingSkills: string[];
  missingSkills: string[];
  relevantProjects: string[];
  relevantExperience: string[];
  qualifications: string[];
  strengths: string[];
  improvements: string[];
  disclaimer: string;
  fileName: string;
  pageCount?: number;
}

export interface SavedResumeMatch extends ResumeMatchResult {
  id: string;
  userId: string;
  analysisId: string;
  jobTitle: string;
  createdAt: string;
}

export interface SkillGapResult {
  possessedSkills: string[];
  partiallyKnownSkills: string[];
  missingSkills: string[];
  highPriorityGaps: Array<{
    skill: string;
    reason: string;
    estimatedEffort: string;
  }>;
  suggestedNextSteps: string[];
  coveragePercent: number;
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

export interface RoadmapDailyTask {
  id: string;
  dayLabel: string;
  title: string;
  taskType: 'study' | 'practice' | 'mini_project' | 'revision';
  estimatedMinutes: number;
  description: string;
  completed: boolean;
}

export interface RoadmapWeek {
  weekNumber: number;
  theme: string;
  objectives: string[];
  dailyTasks: RoadmapDailyTask[];
  miniProject: string;
  revisionTask: string;
}

export interface RoadmapPayload {
  title: string;
  targetWeeks: number;
  hoursPerDay: number;
  summary: string;
  weeks: RoadmapWeek[];
}

export interface SavedRoadmap extends RoadmapPayload {
  id: string;
  userId: string;
  analysisId: string;
  jobTitle: string;
  createdAt: string;
  updatedAt: string;
}

export type InterviewMode = 'technical' | 'hr' | 'scenario' | 'beginner' | 'job_specific';

export interface InterviewQuestionResult {
  question: string;
  focusSkill: string;
  difficulty: SkillLevel;
  hints: string[];
  evaluationCriteria: string[];
}

export interface InterviewEvaluateResult {
  overallScore: number;
  rubric: {
    relevance: number;
    conceptualUnderstanding: number;
    clarity: number;
    completeness: number;
    practicalReasoning: number;
  };
  strengths: string[];
  gaps: string[];
  improvements: string[];
  sampleStrongOutline: string;
  disclaimer: string;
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

export interface RecommendedProject {
  id: string;
  title: string;
  problemStatement: string;
  technologiesRequired: string[];
  skillsDeveloped: string[];
  difficulty: SkillLevel;
  estimatedHours: number;
  expectedOutcome: string;
  implementationMilestones: string[];
}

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
}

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

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
