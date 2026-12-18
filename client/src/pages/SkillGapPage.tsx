import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Plus, Sparkles, Target, Trash2, X } from 'lucide-react';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  GlassCard,
  LoadingSkeleton,
  ProgressRing
} from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiRequest } from '../services/apiClient';
import type { SkillGapResult } from '../types/domain';

export function SkillGapPage() {
  const { profile, updateProfileData } = useAuth();
  const { showToast } = useToast();
  const {
    selectedAnalysis,
    progressSnapshots,
    addSkillGapSnapshot,
    removeRecord
  } = useWorkspace();

  const [currentSkills, setCurrentSkills] = useState<string[]>(profile?.currentSkills ?? []);
  const [partialSkills, setPartialSkills] = useState<string[]>(profile?.partialSkills ?? []);
  const [newSkill, setNewSkill] = useState('');
  const [newPartialSkill, setNewPartialSkill] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setCurrentSkills(profile?.currentSkills ?? []);
    setPartialSkills(profile?.partialSkills ?? []);
  }, [profile?.currentSkills, profile?.partialSkills]);

  const latestGapSnapshot = selectedAnalysis
    ? progressSnapshots.find(
        (s) => s.type === 'skill_gap' && s.analysisId === selectedAnalysis.id
      ) ?? progressSnapshots.find((s) => s.type === 'skill_gap')
    : progressSnapshots.find((s) => s.type === 'skill_gap');

  const quickSuggestedSkills = useMemo(() => {
    if (!selectedAnalysis) return [];
    const existing = new Set(
      [...currentSkills, ...partialSkills].map((s) => s.toLowerCase())
    );
    return Array.from(
      new Set(selectedAnalysis.checklist.map((c) => c.skillName))
    )
      .filter((skill) => !existing.has(skill.toLowerCase()))
      .slice(0, 8);
  }, [selectedAnalysis, currentSkills, partialSkills]);

  const addTag = (kind: 'current' | 'partial', explicitValue?: string) => {
    const val = (explicitValue ?? (kind === 'current' ? newSkill : newPartialSkill)).trim();
    if (!val) return;
    if (kind === 'current') {
      if (!currentSkills.includes(val)) {
        setCurrentSkills((prev) => [...prev, val]);
      }
      if (!explicitValue) setNewSkill('');
    } else {
      if (!partialSkills.includes(val)) {
        setPartialSkills((prev) => [...prev, val]);
      }
      if (!explicitValue) setNewPartialSkill('');
    }
  };

  const handleSaveSkillProfile = async () => {
    setSavingProfile(true);
    try {
      await updateProfileData({ currentSkills, partialSkills });
      showToast('Your skill profile has been updated.', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to update skill profile.',
        'error'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRunGapAnalysis = async () => {
    if (!selectedAnalysis) return;

    const allTech = [
      ...selectedAnalysis.technicalSkills.programmingLanguages,
      ...selectedAnalysis.technicalSkills.frameworks,
      ...selectedAnalysis.technicalSkills.databases,
      ...selectedAnalysis.technicalSkills.tools,
      ...selectedAnalysis.technicalSkills.platforms,
      ...selectedAnalysis.technicalSkills.technicalConcepts
    ];

    const requiredSkills = allTech
      .filter((s) => s.importance === 'mandatory')
      .map((s) => s.name);
    const preferredSkills = allTech
      .filter((s) => s.importance === 'preferred')
      .map((s) => s.name);

    const effectiveRequired =
      requiredSkills.length > 0
        ? requiredSkills
        : selectedAnalysis.checklist.map((c) => c.skillName);

    setAnalyzing(true);
    try {
      await updateProfileData({ currentSkills, partialSkills });
      const result = await apiRequest<SkillGapResult>('/skill-gap/analyze', {
        body: {
          jobTitle: selectedAnalysis.jobTitle,
          requiredSkills: effectiveRequired,
          preferredSkills,
          currentSkills,
          partialSkills
        }
      });
      await addSkillGapSnapshot(selectedAnalysis.id, selectedAnalysis.jobTitle, result);
      showToast('Skill gap report generated and saved!', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Skill gap analysis failed.',
        'error'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  if (!selectedAnalysis) {
    return (
      <EmptyState
        icon={<Target className="h-7 w-7" />}
        title="No target job selected"
        description="Analyze a job description first so we can compare its required skills with your current skill profile."
        action={
          <Link to="/dashboard/analyzer" className="btn-primary">
            Open Job Analyzer
          </Link>
        }
      />
    );
  }

  const gap = latestGapSnapshot?.skillGap;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Skill Gap Analyzer</h1>
        <p className="mt-1 text-sm text-slate-400">
          Edit your current skills and compare them against{' '}
          <span className="font-semibold text-blue-300">{selectedAnalysis.jobTitle}</span>.
        </p>
      </div>

      <GlassCard>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Skills I Already Know
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag('current');
                  }
                }}
                placeholder="e.g., Python, Git, HTML"
                className="input-field"
              />
              <button
                type="button"
                onClick={() => addTag('current')}
                className="btn-secondary shrink-0"
                aria-label="Add known skill"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <AnimatePresence>
                {currentSkills.length > 0 ? (
                  currentSkills.map((s) => (
                    <motion.span
                      key={s}
                      layout
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs text-emerald-200"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentSkills((prev) => prev.filter((item) => item !== s))
                        }
                        aria-label={`Remove ${s}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">No known skills added yet.</span>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Skills Partially Known
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newPartialSkill}
                onChange={(e) => setNewPartialSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag('partial');
                  }
                }}
                placeholder="e.g., SQL, NumPy"
                className="input-field"
              />
              <button
                type="button"
                onClick={() => addTag('partial')}
                className="btn-secondary shrink-0"
                aria-label="Add partial skill"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <AnimatePresence>
                {partialSkills.length > 0 ? (
                  partialSkills.map((s) => (
                    <motion.span
                      key={s}
                      layout
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-xs text-amber-200"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() =>
                          setPartialSkills((prev) => prev.filter((item) => item !== s))
                        }
                        aria-label={`Remove ${s}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">No partial skills added yet.</span>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {quickSuggestedSkills.length > 0 ? (
          <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-[11px] font-medium text-slate-400">
              Quick-add from {selectedAnalysis.jobTitle} (click to mark as known):
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickSuggestedSkills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => addTag('current', skill)}
                  className="inline-flex items-center gap-1 rounded-full border border-blue-400/25 bg-blue-500/10 px-2.5 py-1 text-xs text-blue-200 transition-transform hover:scale-105 hover:bg-blue-500/20"
                >
                  <Plus className="h-3 w-3" />
                  {skill}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={handleSaveSkillProfile}
            disabled={savingProfile}
            className="btn-secondary"
          >
            {savingProfile ? 'Saving...' : 'Save Skill Profile'}
          </button>
          <button
            type="button"
            onClick={handleRunGapAnalysis}
            disabled={analyzing}
            className="btn-primary"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Calculating Gaps...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Run Skill Gap Analysis
              </>
            )}
          </button>
        </div>
      </GlassCard>

      {analyzing ? <LoadingSkeleton rows={3} /> : null}

      {!analyzing && gap ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <GlassCard>
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <ProgressRing
                  value={Math.round(gap.coveragePercent)}
                  size={112}
                  label="Skill Coverage"
                />
                <div className="space-y-2">
                  <h2 className="font-display text-lg font-bold text-white">
                    Gap Summary for {latestGapSnapshot?.jobTitle}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="emerald">{gap.possessedSkills.length} Possessed</Badge>
                    <Badge variant="amber">{gap.partiallyKnownSkills.length} Partial</Badge>
                    <Badge variant="rose">{gap.missingSkills.length} Missing</Badge>
                  </div>
                </div>
              </div>

              {latestGapSnapshot ? (
                <button
                  type="button"
                  onClick={() => setDeleteId(latestGapSnapshot.id)}
                  className="btn-danger text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Report
                </button>
              ) : null}
            </div>
          </GlassCard>

          <div className="grid gap-5 md:grid-cols-3">
            <GlassCard>
              <h3 className="text-sm font-semibold text-emerald-300">Already Possessed</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {gap.possessedSkills.length > 0 ? (
                  gap.possessedSkills.map((s) => (
                    <Badge key={s} variant="emerald">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">None yet</p>
                )}
              </div>
            </GlassCard>

            <GlassCard>
              <h3 className="text-sm font-semibold text-amber-300">Partially Known</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {gap.partiallyKnownSkills.length > 0 ? (
                  gap.partiallyKnownSkills.map((s) => (
                    <Badge key={s} variant="amber">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">None listed</p>
                )}
              </div>
            </GlassCard>

            <GlassCard>
              <h3 className="text-sm font-semibold text-rose-300">Missing Skills</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {gap.missingSkills.length > 0 ? (
                  gap.missingSkills.map((s) => (
                    <Badge key={s} variant="rose">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-emerald-300">All target skills covered!</p>
                )}
              </div>
            </GlassCard>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <GlassCard>
              <h3 className="text-sm font-semibold text-white">High-Priority Gaps</h3>
              <div className="mt-3 space-y-2.5">
                {gap.highPriorityGaps.map((item) => (
                  <div
                    key={item.skill}
                    className="rounded-xl border border-white/10 bg-white/5 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-rose-200">{item.skill}</span>
                      <Badge variant="blue">{item.estimatedEffort}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{item.reason}</p>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard>
              <h3 className="text-sm font-semibold text-white">Suggested Next Learning Steps</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs text-slate-200">
                {gap.suggestedNextSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </GlassCard>
          </div>
        </motion.div>
      ) : null}

      <ConfirmModal
        open={deleteId !== null}
        title="Delete Skill Gap Report?"
        message="This removes the saved skill gap snapshot from your history."
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await removeRecord('progress', deleteId);
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
