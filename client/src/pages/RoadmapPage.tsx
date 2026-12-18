import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckSquare,
  ChevronDown,
  Clock,
  Compass,
  Loader2,
  Sparkles,
  Square,
  Trash2
} from 'lucide-react';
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
import type { RoadmapPayload, SkillLevel } from '../types/domain';

export function RoadmapPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const {
    selectedAnalysis,
    roadmaps,
    addRoadmap,
    toggleRoadmapTask,
    removeRecord
  } = useWorkspace();

  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [targetWeeks, setTargetWeeks] = useState(4);
  const [currentLevel, setCurrentLevel] = useState<SkillLevel>(
    profile?.experienceLevel ?? 'beginner'
  );
  const [generating, setGenerating] = useState(false);
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(null);
  const [collapsedWeeks, setCollapsedWeeks] = useState<Record<number, boolean>>({});
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const activeRoadmap =
    roadmaps.find((r) => r.id === selectedRoadmapId) ??
    (selectedAnalysis
      ? roadmaps.find((r) => r.analysisId === selectedAnalysis.id) ?? roadmaps[0]
      : roadmaps[0]);

  const toggleWeekCollapse = (weekNum: number) => {
    setCollapsedWeeks((prev) => ({ ...prev, [weekNum]: !prev[weekNum] }));
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAnalysis) return;

    const targetSkills = selectedAnalysis.checklist.map((c) => c.skillName);
    setGenerating(true);
    try {
      const payload = await apiRequest<RoadmapPayload>('/roadmap/generate', {
        body: {
          jobTitle: selectedAnalysis.jobTitle,
          currentLevel,
          hoursPerDay,
          targetWeeks,
          currentSkills: profile?.currentSkills ?? [],
          targetSkills: targetSkills.length > 0 ? targetSkills : [selectedAnalysis.jobTitle]
        }
      });
      const saved = await addRoadmap(
        selectedAnalysis.id,
        selectedAnalysis.jobTitle,
        payload
      );
      setSelectedRoadmapId(saved.id);
      showToast('Personalized learning roadmap saved!', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to generate roadmap.',
        'error'
      );
    } finally {
      setGenerating(false);
    }
  };

  if (!selectedAnalysis && roadmaps.length === 0) {
    return (
      <EmptyState
        icon={<Compass className="h-7 w-7" />}
        title="Decode a job before building your roadmap"
        description="Analyze a target job posting first so we can organize a realistic weekly study schedule around its required skills."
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
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Personalized Learning Roadmap
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Generate a realistic study schedule calibrated to your daily study hours and level.
        </p>
      </div>

      {selectedAnalysis ? (
        <GlassCard>
          <form onSubmit={handleGenerate} className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Daily Study Hours
              </label>
              <input
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(Number(e.target.value))}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Target Duration (Weeks)
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={targetWeeks}
                onChange={(e) => setTargetWeeks(Number(e.target.value))}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Current Level
              </label>
              <select
                value={currentLevel}
                onChange={(e) => setCurrentLevel(e.target.value as SkillLevel)}
                className="input-field"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="flex items-end">
              <button type="submit" disabled={generating} className="btn-primary w-full">
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building Plan...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Roadmap
                  </>
                )}
              </button>
            </div>
          </form>
        </GlassCard>
      ) : null}

      {generating ? <LoadingSkeleton rows={4} /> : null}

      {roadmaps.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {roadmaps.map((rm) => (
            <button
              key={rm.id}
              type="button"
              onClick={() => setSelectedRoadmapId(rm.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                activeRoadmap?.id === rm.id
                  ? 'border-blue-400 bg-blue-500/20 text-white shadow-glow'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {rm.title}
            </button>
          ))}
        </div>
      ) : null}

      {!generating && activeRoadmap ? (
        <div className="space-y-5">
          <GlassCard>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-white">
                    {activeRoadmap.title}
                  </h2>
                  <Badge variant="blue">{activeRoadmap.targetWeeks} Weeks</Badge>
                  <Badge variant="violet">{activeRoadmap.hoursPerDay} hrs/day</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-300">{activeRoadmap.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteId(activeRoadmap.id)}
                className="btn-danger text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Roadmap
              </button>
            </div>
          </GlassCard>

          <div className="space-y-4">
            {activeRoadmap.weeks.map((week) => {
              const done = week.dailyTasks.filter((t) => t.completed).length;
              const pct =
                week.dailyTasks.length > 0
                  ? Math.round((done / week.dailyTasks.length) * 100)
                  : 0;
              const isCollapsed = Boolean(collapsedWeeks[week.weekNumber]);

              return (
                <GlassCard key={week.weekNumber}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleWeekCollapse(week.weekNumber)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <motion.span
                        animate={{ rotate: isCollapsed ? -90 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </motion.span>
                      <div>
                        <span className="font-mono text-xs font-semibold text-blue-400">
                          WEEK {week.weekNumber}
                        </span>
                        <h3 className="font-display text-lg font-bold text-white">{week.theme}</h3>
                      </div>
                    </button>
                    <Badge variant={pct === 100 ? 'emerald' : 'blue'}>
                      {done}/{week.dailyTasks.length} tasks ({pct}%)
                    </Badge>
                  </div>

                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        pct === 100
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-blue-500 to-violet-500'
                      }`}
                    />
                  </div>

                  <AnimatePresence initial={false}>
                    {!isCollapsed ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 flex flex-wrap gap-2">
                          {week.objectives.map((obj, idx) => (
                            <Badge key={idx} variant="neutral">
                              {obj}
                            </Badge>
                          ))}
                        </div>

                        <div className="mt-4 space-y-2.5">
                          {week.dailyTasks.map((task) => (
                            <motion.div
                              key={task.id}
                              layout
                              className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                                task.completed
                                  ? 'border-emerald-500/35 bg-emerald-500/10'
                                  : 'border-white/10 bg-white/5 hover:border-white/20'
                              }`}
                            >
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.85 }}
                                onClick={() => void toggleRoadmapTask(activeRoadmap.id, task.id)}
                                aria-label={`Toggle ${task.title}`}
                                className="mt-0.5 text-blue-400"
                              >
                                {task.completed ? (
                                  <CheckSquare className="h-5 w-5 text-emerald-400" />
                                ) : (
                                  <Square className="h-5 w-5 text-slate-400" />
                                )}
                              </motion.button>

                              <div className="flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-blue-300">
                                    {task.dayLabel}
                                  </span>
                                  <span
                                    className={`text-sm font-semibold ${
                                      task.completed ? 'text-emerald-200 line-through' : 'text-white'
                                    }`}
                                  >
                                    {task.title}
                                  </span>
                                  <Badge variant="violet">{task.taskType.replace('_', ' ')}</Badge>
                                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                                    <Clock className="h-3 w-3" /> {task.estimatedMinutes}m
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-300">{task.description}</p>
                              </div>
                            </motion.div>
                          ))}
                        </div>

                        <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
                          <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-3 text-xs">
                            <span className="font-semibold text-violet-200">
                              Weekly Mini-Project:
                            </span>
                            <p className="mt-1 text-slate-200">{week.miniProject}</p>
                          </div>
                          <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-xs">
                            <span className="font-semibold text-blue-200">Revision Task:</span>
                            <p className="mt-1 text-slate-200">{week.revisionTask}</p>
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </GlassCard>
              );
            })}
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={deleteId !== null}
        title="Delete Learning Roadmap?"
        message="This permanently removes this roadmap and its task progress from your history."
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await removeRecord('roadmaps', deleteId);
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
