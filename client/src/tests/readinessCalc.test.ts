import { describe, expect, it } from 'vitest';
import { computeReadinessSummary } from '../utils/readinessCalc';
import type { SavedJobAnalysis, SavedRoadmap } from '../types/domain';

describe('computeReadinessSummary', () => {
  it('returns zero metrics when no workspace data exists', () => {
    const summary = computeReadinessSummary({
      analysis: null,
      roadmaps: [],
      resumeMatches: [],
      interviews: [],
      projects: []
    });

    expect(summary.totalSkillsIdentified).toBe(0);
    expect(summary.preparationIndex).toBe(0);
    expect(summary.latestResumeMatchScore).toBeNull();
  });

  it('computes transparent checklist, roadmap, and overall readiness percentage', () => {
    const mockAnalysis = {
      id: 'a1',
      userId: 'u1',
      jobTitle: 'AI/ML Intern',
      companyName: 'Not specified',
      experienceLevel: 'Intern',
      rawDescription: 'Python and SQL',
      isSampleData: true,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      requiredQualifications: [],
      responsibilities: [],
      toolsAndTechnologies: [],
      roleExplanation: {
        whatJobMeans: 'a',
        dailyWork: ['b'],
        mainResponsibilities: ['c'],
        requiredKnowledge: ['d'],
        suitableFor: 'e',
        beginnerSummary: 'f'
      },
      technicalSkills: {
        programmingLanguages: [],
        frameworks: [],
        databases: [],
        tools: [],
        platforms: [],
        technicalConcepts: []
      },
      softSkills: [],
      skillDependencies: [],
      groundingNote: '',
      checklist: [
        {
          id: '1',
          skillName: 'Python',
          category: 'Lang',
          whyImportant: 'core',
          priority: 'high' as const,
          level: 'beginner' as const,
          practicalActivity: 'code',
          completed: true
        },
        {
          id: '2',
          skillName: 'SQL',
          category: 'DB',
          whyImportant: 'queries',
          priority: 'high' as const,
          level: 'beginner' as const,
          practicalActivity: 'query',
          completed: false
        }
      ]
    } satisfies SavedJobAnalysis;

    const mockRoadmap = {
      id: 'r1',
      userId: 'u1',
      analysisId: 'a1',
      jobTitle: 'AI/ML Intern',
      title: 'Plan',
      targetWeeks: 1,
      hoursPerDay: 2,
      summary: 'Summary',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      weeks: [
        {
          weekNumber: 1,
          theme: 'Foundations',
          objectives: ['Python'],
          miniProject: 'Mini',
          revisionTask: 'Revise',
          dailyTasks: [
            {
              id: 't1',
              dayLabel: 'Day 1',
              title: 'Task 1',
              taskType: 'study' as const,
              estimatedMinutes: 60,
              description: 'Desc',
              completed: true
            }
          ]
        }
      ]
    } satisfies SavedRoadmap;

    const summary = computeReadinessSummary({
      analysis: mockAnalysis,
      roadmaps: [mockRoadmap],
      resumeMatches: [],
      interviews: [],
      projects: []
    });

    expect(summary.checklistCompletionPct).toBe(50);
    expect(summary.roadmapProgressPct).toBe(100);
    expect(summary.preparationIndex).toBe(Math.round(50 * 0.35 + 100 * 0.3));
  });
});
