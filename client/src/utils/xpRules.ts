export type XpActionType =
  | 'first_analysis'
  | 'checklist_task'
  | 'roadmap_task'
  | 'mock_interview'
  | 'project_completed'
  | 'resume_match'
  | 'daily_consistency';

export interface BadgeMeta {
  id: string;
  name: string;
  description: string;
  xpBonus: number;
  criteriaLabel: string;
}

export const BADGES: BadgeMeta[] = [
  {
    id: 'first_analysis',
    name: 'First Analysis',
    description: 'Decoded your first job description into structured career insights.',
    xpBonus: 50,
    criteriaLabel: 'Analyze 1 job description'
  },
  {
    id: 'skill_explorer',
    name: 'Skill Explorer',
    description: 'Completed 5 or more checklist skills toward your target role.',
    xpBonus: 60,
    criteriaLabel: 'Complete 5 checklist items'
  },
  {
    id: 'roadmap_starter',
    name: 'Roadmap Starter',
    description: 'Generated and began executing a personalized study roadmap.',
    xpBonus: 50,
    criteriaLabel: 'Create 1 learning roadmap'
  },
  {
    id: 'interview_warrior',
    name: 'Interview Warrior',
    description: 'Completed 3 AI mock interview practice sessions.',
    xpBonus: 75,
    criteriaLabel: 'Finish 3 mock interviews'
  },
  {
    id: 'project_builder',
    name: 'Project Builder',
    description: 'Completed your first recommended hands-on portfolio project.',
    xpBonus: 80,
    criteriaLabel: 'Complete 1 project'
  },
  {
    id: 'consistency_champion',
    name: 'Consistency Champion',
    description: 'Maintained active preparation across 3 or more days.',
    xpBonus: 100,
    criteriaLabel: 'Reach a 3-day streak'
  }
];

export const XP_REWARDS: Record<XpActionType, number> = {
  first_analysis: 40,
  checklist_task: 15,
  roadmap_task: 20,
  mock_interview: 30,
  project_completed: 60,
  resume_match: 25,
  daily_consistency: 20
};

export function getLevelInfo(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / 150) + 1;
  const levelStart = (level - 1) * 150;
  const currentLevelXp = safeXp - levelStart;
  const nextLevelXp = 150;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));
  return { level, currentLevelXp, nextLevelXp, progressPercent };
}

export function evaluateNewlyUnlockedBadges(stats: {
  unlockedBadges: string[];
  analysesCount: number;
  completedChecklistCount: number;
  roadmapsCount: number;
  interviewsCount: number;
  completedProjectsCount: number;
  streakDays: number;
}): BadgeMeta[] {
  const unlocked = new Set(stats.unlockedBadges);
  const checks: Array<[string, boolean]> = [
    ['first_analysis', stats.analysesCount >= 1],
    ['skill_explorer', stats.completedChecklistCount >= 5],
    ['roadmap_starter', stats.roadmapsCount >= 1],
    ['interview_warrior', stats.interviewsCount >= 3],
    ['project_builder', stats.completedProjectsCount >= 1],
    ['consistency_champion', stats.streakDays >= 3]
  ];

  return BADGES.filter((badge) => {
    const match = checks.find(([id, met]) => id === badge.id && met);
    return Boolean(match && !unlocked.has(badge.id));
  });
}
