import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Eraser, Send, Sparkles } from 'lucide-react';
import { Badge, GlassCard } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiRequest } from '../services/apiClient';
import type { ChatMessage } from '../types/domain';

const STARTER_PROMPTS = [
  'Which skill from my target role should I learn first and why?',
  'How can I improve my resume for this role without exaggerating?',
  'Give me a 30-minute study focus for today based on my missing skills.',
  'What interview mistakes do beginners make for this job?'
];

export function ChatbotPage() {
  const { showToast } = useToast();
  const { selectedAnalysis, resumeMatches, roadmaps, projects } = useWorkspace();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [followUps, setFollowUps] = useState<string[]>(STARTER_PROMPTS);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth'
    });
  }, [messages, sending]);

  const buildContext = () => {
    if (!selectedAnalysis) return undefined;
    const latestMatch = resumeMatches.find((m) => m.analysisId === selectedAnalysis.id);
    const activeRoadmap = roadmaps.find((r) => r.analysisId === selectedAnalysis.id);
    const roleProjects = projects.filter((p) => p.analysisId === selectedAnalysis.id);

    return {
      jobTitle: selectedAnalysis.jobTitle,
      requiredSkills: selectedAnalysis.checklist.map((c) => c.skillName).slice(0, 30),
      missingSkills: latestMatch?.missingSkills.slice(0, 20),
      resumeScore: latestMatch?.matchScore,
      roadmapSummary: activeRoadmap?.summary,
      recommendedProjects: roleProjects.map((p) => p.project.title).slice(0, 10)
    };
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = { role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const response = await apiRequest<{
        reply: string;
        suggestedFollowUps: string[];
      }>('/chat', {
        body: {
          message: trimmed,
          history: messages.slice(-12),
          context: buildContext()
        }
      });

      setMessages([...nextHistory, { role: 'assistant', content: response.reply }]);
      if (response.suggestedFollowUps.length > 0) {
        setFollowUps(response.suggestedFollowUps);
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'SKILLMATE AI ASSISTANT failed to respond.',
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-white">
              SKILLMATE AI ASSISTANT
            </h1>
            {selectedAnalysis ? (
              <Badge variant="blue">Context: {selectedAnalysis.jobTitle}</Badge>
            ) : (
              <Badge variant="neutral">General Career Mode</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Ask grounded questions about your selected job description, missing skills, roadmap, or
            interview prep.
          </p>
        </div>

        {messages.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setFollowUps(STARTER_PROMPTS);
            }}
            className="btn-secondary text-xs"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear Conversation
          </button>
        ) : null}
      </div>

      <GlassCard className="flex h-[540px] flex-col justify-between">
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex h-full flex-col items-center justify-center text-center"
            >
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 text-blue-300 shadow-glow"
              >
                <Bot className="h-6 w-6" />
              </motion.div>
              <h2 className="mt-3 font-display text-base font-semibold text-white">
                How can I help your prep today?
              </h2>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Pick a starter prompt below or ask anything about your decoded role and study plan.
              </p>
            </motion.div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => (
                <motion.div
                  key={`${msg.role}-${idx}`}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.22 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-glow'
                        : 'border border-white/10 bg-white/5 text-slate-100'
                    }`}
                  >
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider opacity-70">
                      {msg.role === 'user' ? 'You' : 'SKILLMATE AI ASSISTANT'}
                    </p>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}

          {sending ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs text-blue-200"
            >
              <span>SKILLMATE AI ASSISTANT is thinking</span>
              <span className="flex gap-1">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 0.75, repeat: Infinity, delay: dot * 0.15 }}
                    className="h-1.5 w-1.5 rounded-full bg-blue-400"
                  />
                ))}
              </span>
            </motion.div>
          ) : null}
        </div>

        <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
          <div className="flex flex-wrap gap-2">
            {followUps.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/25 bg-blue-500/10 px-3 py-1 text-xs text-blue-200 transition-all hover:scale-[1.02] hover:bg-blue-500/20 disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3" />
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about required skills, roadmap tasks, or interview prep..."
              className="input-field"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="btn-primary shrink-0"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </GlassCard>
    </div>
  );
}
