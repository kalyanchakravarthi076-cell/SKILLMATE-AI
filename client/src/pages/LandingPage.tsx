import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileDown,
  GitBranch,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
  Zap
} from 'lucide-react';
import { PulseBeacon } from '../components/ui/MotionPrimitives';
import { ProgressRing } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Paste Any Job Description',
    desc: 'Drop an internship or full-time posting. Gemini translates jargon into plain-English duties and prioritized skills.'
  },
  {
    step: '02',
    title: 'Match Resume & Spot Gaps',
    desc: 'Upload your PDF resume securely. Inspect matching vs. missing skills with transparent score math.'
  },
  {
    step: '03',
    title: 'Train, Build & Export Report',
    desc: 'Follow a week-wise study roadmap, practice AI mock interviews, build projects, and download a full PDF report.'
  }
];

const FEATURE_HIGHLIGHTS = [
  {
    icon: Briefcase,
    title: 'Job Decoder & Role Explainer',
    desc: 'Breaks down dense JDs into beginner-friendly daily workflows.'
  },
  {
    icon: FileCheck2,
    title: 'Resume vs. Job Matcher',
    desc: 'Secure PDF text extraction with grounded skill overlap analysis.'
  },
  {
    icon: Target,
    title: 'Skill Gap & Checklist',
    desc: 'Track possessed, partial, and missing skills with backend sync.'
  },
  {
    icon: Compass,
    title: 'Personalized Roadmap',
    desc: 'Hour-calibrated weekly and daily schedules with mini-projects.'
  },
  {
    icon: GitBranch,
    title: 'Skill Dependency Map',
    desc: 'Interactive visual graph mapping prerequisites and learning order.'
  },
  {
    icon: Mic,
    title: 'AI Mock Interview',
    desc: 'Technical, HR, scenario, and beginner rounds with 5-axis rubric feedback.'
  },
  {
    icon: Bot,
    title: 'SKILLMATE AI Assistant',
    desc: 'Context-grounded career chatbot connected to your saved plans.'
  },
  {
    icon: Award,
    title: 'XP, Streaks & PDF Export',
    desc: 'Stay consistent and export clean multi-page readiness reports.'
  }
];

const STACK_ITEMS = [
  'Google AI Studio & Gemini API',
  'Firebase Authentication & Local Session Fallback',
  'Cloud Firestore & Express Backend Persistence',
  'Google Cloud Run & Structured Logging',
  'Cloud Secret Manager & Cloud Build',
  'React + TypeScript + Tailwind + Framer Motion'
];

const PREVIEW_SKILLS = [
  { name: 'Python', status: 'Matched', tone: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200' },
  { name: 'Pandas & NumPy', status: 'In Roadmap', tone: 'border-blue-400/35 bg-blue-500/15 text-blue-200' },
  { name: 'SQL Joins', status: 'Partial', tone: 'border-amber-400/35 bg-amber-500/15 text-amber-200' },
  { name: 'ML Evaluation', status: 'Next Focus', tone: 'border-violet-400/35 bg-violet-500/15 text-violet-200' }
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050814]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <motion.div
              whileHover={{ rotate: 10, scale: 1.06 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-glow"
            >
              <Sparkles className="h-5 w-5 text-white" />
            </motion.div>
            <div>
              <span className="font-display text-base font-bold tracking-tight text-white">
                SKILLMATE AI
              </span>
              <span className="ml-2 hidden rounded-full border border-blue-400/30 bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-300 sm:inline">
                MRVTC HACK DAY 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="#how-it-works"
              className="hidden text-sm text-slate-300 transition-colors hover:text-white sm:inline"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hidden text-sm text-slate-300 transition-colors hover:text-white sm:inline"
            >
              Features
            </a>
            <Link to={user ? '/dashboard' : '/auth'} className="btn-primary">
              {user ? 'Open Dashboard' : 'Get Started'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
          <div className="mx-auto max-w-6xl">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="text-center lg:col-span-7 lg:text-left"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-200">
                  <PulseBeacon color="violet" />
                  <ShieldCheck className="h-3.5 w-3.5 text-violet-300" />
                  Grounded AI Career Co-Pilot — Gemini + Full-Stack Backend
                </span>

                <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-6xl">
                  Decode Jobs. Discover Skills.{' '}
                  <span className="gradient-text">Build Your Career.</span>
                </h1>

                <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
                  SKILLMATE AI turns dense job postings into plain-English expectations, honest
                  resume gap comparisons, animated skill dependency maps, AI mock interviews, and
                  personalized weekly roadmaps.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
                  <Link
                    to={user ? '/dashboard' : '/auth'}
                    className="btn-primary px-6 py-3 text-base"
                  >
                    {user ? 'Go to Workspace' : 'Launch Workspace'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a href="#features" className="btn-secondary px-6 py-3 text-base">
                    Explore 14 Modules
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-5"
              >
                <div className="glass-card relative overflow-hidden border-blue-400/25 p-5 shadow-glow">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <PulseBeacon color="emerald" />
                      <span className="font-mono text-xs font-semibold text-blue-200">
                        LIVE ROLE PIPELINE
                      </span>
                    </div>
                    <span className="rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-blue-200">
                      AI/ML Intern
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <ProgressRing
                      value={78}
                      size={104}
                      label="Readiness Index"
                      sublabel="Transparent formula"
                    />
                    <div className="flex-1 space-y-2">
                      {PREVIEW_SKILLS.map((skill, idx) => (
                        <motion.div
                          key={skill.name}
                          initial={{ opacity: 0, x: 16 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.35, delay: 0.25 + idx * 0.09 }}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs"
                        >
                          <span className="font-medium text-white">{skill.name}</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${skill.tone}`}>
                            {skill.status}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="mt-4 flex items-center justify-between rounded-xl border border-violet-400/25 bg-gradient-to-r from-blue-500/10 to-violet-500/15 px-3.5 py-2.5 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 text-slate-200">
                      <Zap className="h-4 w-4 text-amber-300" />
                      Idempotent XP & 6 Career Badges
                    </span>
                    <span className="font-mono font-semibold text-emerald-300">+150 XP</span>
                  </motion.div>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="glass-card mx-auto mt-14 grid gap-4 p-6 text-left sm:grid-cols-3"
            >
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-blue-400/30">
                <p className="text-xs font-medium text-blue-300">Role Decoder</p>
                <p className="mt-1 font-display text-lg font-bold text-white">Simple English</p>
                <p className="mt-1 text-xs text-slate-400">
                  Separates mandatory requirements from preferred nice-to-haves.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-violet-400/30">
                <p className="text-xs font-medium text-violet-300">Zero Hallucination Goal</p>
                <p className="mt-1 font-display text-lg font-bold text-white">100% Grounded</p>
                <p className="mt-1 text-xs text-slate-400">
                  Extracts strictly from your pasted JD and uploaded PDF resume.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-emerald-400/30">
                <p className="text-xs font-medium text-emerald-300">Actionable Outputs</p>
                <p className="mt-1 font-display text-lg font-bold text-white">
                  Backend Sync + PDF
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Persists roadmaps, XP, and reports cleanly per authenticated student.
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="border-t border-white/10 bg-[#070b1a]/70 px-4 py-16 sm:px-6"
        >
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center font-display text-2xl font-bold text-white sm:text-3xl">
              How SKILLMATE AI Works
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  whileHover={{ y: -4 }}
                  className="glass-card-hover p-6"
                >
                  <span className="font-mono text-xs font-semibold text-blue-400">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Complete 14-Module Career Preparation Suite
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Every workflow connects to a live Express backend, Zod-validated AI schemas, and
                persistent storage.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURE_HIGHLIGHTS.map((f, idx) => {
                const Icon = f.icon;
                return (
                  <motion.div
                    key={f.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-30px' }}
                    transition={{ duration: 0.35, delay: idx * 0.05 }}
                    whileHover={{ y: -4 }}
                    className="glass-card-hover group p-5"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300 transition-transform duration-200 group-hover:scale-110 group-hover:bg-blue-500/25">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-semibold text-white">
                      {f.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{f.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-t border-white/10 bg-[#070b1a]/70 px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-5xl text-center">
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Powered by Google AI & Full-Stack Cloud Architecture
            </h2>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {STACK_ITEMS.map((item, idx) => (
                <motion.span
                  key={item}
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-blue-400/40"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  {item}
                </motion.span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 px-4 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 sm:flex-row">
          <span>SKILLMATE AI — MRVTC HACK DAY 2026</span>
          <span className="inline-flex items-center gap-1">
            <FileDown className="h-3.5 w-3.5" /> Built for students with Gemini API, Firebase &
            Express
          </span>
        </div>
      </footer>
    </div>
  );
}
