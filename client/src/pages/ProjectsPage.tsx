import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  CheckSquare,
  Clock,
  FolderGit2,
  Loader2,
  Sparkles,
  Square,
  Trash2
} from 'lucide-react';
import { StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  GlassCard,
  LoadingSkeleton
} from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiRequest } from '../services/apiClient';
import type { RecommendedProject, SavedProjectPlan } from '../types/domain';

export function ProjectsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const {
    selectedAnalysis,
    projects,
    addRecommendedProjects,
    updateProjectPlan,
    removeRecord
  } = useWorkspace();

  const [loading, setLoading] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const handleGenerateProjects = async () => {
    if (!selectedAnalysis) return;

    const requiredSkills = selectedAnalysis.checklist.map((c) => c.skillName);
    const existingSkills = profile?.currentSkills ?? [];
    const existingLower = new Set(existingSkills.map((s) => s.toLowerCase()));
    const missingSkills = requiredSkills.filter((s) => !existingLower.has(s.toLowerCase()));

    setLoading(true);
    try {
      const response = await apiRequest<{ projects: RecommendedProject[] }>(
        '/projects/recommend',
        {
          body: {
            jobTitle: selectedAnalysis.jobTitle,
            experienceLevel: profile?.experienceLevel ?? 'beginner',
            requiredSkills:
              requiredSkills.length > 0 ? requiredSkills : [selectedAnalysis.jobTitle],
            existingSkills,
            missingSkills
          }
        }
      );
      await addRecommendedProjects(
        selectedAnalysis.id,
        selectedAnalysis.jobTitle,
        response.projects
      );
      showToast('Recommended portfolio projects saved!', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to recommend projects.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleMilestone = async (plan: SavedProjectPlan, milestone: string) => {
    const exists = plan.completedMilestones.includes(milestone);
    const nextMilestones = exists
      ? plan.completedMilestones.filter((m) => m !== milestone)
      : [...plan.completedMilestones, milestone];

    const allDone =
      nextMilestones.length >= plan.project.implementationMilestones.length;
    const nextStatus: SavedProjectPlan['status'] = allDone
      ? 'completed'
      : nextMilestones.length > 0
        ? 'in_progress'
        : 'recommended';

    await updateProjectPlan(plan.id, nextStatus, nextMilestones);
  };

  if (!selectedAnalysis && projects.length === 0) {
    return (
      <EmptyState
        icon={<FolderGit2 className="h-7 w-7" />}
        title="Analyze a job first to get tailored project ideas"
        description="Once a target role is decoded, SKILLMATE AI recommends beginner-friendly and portfolio projects that close your skill gaps."
        action={
          <Link to="/dashboard/analyzer" className="btn-primary">
            Open Job Analyzer
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Project Recommendation Engine
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Hands-on portfolio builds matched to{' '}
            <span className="font-semibold text-blue-300">
              {selectedAnalysis?.jobTitle ?? 'your target roles'}
            </span>
            .
          </p>
        </div>

        {selectedAnalysis ? (
          <button
            type="button"
            onClick={handleGenerateProjects}
            disabled={loading}
            className="btn-primary"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Designing Projects...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Recommend Portfolio Projects
              </>
            )}
          </button>
        ) : null}
      </div>

      {loading ? <LoadingSkeleton rows={4} /> : null}

      {!loading && projects.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 className="h-7 w-7" />}
          title="No project plans generated yet"
          description="Click Recommend Portfolio Projects above to generate practical project milestones tailored to your missing skills."
        />
      ) : null}

      <StaggerGrid className="grid gap-5 lg:grid-cols-2">
        {projects.map((plan) => {
          const totalMilestones = plan.project.implementationMilestones.length;
          const pct =
            totalMilestones > 0
              ? Math.round((plan.completedMilestones.length / totalMilestones) * 100)
              : 0;

          return (
            <StaggerItem key={plan.id}>
              <GlassCard
                hover
                className={`flex h-full flex-col justify-between ${
                  plan.status === 'completed' ? 'border-emerald-400/35' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            plan.project.difficulty === 'beginner'
                              ? 'emerald'
                              : plan.project.difficulty === 'intermediate'
                                ? 'blue'
                                : 'violet'
                          }
                        >
                          {plan.project.difficulty}
                        </Badge>
                        <Badge
                          variant={
                            plan.status === 'completed'
                              ? 'emerald'
                              : plan.status === 'in_progress'
                                ? 'amber'
                                : 'neutral'
                          }
                        >
                          {plan.status.replace('_', ' ')}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="h-3.5 w-3.5" /> ~{plan.project.estimatedHours}h
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-lg font-bold text-white">
                        {plan.project.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteId(plan.id)}
                      aria-label={`Delete ${plan.project.title}`}
                      className="text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {plan.project.problemStatement}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {plan.project.technologiesRequired.map((tech) => (
                      <Badge key={tech} variant="blue">
                        {tech}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">
                        Implementation Milestones
                      </span>
                      <span className="font-mono text-blue-300">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className={`h-full rounded-full ${
                          pct === 100
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-blue-500 to-violet-500'
                        }`}
                      />
                    </div>
                    <div className="mt-2.5 space-y-2">
                      {plan.project.implementationMilestones.map((m) => {
                        const checked = plan.completedMilestones.includes(m);
                        return (
                          <motion.button
                            key={m}
                            type="button"
                            whileTap={{ scale: 0.99 }}
                            onClick={() => void toggleMilestone(plan, m)}
                            className="flex w-full items-start gap-2.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-xs transition-colors hover:border-white/20"
                          >
                            {checked ? (
                              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            <span
                              className={checked ? 'text-emerald-200 line-through' : 'text-slate-200'}
                            >
                              {m}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
                  <span className="text-slate-400">
                    <strong>Outcome:</strong> {plan.project.expectedOutcome}
                  </span>
                  {plan.status !== 'completed' ? (
                    <button
                      type="button"
                      onClick={() =>
                        void updateProjectPlan(
                          plan.id,
                          'completed',
                          plan.project.implementationMilestones
                        )
                      }
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      Mark Complete
                    </button>
                  ) : null}
                </div>
              </GlassCard>
            </StaggerItem>
          );
        })}
      </StaggerGrid>

      <ConfirmModal
        open={deleteId !== null}
        title="Delete Project Plan?"
        message="This removes the recommended project and its milestone progress from your history."
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await removeRecord('projects', deleteId);
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
