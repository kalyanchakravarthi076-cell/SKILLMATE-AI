import { describe, expect, it } from 'vitest';
import { evaluateNewlyUnlockedBadges, getLevelInfo } from '../utils/xpRules';

describe('xpRules', () => {
  it('computes level progress accurately', () => {
    expect(getLevelInfo(0)).toEqual({
      level: 1,
      currentLevelXp: 0,
      nextLevelXp: 150,
      progressPercent: 0
    });
    expect(getLevelInfo(225)).toEqual({
      level: 2,
      currentLevelXp: 75,
      nextLevelXp: 150,
      progressPercent: 50
    });
  });

  it('unlocks earned badges without duplicating already unlocked badges', () => {
    const unlocked = evaluateNewlyUnlockedBadges({
      unlockedBadges: ['first_analysis'],
      analysesCount: 1,
      completedChecklistCount: 5,
      roadmapsCount: 1,
      interviewsCount: 0,
      completedProjectsCount: 0,
      streakDays: 1
    });

    expect(unlocked.map((b) => b.id)).toEqual(['skill_explorer', 'roadmap_starter']);
  });
});
