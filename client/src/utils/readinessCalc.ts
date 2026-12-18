import type {
  SavedInterview,
  SavedJobAnalysis,
  SavedProjectPlan,
  SavedResumeMatch,
  SavedRoadmap
} from '../types/domain';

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

/**
 * Computes transparent career preparation metrics directly from saved progress.
 * Never presents or claims hiring probability.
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

  // Transparent weighted preparation index (0-100):
  // 35% skill checklist + 30% roadmap tasks + 20% resume alignment + 15% interview practice
  const interviewFactor =
    averageInterviewScore !== null ? Math.min(100, averageInterviewScore) : 0;
  const resumeFactor = latestResumeMatchScore ?? 0;

  const preparationIndex = Math.round(
    checklistCompletionPct * 0.35 +
      roadmapProgressPct * 0.3 +
      resumeFactor * 0.2 +
      interviewFactor * 0.15
  );

  const explanation =
    'Preparation Index = 35% Skill Checklist + 30% Roadmap Tasks + 20% Latest Resume Match + 15% Mock Interview Practice. This tracks study completion only and does not predict hiring outcomes.';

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
    explanation
  };
}
