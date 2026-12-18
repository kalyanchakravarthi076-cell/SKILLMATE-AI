import { Link } from 'react-router-dom';
import { Flame, Gauge, Info } from 'lucide-react';
import {
  HorizontalMetricBars,
  InterviewTrendSparkline
} from '../components/ReadinessCharts';
import {
  AnimatedCounter,
  StaggerGrid,
  StaggerItem
} from '../components/ui/MotionPrimitives';
import { Badge, EmptyState, GlassCard, ProgressRing } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { computeReadinessSummary } from '../utils/readinessCalc';

export function CareerReadinessPage() {
  const { profile } = useAuth();
  const { selectedAnalysis, roadmaps, resumeMatches, interviews, projects } = useWorkspace();

  const summary = computeReadinessSummary({
    analysis: selectedAnalysis,
    roadmaps,
    resumeMatches,
    interviews,
    projects
  });

  if (!selectedAnalysis && interviews.length === 0 && roadmaps.length === 0) {
    return (
      <EmptyState
        icon={<Gauge className="h-7 w-7" />}
        title="No readiness metrics recorded yet"
        description="Analyze a job description, complete checklist items, match your resume, or run a mock interview to populate your readiness analytics."
        action={
          <Link to="/dashboard/analyzer" className="btn-primary">
            Start with Job Analyzer
          </Link>
        }
      />
    );
  }

  const interviewTrend = [...interviews]
    .slice(0, 8)
    .reverse()
    .map((iv, i) => ({
      label: `#${i + 1}`,
      score: iv.evaluation.overallScore
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Career Readiness Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Transparent tracking of your skill preparation, study roadmap, and practice progress.
          </p>
        </div>
        <Badge variant="amber">
          <Flame className="h-3.5 w-3.5" /> {profile?.streakDays ?? 1}-Day Learning Consistency
        </Badge>
      </div>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <GlassCard hover>
            <p className="text-xs text-slate-400">Total Skills Identified</p>
            <p className="mt-2 font-display text-3xl font-bold text-white">
              <AnimatedCounter value={summary.totalSkillsIdentified} />
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {summary.skillsCompleted} completed • {summary.skillsRemaining} remaining
            </p>
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover>
            <p className="text-xs text-slate-400">Roadmap Progress</p>
            <p className="mt-2 font-display text-3xl font-bold text-white">
              <AnimatedCounter value={summary.roadmapProgressPct} suffix="%" />
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {summary.roadmapCompletedTasks}/{summary.roadmapTotalTasks} scheduled tasks
            </p>
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover>
            <p className="text-xs text-slate-400">Latest Resume Alignment</p>
            <p className="mt-2 font-display text-3xl font-bold text-white">
              {summary.latestResumeMatchScore !== null ? (
                <AnimatedCounter value={summary.latestResumeMatchScore} suffix="%" />
              ) : (
                '—'
              )}
            </p>
            <p className="mt-1 text-xs text-slate-400">Keyword & skill overlap score</p>
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover>
            <p className="text-xs text-slate-400">Projects Completed</p>
            <p className="mt-2 font-display text-3xl font-bold text-white">
              <AnimatedCounter value={summary.projectsCompletedCount} />
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {interviews.length} interview practice sessions
            </p>
          </GlassCard>
        </StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="flex flex-col items-center justify-center text-center">
          <ProgressRing
            value={summary.preparationIndex}
            size={144}
            label="Preparation Index"
            sublabel={selectedAnalysis?.jobTitle ?? 'All active work'}
          />
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-left text-xs text-blue-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
            <span>{summary.explanation}</span>
          </div>
        </GlassCard>

        <GlassCard className="space-y-6 lg:col-span-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Component Progress Breakdown
            </h2>
            <div className="mt-4">
              <HorizontalMetricBars
                items={[
                  { label: 'Skill Checklist Completion', value: summary.checklistCompletionPct },
                  { label: 'Learning Roadmap Progress', value: summary.roadmapProgressPct },
                  {
                    label: 'Resume Keyword Alignment',
                    value: summary.latestResumeMatchScore ?? 0
                  },
                  {
                    label: 'Mock Interview Practice Avg',
                    value: summary.averageInterviewScore ?? 0
                  }
                ]}
              />
            </div>
          </div>

          <div className="border-t border-white/10 pt-5">
            <h3 className="font-display text-sm font-semibold text-white">
              Interview Practice Score Trend
            </h3>
            {interviewTrend.length > 0 ? (
              <div className="mt-2">
                <InterviewTrendSparkline scores={interviewTrend} />
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                Complete a mock interview in AI Mock Interview Studio to chart your score trend.
              </p>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
