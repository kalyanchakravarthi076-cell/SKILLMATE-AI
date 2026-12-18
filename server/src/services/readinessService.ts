import type {
  ReadinessSummary,
  SavedInterview,
  SavedJobAnalysis,
  SavedProjectPlan,
  SavedResumeMatch,
  SavedRoadmap
} from '../types/domain.js';

/**
 * Canonical server-side calculation for transparent preparation metrics.
 * Reflects study completion only and never predicts hiring probability.
 */
export function computeReadinessSummary(params: {
  analysis: SavedJobAnalysis | null;
  roadmaps: SavedRoadmap[];
  resumeMatches: SavedResumeMatch[];
  interviews: SavedInterview[];
  projects: SavedProjectPlan[];
}): ReadinessSummary {
  const checklist = params.analysis?.checklist ?? [];
  const totalSkillsIdentified = checklist.length;
  const skillsCompleted = checklist.filter((item) => item.completed).length;
  const skillsRemaining = Math.max(0, totalSkillsIdentified - skillsCompleted);
  const checklistCompletionPct =
    totalSkillsIdentified > 0 ? Math.round((skillsCompleted / totalSkillsIdentified) * 100) : 0;

  const activeRoadmap = params.analysis
    ? params.roadmaps.find((r) => r.analysisId === params.analysis?.id) ?? params.roadmaps[0]
    : params.roadmaps[0];

  const allTasks = activeRoadmap ? activeRoadmap.weeks.flatMap((w) => w.dailyTasks) : [];
  const roadmapTotalTasks = allTasks.length;
  const roadmapCompletedTasks = allTasks.filter((t) => t.completed).length;
  const roadmapProgressPct =
    roadmapTotalTasks > 0 ? Math.round((roadmapCompletedTasks / roadmapTotalTasks) * 100) : 0;

  const matchingResume = params.analysis
    ? params.resumeMatches.find((m) => m.analysisId === params.analysis?.id) ??
      params.resumeMatches[0]
    : params.resumeMatches[0];
  const latestResumeMatchScore = matchingResume ? matchingResume.matchScore : null;

  const interviewPracticeCount = params.interviews.length;
  const averageInterviewScore =
    interviewPracticeCount > 0
      ? Math.round(
          params.interviews.reduce((sum, item) => sum + item.evaluation.overallScore, 0) /
            interviewPracticeCount
        )
      : null;

  const projectsCompletedCount = params.projects.filter((p) => p.status === 'completed').length;

  const interviewFactor =
    averageInterviewScore !== null ? Math.min(100, averageInterviewScore) : 0;
  const resumeFactor = latestResumeMatchScore ?? 0;

  const preparationIndex = Math.round(
    checklistCompletionPct * 0.35 +
      roadmapProgressPct * 0.3 +
      resumeFactor * 0.2 +
      interviewFactor * 0.15
  );

  return {
    totalSkillsIdentified,
    skillsCompleted,
    skillsRemaining,
    checklistCompletionPct,
    roadmapTotalTasks,
    roadmapCompletedTasks,
    roadmapProgressPct,
    latestResumeMatchScore,
    interviewPracticeCount,
    averageInterviewScore,
    projectsCompletedCount,
    preparationIndex,
    explanation:
      'Preparation Index = 35% Skill Checklist + 30% Roadmap Tasks + 20% Latest Resume Match + 15% Mock Interview Practice. This tracks study completion only and does not predict hiring outcomes.'
  };
}

export function computeInterviewTrend(interviews: SavedInterview[]): Array<{
  id: string;
  label: string;
  score: number;
  mode: string;
  createdAt: string;
}> {
  return [...interviews]
    .slice(0, 8)
    .reverse()
    .map((iv, idx) => ({
      id: iv.id,
      label: `#${idx + 1}`,
      score: iv.evaluation.overallScore,
      mode: iv.mode,
      createdAt: iv.createdAt
    }));
}
