import { describe, expect, it } from 'vitest';
import { applyXpAction, calculateLevelFromXp } from '../services/xpService.js';

describe('xpService', () => {
  it('calculates levels starting at 1', () => {
    expect(calculateLevelFromXp(0)).toBe(1);
    expect(calculateLevelFromXp(149)).toBe(1);
    expect(calculateLevelFromXp(150)).toBe(2);
  });

  it('awards XP once per unique actionKey and blocks duplicate farming', () => {
    const first = applyXpAction({
      currentXp: 40,
      awardedActions: [],
      actionKey: 'checklist:analysis-1:python',
      actionType: 'checklist_task'
    });

    expect(first.wasDuplicate).toBe(false);
    expect(first.xpDelta).toBe(15);
    expect(first.newXp).toBe(55);

    const duplicate = applyXpAction({
      currentXp: first.newXp,
      awardedActions: first.awardedActions,
      actionKey: 'checklist:analysis-1:python',
      actionType: 'checklist_task'
    });

    expect(duplicate.wasDuplicate).toBe(true);
    expect(duplicate.xpDelta).toBe(0);
    expect(duplicate.newXp).toBe(55);
  });
});
