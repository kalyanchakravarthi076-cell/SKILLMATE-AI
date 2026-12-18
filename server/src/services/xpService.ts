export type XpActionType =
  | 'first_analysis'
  | 'checklist_task'
  | 'roadmap_task'
  | 'mock_interview'
  | 'project_completed'
  | 'resume_match'
  | 'daily_consistency';

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  xpBonus: number;
  criteriaLabel: string;
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'first_analysis',
    name: 'First Analysis',
    description: 'Decoded your first job description into clear skills.',
    xpBonus: 50,
    criteriaLabel: 'Analyze 1 job description'
  },
  {
    id: 'skill_explorer',
    name: 'Skill Explorer',
    description: 'Completed at least 5 skill checklist items.',
    xpBonus: 60,
    criteriaLabel: 'Complete 5 checklist items'
  },
  {
    id: 'roadmap_starter',
    name: 'Roadmap Starter',
    description: 'Generated and began a personalized learning roadmap.',
    xpBonus: 50,
    criteriaLabel: 'Create 1 learning roadmap'
  },
  {
    id: 'interview_warrior',
    name: 'Interview Warrior',
    description: 'Completed 3 AI mock interview evaluations.',
    xpBonus: 75,
    criteriaLabel: 'Finish 3 mock interviews'
  },
  {
    id: 'project_builder',
    name: 'Project Builder',
    description: 'Marked your first recommended portfolio project complete.',
    xpBonus: 80,
    criteriaLabel: 'Complete 1 project'
  },
  {
    id: 'consistency_champion',
    name: 'Consistency Champion',
    description: 'Maintained a 3-day active preparation streak.',
    xpBonus: 100,
    criteriaLabel: 'Reach a 3-day streak'
  }
];

export const ACTION_XP_VALUES: Record<XpActionType, number> = {
  first_analysis: 40,
  checklist_task: 15,
  roadmap_task: 20,
  mock_interview: 30,
  project_completed: 60,
  resume_match: 25,
  daily_consistency: 20
};

export function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeNextStreak(
  lastActiveDate: string | undefined,
  currentStreak: number
): number {
  const today = todayDateKey();
  if (!lastActiveDate) return 1;
  if (lastActiveDate === today) return Math.max(1, currentStreak);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (lastActiveDate === yesterday) return Math.max(1, currentStreak) + 1;
  return 1;
}

export function calculateLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.max(0, xp) / 150) + 1);
}

export function getLevelInfo(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, xp);
  const level = calculateLevelFromXp(safeXp);
  const levelStart = (level - 1) * 150;
  const currentLevelXp = safeXp - levelStart;
  const nextLevelXp = 150;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));
  return { level, currentLevelXp, nextLevelXp, progressPercent };
}

/**
 * Idempotent XP calculator: guarantees a unique actionKey cannot be farmed
 * repeatedly to inflate XP.
 */
export function applyXpAction(params: {
  currentXp: number;
  awardedActions: string[];
  actionKey: string;
  actionType: XpActionType;
}): {
  xpDelta: number;
  newXp: number;
  newLevel: number;
  awardedActions: string[];
  wasDuplicate: boolean;
} {
  if (params.awardedActions.includes(params.actionKey)) {
    return {
      xpDelta: 0,
      newXp: params.currentXp,
      newLevel: calculateLevelFromXp(params.currentXp),
      awardedActions: params.awardedActions,
      wasDuplicate: true
    };
  }

  const xpDelta = ACTION_XP_VALUES[params.actionType];
  const newXp = params.currentXp + xpDelta;
  return {
    xpDelta,
    newXp,
    newLevel: calculateLevelFromXp(newXp),
    awardedActions: [...params.awardedActions, params.actionKey].slice(-500),
    wasDuplicate: false
  };
}

export function evaluateNewlyUnlockedBadges(stats: {
  unlockedBadges: string[];
  analysesCount: number;
  completedChecklistCount: number;
  roadmapsCount: number;
  interviewsCount: number;
  completedProjectsCount: number;
  streakDays: number;
}): BadgeDefinition[] {
  const unlocked = new Set(stats.unlockedBadges);
  const checks: Array<[string, boolean]> = [
    ['first_analysis', stats.analysesCount >= 1],
    ['skill_explorer', stats.completedChecklistCount >= 5],
    ['roadmap_starter', stats.roadmapsCount >= 1],
    ['interview_warrior', stats.interviewsCount >= 3],
    ['project_builder', stats.completedProjectsCount >= 1],
    ['consistency_champion', stats.streakDays >= 3]
  ];

  return BADGE_CATALOG.filter((badge) => {
    const match = checks.find(([id, met]) => id === badge.id && met);
    return Boolean(match && !unlocked.has(badge.id));
  });
}
