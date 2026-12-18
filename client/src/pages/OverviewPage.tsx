import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileDown,
  Flame,
  Mic,
  Sparkles,
  Target,
  Trash2
} from 'lucide-react';
import {
  AnimatedCounter,
  StaggerGrid,
  StaggerItem
} from '../components/ui/MotionPrimitives';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  GlassCard,
  LoadingSkeleton,
  ProgressRing
} from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { computeReadinessSummary } from '../utils/readinessCalc';
import { getLevelInfo } from '../utils/xpRules';

export function OverviewPage() {
  const { profile } = useAuth();
  const {
    loadingData,
    analyses,
    selectedAnalysis,
    setSelectedAnalysisId,
    roadmaps,
    resumeMatches,
    interviews,
    projects,
    removeRecord
  } = useWorkspace();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const readiness = computeReadinessSummary({
    analysis: selectedAnalysis,
    roadmaps,
    resumeMatches,
    interviews,
    projects
  });

  const levelInfo = getLevelInfo(profile?.xp ?? 0);

  if (loadingData) {
    return <LoadingSkeleton rows={4} />;
  }

  const pipelineSteps = [
    {
      label: 'Decode Job',
      done: analyses.length > 0,
      to: '/dashboard/analyzer',
      icon: Briefcase
    },
    {
      label: 'Match Resume',
      done: resumeMatches.length > 0,
      to: '/dashboard/resume',
      icon: FileCheck2
    },
    {
      label: 'Skill Gap',
      done: readiness.skillsCompleted > 0,
      to: '/dashboard/skill-gap',
      icon: Target
    },
    {
      label: 'Roadmap',
      done: roadmaps.length > 0,
      to: '/dashboard/roadmap',
      icon: Compass
    },
    {
      label: 'Mock Interview',
      done: interviews.length > 0,
      to: '/dashboard/interview',
      icon: Mic
    },
    {
      label: 'Export Report',
      done: analyses.length > 0,
      to: '/dashboard/reports',
      icon: FileDown
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Welcome back, {profile?.displayName || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your job decoding, skill gap closure, roadmap progress, and interview readiness.
          </p>
        </div>
        <Link to="/dashboard/analyzer" className="btn-primary">
          <Sparkles className="h-4 w-4" />
          Decode New Job
        </Link>
      </div>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <GlassCard hover>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Saved Job Analyses</span>
              <Briefcase className="h-4 w-4 text-blue-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-white">
              <AnimatedCounter value={analyses.length} />
            </p>
            <p className="mt-1 truncate text-xs text-slate-400">
              Active: {selectedAnalysis?.jobTitle ?? 'None selected'}
            </p>
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Checklist Skills Done</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-white">
              <AnimatedCounter value={readiness.skillsCompleted} />
              <span className="text-lg text-slate-400">/{readiness.totalSkillsIdentified}</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {readiness.checklistCompletionPct}% of active role checklist
            </p>
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Mock Interviews</span>
              <Mic className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-white">
              <AnimatedCounter value={readiness.interviewPracticeCount} />
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {readiness.averageInterviewScore !== null
                ? `Avg practice score: ${readiness.averageInterviewScore}/100`
                : 'No practice answers evaluated yet'}
            </p>
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Career XP & Streak</span>
              <Flame className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-white">
              <AnimatedCounter value={profile?.xp ?? 0} />{' '}
              <span className="text-base font-normal text-blue-300">XP</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Level {levelInfo.level} • {profile?.streakDays ?? 1} day streak
            </p>
          </GlassCard>
        </StaggerItem>
      </StaggerGrid>

      <GlassCard>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
            Preparation Workflow Pipeline
          </h2>
          <span className="text-xs text-blue-300">
            {pipelineSteps.filter((s) => s.done).length}/{pipelineSteps.length} stages active
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {pipelineSteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <Link
                key={step.label}
                to={step.to}
                className={`group flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-all hover:-translate-y-0.5 ${
                  step.done
                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-blue-400/40'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${
                    step.done
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-white/10 text-slate-400 group-hover:text-blue-300'
                  }`}
                >
                  {step.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className="flex items-center gap-1.5 truncate font-medium">
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{step.label}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </GlassCard>

      {analyses.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-7 w-7" />}
          title="Start by decoding your first job description"
          description="Paste an internship or entry-level job description (or try the built-in AI/ML Intern sample) to unlock skill checklists, resume matching, and personalized roadmaps."
          action={
            <Link to="/dashboard/analyzer" className="btn-primary">
              Go to Job Analyzer
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <GlassCard className="flex flex-col items-center justify-center text-center">
            <ProgressRing
              value={readiness.preparationIndex}
              size={136}
              label="Preparation Index"
              sublabel={selectedAnalysis?.jobTitle}
            />
            <p className="mt-4 text-xs leading-relaxed text-slate-400">{readiness.explanation}</p>
            <Link to="/dashboard/readiness" className="btn-secondary mt-4 w-full text-xs">
              View Readiness Breakdown
            </Link>
          </GlassCard>

          <GlassCard className="lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Saved Job Analyses History
              </h2>
              <Badge variant="blue">{analyses.length} Saved</Badge>
            </div>

            <div className="mt-4 space-y-3">
              <AnimatePresence>
                {analyses.map((item) => {
                  const done = item.checklist.filter((c) => c.completed).length;
                  const isSelected = selectedAnalysis?.id === item.id;
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                        isSelected
                          ? 'border-blue-400/50 bg-blue-500/10 shadow-glow'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedAnalysisId(item.id)}
                        className="flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">{item.jobTitle}</span>
                          <Badge variant="neutral">{item.companyName}</Badge>
                          {item.isSampleData ? <Badge variant="amber">Sample Test Data</Badge> : null}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {done}/{item.checklist.length} checklist skills done •{' '}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </button>

                      <div className="flex items-center gap-2">
                        <Link
                          to="/dashboard/analyzer"
                          onClick={() => setSelectedAnalysisId(item.id)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Inspect
                        </Link>
                        <button
                          type="button"
                          aria-label={`Delete ${item.jobTitle}`}
                          onClick={() => setDeleteId(item.id)}
                          className="rounded-lg border border-white/10 p-2 text-slate-400 transition-colors hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </GlassCard>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Link to="/dashboard/resume" className="glass-card-hover flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <FileCheck2 className="h-5 w-5 text-blue-400" />
            <div>
              <p className="text-sm font-semibold text-white">Resume vs Job Match</p>
              <p className="text-xs text-slate-400">Upload PDF resume for gap breakdown</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link to="/dashboard/roadmap" className="glass-card-hover flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-violet-400" />
            <div>
              <p className="text-sm font-semibold text-white">Learning Roadmap</p>
              <p className="text-xs text-slate-400">Continue your weekly study schedule</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          to="/dashboard/achievements"
          className="glass-card-hover flex items-center justify-between p-4"
        >
          <div className="flex items-center gap-3">
            <Award className="h-5 w-5 text-amber-400" />
            <div>
              <p className="text-sm font-semibold text-white">Badges & Career XP</p>
              <p className="text-xs text-slate-400">
                {profile?.unlockedBadges?.length ?? 0}/6 badges unlocked
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </div>

      <ConfirmModal
        open={deleteId !== null}
        title="Delete Job Analysis?"
        message="This permanently removes this saved job analysis and its checklist from your history."
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await removeRecord('analyses', deleteId);
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
