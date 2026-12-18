import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Briefcase,
  CheckSquare,
  FlaskConical,
  Loader2,
  Sparkles,
  Square,
  Trash2,
  Wrench
} from 'lucide-react';
import { AnimatedTabs } from '../components/ui/MotionPrimitives';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  GlassCard,
  LoadingSkeleton
} from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiRequest } from '../services/apiClient';
import type { JobAnalysisPayload, SkillItem } from '../types/domain';
import { SAMPLE_AIML_INTERN_JD, SAMPLE_JD_NOTE } from '../utils/sampleJobData';

type ResultTab = 'role' | 'skills' | 'checklist';

export function JobAnalyzerPage() {
  const { showToast } = useToast();
  const {
    analyses,
    selectedAnalysis,
    setSelectedAnalysisId,
    addJobAnalysis,
    toggleChecklistItem,
    removeRecord
  } = useWorkspace();

  const [jobDescription, setJobDescription] = useState('');
  const [isSampleInput, setIsSampleInput] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<ResultTab>('role');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const handleLoadSample = () => {
    setJobDescription(SAMPLE_AIML_INTERN_JD);
    setIsSampleInput(true);
    showToast('Loaded sample AI/ML Intern job description for testing.', 'info');
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = jobDescription.trim();
    if (trimmed.length < 30) {
      showToast('Please paste a job description with at least 30 characters.', 'error');
      return;
    }

    setAnalyzing(true);
    try {
      const result = await apiRequest<JobAnalysisPayload>('/analyze/job', {
        body: { jobDescription: trimmed }
      });
      await addJobAnalysis(result, trimmed, isSampleInput);
      showToast(`Decoded "${result.jobTitle}" and saved!`, 'success');
      setActiveTab('role');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to analyze job description.',
        'error'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const renderSkillGroup = (title: string, items: SkillItem[]) => {
    if (items.length === 0) return null;
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-blue-400/25">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-300">{title}</h4>
        <div className="mt-3 space-y-2.5">
          {items.map((skill) => (
            <div
              key={`${title}-${skill.name}`}
              className="flex flex-wrap items-start justify-between gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-white">{skill.name}</p>
                <p className="text-xs text-slate-400">{skill.evidence}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant={skill.importance === 'mandatory' ? 'rose' : 'blue'}>
                  {skill.importance}
                </Badge>
                <Badge variant="neutral">{skill.level}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const checklistDone = selectedAnalysis
    ? selectedAnalysis.checklist.filter((c) => c.completed).length
    : 0;
  const checklistTotal = selectedAnalysis?.checklist.length ?? 0;
  const checklistPct = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Job Description Analyzer & Role Decoder
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Paste any job or internship posting to extract requirements, simple English explanations,
            and a prioritized skill checklist.
          </p>
        </div>
        <button type="button" onClick={handleLoadSample} className="btn-secondary">
          <FlaskConical className="h-4 w-4 text-amber-300" />
          Load Sample AI/ML Intern JD
        </button>
      </div>

      <GlassCard>
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="jd-input" className="text-xs font-semibold text-slate-200">
                Job or Internship Description
              </label>
              <span className="text-xs text-slate-400">
                {jobDescription.length} / 25,000 characters
              </span>
            </div>
            <textarea
              id="jd-input"
              rows={8}
              value={jobDescription}
              onChange={(e) => {
                setJobDescription(e.target.value);
                setIsSampleInput(false);
              }}
              placeholder="Paste the full job requirements, responsibilities, and qualifications here..."
              className="input-field resize-y font-sans leading-relaxed"
            />
          </div>

          {isSampleInput ? (
            <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {SAMPLE_JD_NOTE}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              Grounded extraction: analyzes strictly from the text you supply.
            </p>
            <button type="submit" disabled={analyzing} className="btn-primary">
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Decoding Job...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Job
                </>
              )}
            </button>
          </div>
        </form>
      </GlassCard>

      {analyzing ? <LoadingSkeleton rows={4} /> : null}

      {!analyzing && !selectedAnalysis ? (
        <EmptyState
          icon={<Briefcase className="h-7 w-7" />}
          title="No job analysis selected yet"
          description="Submit a job description above or load the sample AI/ML Intern posting to view the role breakdown, skill categories, and checklist."
        />
      ) : null}

      {!analyzing && selectedAnalysis ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <GlassCard>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-white">
                    {selectedAnalysis.jobTitle}
                  </h2>
                  <Badge variant="blue">{selectedAnalysis.companyName}</Badge>
                  <Badge variant="violet">{selectedAnalysis.experienceLevel}</Badge>
                  {selectedAnalysis.isSampleData ? (
                    <Badge variant="amber">Sample Test Data</Badge>
                  ) : null}
                </div>
                <p className="mt-2 text-xs text-slate-400">{selectedAnalysis.groundingNote}</p>
              </div>

              <button
                type="button"
                onClick={() => setDeleteTargetId(selectedAnalysis.id)}
                className="btn-danger text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Analysis
              </button>
            </div>

            <div className="mt-5 border-b border-white/10 pb-4">
              <AnimatedTabs
                layoutGroupId="jobAnalyzerResultTabs"
                activeId={activeTab}
                onChange={setActiveTab}
                tabs={[
                  {
                    id: 'role',
                    label: 'Role Explanation (Module 2)',
                    icon: <BookOpen className="h-3.5 w-3.5" />
                  },
                  {
                    id: 'skills',
                    label: 'Technical & Soft Skills (Module 3)',
                    icon: <Wrench className="h-3.5 w-3.5" />
                  },
                  {
                    id: 'checklist',
                    label: `Learning Checklist (${checklistDone}/${checklistTotal})`,
                    icon: <CheckSquare className="h-3.5 w-3.5" />
                  }
                ]}
              />
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'role' ? (
                <motion.div
                  key="tab-role"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="mt-5 space-y-4"
                >
                  <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                      What This Job Actually Means
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-100">
                      {selectedAnalysis.roleExplanation.whatJobMeans}
                    </p>
                    <p className="mt-3 text-xs text-blue-200">
                      <strong>Beginner Summary:</strong>{' '}
                      {selectedAnalysis.roleExplanation.beginnerSummary}
                    </p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        What You Do Daily
                      </h4>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-slate-200">
                        {selectedAnalysis.roleExplanation.dailyWork.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Main Responsibilities
                      </h4>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-slate-200">
                        {selectedAnalysis.roleExplanation.mainResponsibilities.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Required Knowledge
                      </h4>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-slate-200">
                        {selectedAnalysis.roleExplanation.requiredKnowledge.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Who Is Suitable For This Role
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-slate-200">
                        {selectedAnalysis.roleExplanation.suitableFor}
                      </p>
                      {selectedAnalysis.requiredQualifications.length > 0 ? (
                        <div className="mt-3">
                          <p className="text-xs font-medium text-slate-400">
                            Stated Qualifications:
                          </p>
                          <ul className="mt-1 list-disc pl-4 text-xs text-slate-300">
                            {selectedAnalysis.requiredQualifications.map((q, idx) => (
                              <li key={idx}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              ) : activeTab === 'skills' ? (
                <motion.div
                  key="tab-skills"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="mt-5 space-y-5"
                >
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderSkillGroup(
                      'Programming Languages',
                      selectedAnalysis.technicalSkills.programmingLanguages
                    )}
                    {renderSkillGroup('Frameworks', selectedAnalysis.technicalSkills.frameworks)}
                    {renderSkillGroup('Databases', selectedAnalysis.technicalSkills.databases)}
                    {renderSkillGroup('Tools', selectedAnalysis.technicalSkills.tools)}
                    {renderSkillGroup('Platforms', selectedAnalysis.technicalSkills.platforms)}
                    {renderSkillGroup(
                      'Technical Concepts',
                      selectedAnalysis.technicalSkills.technicalConcepts
                    )}
                  </div>

                  <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-violet-300">
                      Soft Skills & Workplace Competencies
                    </h4>
                    {selectedAnalysis.softSkills.length > 0 ? (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {selectedAnalysis.softSkills.map((soft) => (
                          <div
                            key={soft.name}
                            className="rounded-lg border border-white/10 bg-black/20 p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium text-white">{soft.name}</span>
                              <Badge variant={soft.importance === 'mandatory' ? 'rose' : 'violet'}>
                                {soft.importance}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-slate-300">{soft.context}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-400">
                        No explicit soft skills were mentioned in this posting.
                      </p>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="tab-checklist"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="mt-5 space-y-4"
                >
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">Checklist Progress</span>
                      <span className="font-mono text-blue-300">
                        {checklistDone}/{checklistTotal} ({checklistPct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        animate={{ width: `${checklistPct}%` }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {selectedAnalysis.checklist.map((item) => (
                      <motion.div
                        key={item.id}
                        layout
                        className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                          item.completed
                            ? 'border-emerald-500/35 bg-emerald-500/10'
                            : 'border-white/10 bg-white/5 hover:border-white/20'
                        }`}
                      >
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          aria-label={`Mark ${item.skillName} completed`}
                          onClick={() => void toggleChecklistItem(selectedAnalysis.id, item.id)}
                          className="mt-0.5 text-blue-400 hover:text-blue-300"
                        >
                          {item.completed ? (
                            <CheckSquare className="h-5 w-5 text-emerald-400" />
                          ) : (
                            <Square className="h-5 w-5 text-slate-400" />
                          )}
                        </motion.button>

                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                item.completed ? 'text-emerald-200 line-through' : 'text-white'
                              }`}
                            >
                              {item.skillName}
                            </span>
                            <Badge
                              variant={
                                item.priority === 'high'
                                  ? 'rose'
                                  : item.priority === 'medium'
                                    ? 'amber'
                                    : 'neutral'
                              }
                            >
                              {item.priority} priority
                            </Badge>
                            <Badge variant="blue">{item.level}</Badge>
                            <Badge variant="neutral">{item.category}</Badge>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-300">
                            <strong>Why important:</strong> {item.whyImportant}
                          </p>
                          <p className="mt-1 text-xs text-blue-300">
                            <strong>Practice activity:</strong> {item.practicalActivity}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </GlassCard>

          {analyses.length > 1 ? (
            <GlassCard>
              <h3 className="text-sm font-semibold text-white">Switch Saved Analysis</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {analyses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAnalysisId(a.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                      a.id === selectedAnalysis.id
                        ? 'border-blue-400 bg-blue-500/20 text-white shadow-glow'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {a.jobTitle}
                  </button>
                ))}
              </div>
            </GlassCard>
          ) : null}
        </motion.div>
      ) : null}

      <ConfirmModal
        open={deleteTargetId !== null}
        title="Delete Saved Job Analysis?"
        message="This removes the selected job description analysis from your history."
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={async () => {
          if (deleteTargetId) {
            await removeRecord('analyses', deleteTargetId);
          }
          setDeleteTargetId(null);
        }}
      />
    </div>
  );
}
