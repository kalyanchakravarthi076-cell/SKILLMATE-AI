import { useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileCheck2,
  FileUp,
  Info,
  Loader2,
  Sparkles,
  Trash2
} from 'lucide-react';
import { StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  GlassCard,
  LoadingSkeleton,
  ProgressRing
} from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiRequest } from '../services/apiClient';
import type { ResumeMatchResult } from '../types/domain';

const MAX_BYTES = 5 * 1024 * 1024;

export function ResumeMatcherPage() {
  const { showToast } = useToast();
  const { selectedAnalysis, resumeMatches, addResumeMatch, removeRecord } = useWorkspace();

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [matching, setMatching] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const activeMatch = selectedAnalysis
    ? resumeMatches.find((m) => m.analysisId === selectedAnalysis.id) ?? resumeMatches[0]
    : resumeMatches[0];

  const validateAndAssignFile = (picked: File | null) => {
    if (!picked) {
      setFile(null);
      return false;
    }
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      showToast('Please select a valid PDF file (.pdf).', 'error');
      return false;
    }
    if (picked.size > MAX_BYTES) {
      showToast('Resume PDF must be 5 MB or smaller.', 'error');
      return false;
    }
    setFile(picked);
    return true;
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (!validateAndAssignFile(picked)) {
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndAssignFile(dropped);
  };

  const handleMatchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAnalysis) {
      showToast('Please analyze a job description first.', 'error');
      return;
    }
    if (!file) {
      showToast('Please select a PDF resume to compare.', 'error');
      return;
    }

    setMatching(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('jobTitle', selectedAnalysis.jobTitle);
      formData.append('jobDescription', selectedAnalysis.rawDescription);

      const result = await apiRequest<ResumeMatchResult>('/resume/match', {
        formData
      });
      await addResumeMatch(selectedAnalysis.id, selectedAnalysis.jobTitle, result);
      showToast(`Resume matched against ${selectedAnalysis.jobTitle}!`, 'success');
      setFile(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Resume comparison failed.',
        'error'
      );
    } finally {
      setMatching(false);
    }
  };

  if (!selectedAnalysis) {
    return (
      <EmptyState
        icon={<FileCheck2 className="h-7 w-7" />}
        title="Analyze a job description first"
        description="To compare your resume against employer requirements, decode a job posting in the Job Analyzer first."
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
        <h1 className="font-display text-2xl font-bold text-white">AI Resume vs. Job Matcher</h1>
        <p className="mt-1 text-sm text-slate-400">
          Comparing against{' '}
          <span className="font-semibold text-blue-300">{selectedAnalysis.jobTitle}</span>. PDF
          text is extracted securely in memory and never invented.
        </p>
      </div>

      <GlassCard>
        <form onSubmit={handleMatchSubmit} className="space-y-4">
          <label
            htmlFor="resume-upload"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center transition-all ${
              dragging
                ? 'scale-[1.01] border-blue-400 bg-blue-500/15 shadow-glow'
                : 'border-blue-400/35 bg-blue-500/5 hover:border-blue-400/60 hover:bg-blue-500/10'
            }`}
          >
            <motion.div
              animate={dragging ? { y: -4, scale: 1.1 } : { y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 320 }}
            >
              <FileUp className="h-8 w-8 text-blue-400" />
            </motion.div>
            <p className="mt-3 text-sm font-semibold text-white">
              {file ? file.name : 'Drop or Choose a PDF Resume (max 5 MB)'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Text-based PDFs only • Parsed securely on backend • Discarded after analysis
            </p>
            <input
              id="resume-upload"
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div className="flex justify-end">
            <button type="submit" disabled={!file || matching} className="btn-primary">
              {matching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Extracting & Comparing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Compare Resume with Job
                </>
              )}
            </button>
          </div>
        </form>
      </GlassCard>

      {matching ? <LoadingSkeleton rows={4} /> : null}

      {!matching && activeMatch ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <GlassCard>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 p-5">
                <ProgressRing
                  value={activeMatch.matchScore}
                  size={130}
                  label="Keyword & Skill Alignment"
                  sublabel={activeMatch.fileName}
                />
              </div>

              <div className="space-y-3 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-white">
                    Transparent Score Breakdown
                  </h2>
                  <Badge variant="blue">{activeMatch.jobTitle}</Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-xs text-slate-400">Mandatory Skills Matched</p>
                    <p className="mt-1 font-display text-xl font-bold text-white">
                      {activeMatch.scoreBreakdown.matchedMandatoryCount} /{' '}
                      {activeMatch.scoreBreakdown.totalMandatoryCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-xs text-slate-400">Preferred Skills Matched</p>
                    <p className="mt-1 font-display text-xl font-bold text-white">
                      {activeMatch.scoreBreakdown.matchedPreferredCount} /{' '}
                      {activeMatch.scoreBreakdown.totalPreferredCount}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {activeMatch.scoreBreakdown.formulaExplanation}
                </p>

                <div className="flex items-start gap-2 rounded-xl border border-blue-400/25 bg-blue-500/10 p-3 text-xs text-blue-100">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
                  <span>{activeMatch.disclaimer}</span>
                </div>
              </div>
            </div>
          </GlassCard>

          <StaggerGrid className="grid gap-5 md:grid-cols-2">
            <StaggerItem>
              <GlassCard className="h-full">
                <h3 className="text-sm font-semibold text-emerald-300">Matching Skills Found</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeMatch.matchingSkills.length > 0 ? (
                    activeMatch.matchingSkills.map((s) => (
                      <Badge key={s} variant="emerald">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400">No overlapping skills detected yet.</p>
                  )}
                </div>
              </GlassCard>
            </StaggerItem>

            <StaggerItem>
              <GlassCard className="h-full">
                <h3 className="text-sm font-semibold text-rose-300">Missing Skills</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeMatch.missingSkills.length > 0 ? (
                    activeMatch.missingSkills.map((s) => (
                      <Badge key={s} variant="rose">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-xs text-emerald-300">No missing skills identified!</p>
                  )}
                </div>
              </GlassCard>
            </StaggerItem>

            <StaggerItem>
              <GlassCard className="h-full">
                <h3 className="text-sm font-semibold text-white">Relevant Projects & Experience</h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-slate-300">
                  {[...activeMatch.relevantProjects, ...activeMatch.relevantExperience].length > 0 ? (
                    [...activeMatch.relevantProjects, ...activeMatch.relevantExperience].map(
                      (item, idx) => <li key={idx}>{item}</li>
                    )
                  ) : (
                    <li>No directly matching projects or experience found in uploaded resume.</li>
                  )}
                </ul>
              </GlassCard>
            </StaggerItem>

            <StaggerItem>
              <GlassCard className="h-full">
                <h3 className="text-sm font-semibold text-white">
                  Resume Strengths & Improvement Suggestions
                </h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-slate-300">
                  {activeMatch.strengths.map((s, idx) => (
                    <li key={`str-${idx}`} className="text-emerald-200">
                      Strength: {s}
                    </li>
                  ))}
                  {activeMatch.improvements.map((imp, idx) => (
                    <li key={`imp-${idx}`} className="text-blue-200">
                      Next Step: {imp}
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </StaggerItem>
          </StaggerGrid>
        </motion.div>
      ) : null}

      {resumeMatches.length > 0 ? (
        <GlassCard>
          <h3 className="text-sm font-semibold text-white">Saved Resume Match History</h3>
          <div className="mt-3 space-y-2.5">
            {resumeMatches.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{m.fileName}</span>
                  <span className="mx-2 text-slate-500">•</span>
                  <span className="text-blue-300">{m.jobTitle}</span>
                  <span className="mx-2 text-slate-500">•</span>
                  <span className="font-mono text-emerald-300">{m.matchScore}% match</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteId(m.id)}
                  className="text-slate-400 hover:text-rose-300"
                  aria-label={`Delete match ${m.fileName}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </GlassCard>
      ) : null}

      <ConfirmModal
        open={deleteId !== null}
        title="Delete Resume Match?"
        message="This deletes the saved match report from your history."
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await removeRecord('resumeMatches', deleteId);
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
