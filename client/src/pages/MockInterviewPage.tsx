import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Info,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2
} from 'lucide-react';
import { HorizontalMetricBars } from '../components/ReadinessCharts';
import { PulseBeacon } from '../components/ui/MotionPrimitives';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  GlassCard,
  LoadingSkeleton
} from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { apiRequest } from '../services/apiClient';
import type {
  InterviewEvaluateResult,
  InterviewMode,
  InterviewQuestionResult
} from '../types/domain';

const MODES: Array<{ id: InterviewMode; label: string; desc: string }> = [
  { id: 'beginner', label: 'Beginner', desc: 'Supportive foundational concepts' },
  { id: 'technical', label: 'Technical', desc: 'Core tools & problem-solving' },
  { id: 'job_specific', label: 'Job-Specific', desc: 'Role responsibilities & stack' },
  { id: 'scenario', label: 'Scenario', desc: 'Workplace situation reasoning' },
  { id: 'hr', label: 'HR / Behavioral', desc: 'Teamwork, growth & motivation' }
];

export function MockInterviewPage() {
  const { showToast } = useToast();
  const { selectedAnalysis, interviews, addInterviewSession, removeRecord } = useWorkspace();

  const [mode, setMode] = useState<InterviewMode>('beginner');
  const [questionData, setQuestionData] = useState<InterviewQuestionResult | null>(null);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<InterviewEvaluateResult | null>(null);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const speech = useSpeechRecognition((spokenText) => {
    setAnswer((prev) => (prev ? `${prev} ${spokenText}` : spokenText));
  });

  if (!selectedAnalysis) {
    return (
      <EmptyState
        icon={<Mic className="h-7 w-7" />}
        title="Select a target role to start practicing"
        description="Analyze a job description first so SKILLMATE AI can tailor mock interview questions to its actual requirements."
        action={
          <Link to="/dashboard/analyzer" className="btn-primary">
            Open Job Analyzer
          </Link>
        }
      />
    );
  }

  const handleNewQuestion = async () => {
    setLoadingQuestion(true);
    setEvaluation(null);
    setAnswer('');
    try {
      const skills = selectedAnalysis.checklist.map((c) => c.skillName);
      const previousQuestions = interviews.slice(0, 8).map((iv) => iv.question);
      const result = await apiRequest<InterviewQuestionResult>('/interview/question', {
        body: {
          mode,
          jobTitle: selectedAnalysis.jobTitle,
          skills,
          previousQuestions
        }
      });
      setQuestionData(result);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not generate interview question.',
        'error'
      );
    } finally {
      setLoadingQuestion(false);
    }
  };

  const handleEvaluate = async (e: FormEvent) => {
    e.preventDefault();
    if (!questionData) return;
    if (answer.trim().length < 5) {
      showToast('Please write or speak a fuller answer before submitting.', 'error');
      return;
    }

    setEvaluating(true);
    try {
      const evalResult = await apiRequest<InterviewEvaluateResult>('/interview/evaluate', {
        body: {
          mode,
          jobTitle: selectedAnalysis.jobTitle,
          question: questionData.question,
          answer: answer.trim(),
          focusSkill: questionData.focusSkill
        }
      });
      setEvaluation(evalResult);
      await addInterviewSession({
        analysisId: selectedAnalysis.id,
        jobTitle: selectedAnalysis.jobTitle,
        mode,
        question: questionData.question,
        focusSkill: questionData.focusSkill,
        answer: answer.trim(),
        evaluation: evalResult
      });
      showToast('Answer evaluated and saved to your practice history!', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Evaluation failed. Please retry.',
        'error'
      );
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">AI Mock Interview Studio</h1>
        <p className="mt-1 text-sm text-slate-400">
          Practice for{' '}
          <span className="font-semibold text-blue-300">{selectedAnalysis.jobTitle}</span> with text
          or optional voice input and receive structured rubric coaching.
        </p>
      </div>

      <GlassCard>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Choose Interview Style
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`relative overflow-hidden rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-blue-400/70 text-white'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="interviewModeActive"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    className="absolute inset-0 bg-blue-500/20 shadow-glow"
                  />
                ) : null}
                <div className="relative z-10">
                  <p className="text-sm font-semibold text-white">{m.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleNewQuestion}
            disabled={loadingQuestion}
            className="btn-primary"
          >
            {loadingQuestion ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing Question...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {questionData ? 'Next Question' : 'Start Practice Question'}
              </>
            )}
          </button>
        </div>
      </GlassCard>

      {loadingQuestion ? <LoadingSkeleton rows={3} /> : null}

      <AnimatePresence mode="wait">
        {!loadingQuestion && questionData ? (
          <motion.div
            key={questionData.question}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <GlassCard>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="blue">{mode.replace('_', ' ')}</Badge>
                <Badge variant="violet">Focus: {questionData.focusSkill}</Badge>
                <Badge variant="neutral">{questionData.difficulty}</Badge>
              </div>

              <h2 className="mt-3 font-display text-lg font-semibold text-white">
                {questionData.question}
              </h2>

              {questionData.hints.length > 0 ? (
                <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-300">
                  <strong className="text-blue-300">Hints:</strong>{' '}
                  {questionData.hints.join(' • ')}
                </div>
              ) : null}

              <form onSubmit={handleEvaluate} className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="interview-answer" className="text-xs font-medium text-slate-300">
                    Your Answer
                  </label>
                  {speech.supported ? (
                    <button
                      type="button"
                      onClick={speech.toggleListening}
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                        speech.isListening
                          ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      {speech.isListening ? (
                        <>
                          <PulseBeacon color="rose" />
                          <MicOff className="h-3.5 w-3.5" />
                          <span>Stop Voice Input</span>
                          <span className="flex items-end gap-0.5">
                            {[0, 1, 2].map((bar) => (
                              <motion.span
                                key={bar}
                                animate={{ height: ['4px', '12px', '4px'] }}
                                transition={{
                                  duration: 0.65,
                                  repeat: Infinity,
                                  delay: bar * 0.15
                                }}
                                className="w-0.5 rounded-full bg-rose-300"
                              />
                            ))}
                          </span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" /> Dictate Answer
                        </>
                      )}
                    </button>
                  ) : null}
                </div>

                <textarea
                  id="interview-answer"
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Explain your thinking clearly with concrete steps or examples..."
                  className="input-field resize-y"
                />

                <div className="flex justify-end">
                  <button type="submit" disabled={evaluating} className="btn-primary">
                    {evaluating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Evaluating Answer...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Submit for Feedback
                      </>
                    )}
                  </button>
                </div>
              </form>
            </GlassCard>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {evaluating ? <LoadingSkeleton rows={3} /> : null}

      <AnimatePresence>
        {!evaluating && evaluation ? (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <GlassCard>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-white">
                  Coaching Feedback & Rubric
                </h3>
                <Badge variant="emerald">Practice Score: {evaluation.overallScore} / 100</Badge>
              </div>

              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <HorizontalMetricBars
                  items={[
                    { label: 'Relevance', value: evaluation.rubric.relevance, max: 20 },
                    {
                      label: 'Conceptual Understanding',
                      value: evaluation.rubric.conceptualUnderstanding,
                      max: 20
                    },
                    { label: 'Clarity', value: evaluation.rubric.clarity, max: 20 },
                    { label: 'Completeness', value: evaluation.rubric.completeness, max: 20 },
                    {
                      label: 'Practical Reasoning',
                      value: evaluation.rubric.practicalReasoning,
                      max: 20
                    }
                  ]}
                />

                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3">
                    <p className="font-semibold text-emerald-200">What Worked Well</p>
                    <ul className="mt-1 list-disc pl-4 text-slate-200">
                      {evaluation.strengths.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3">
                    <p className="font-semibold text-amber-200">Suggested Improvements</p>
                    <ul className="mt-1 list-disc pl-4 text-slate-200">
                      {evaluation.improvements.map((imp, idx) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-200">
                <p className="font-semibold text-blue-300">Example Strong Answer Outline</p>
                <p className="mt-1 leading-relaxed">{evaluation.sampleStrongOutline}</p>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-xs text-blue-100">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
                <span>{evaluation.disclaimer}</span>
              </div>
            </GlassCard>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {interviews.length > 0 ? (
        <GlassCard>
          <h3 className="text-sm font-semibold text-white">Saved Interview Practice History</h3>
          <div className="mt-3 space-y-2.5">
            {interviews.map((iv) => (
              <div
                key={iv.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="blue">{iv.mode}</Badge>
                    <span className="font-semibold text-white">{iv.question}</span>
                  </div>
                  <p className="mt-1 text-slate-400">
                    {iv.jobTitle} • Score {iv.evaluation.overallScore}/100 •{' '}
                    {new Date(iv.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteId(iv.id)}
                  aria-label="Delete interview entry"
                  className="text-slate-400 hover:text-rose-300"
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
        title="Delete Practice Interview?"
        message="This permanently removes this interview evaluation from your history."
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await removeRecord('interviews', deleteId);
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
