import { useState } from 'react';
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Bot,
  Briefcase,
  Compass,
  FileCheck2,
  FileDown,
  Flame,
  FolderGit2,
  Gauge,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Sparkles,
  Target,
  X
} from 'lucide-react';
import { PulseBeacon } from '../components/ui/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { getLevelInfo } from '../utils/xpRules';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/analyzer', label: 'Job Analyzer', icon: Briefcase },
  { to: '/dashboard/resume', label: 'Resume Matcher', icon: FileCheck2 },
  { to: '/dashboard/skill-gap', label: 'Skill Gap Analysis', icon: Target },
  { to: '/dashboard/roadmap', label: 'Learning Roadmap', icon: Compass },
  { to: '/dashboard/skill-map', label: 'Skill Dependency Map', icon: GitBranch },
  { to: '/dashboard/interview', label: 'AI Mock Interview', icon: Mic },
  { to: '/dashboard/projects', label: 'Project Recommendations', icon: FolderGit2 },
  { to: '/dashboard/readiness', label: 'Career Readiness', icon: Gauge },
  { to: '/dashboard/assistant', label: 'AI Career Assistant', icon: Bot },
  { to: '/dashboard/achievements', label: 'Achievements & XP', icon: Award },
  { to: '/dashboard/reports', label: 'Career Reports', icon: FileDown },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings }
];

export function DashboardLayout() {
  const { profile, user, logout, backendReachable, authMode } = useAuth();
  const { analyses, selectedAnalysisId, setSelectedAnalysisId } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const [mobileOpen, setMobileOpen] = useState(false);

  const xp = profile?.xp ?? 0;
  const levelInfo = getLevelInfo(xp);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderSidebar = (idPrefix: string) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <NavLink to="/dashboard" className="group flex items-center gap-2.5">
          <motion.div
            whileHover={{ rotate: 8, scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20 }}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-glow"
          >
            <Sparkles className="h-5 w-5 text-white" />
          </motion.div>
          <div>
            <p className="font-display text-sm font-bold tracking-wide text-white">
              SKILLMATE AI
            </p>
            <p className="text-[10px] text-blue-300/80">Career Co-Pilot</p>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard modules">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId={`sidebarActive-${idPrefix}`}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-xl border border-blue-400/35 bg-gradient-to-r from-blue-500/20 to-violet-500/15 shadow-glow"
                    />
                  ) : null}
                  <Icon
                    className={`relative z-10 h-4 w-4 shrink-0 transition-transform ${
                      isActive ? 'scale-110 text-blue-300' : ''
                    }`}
                  />
                  <span className="relative z-10 truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">Level {levelInfo.level}</span>
            <span className="font-mono text-blue-300">{xp} XP</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${levelInfo.progressPercent}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="xp-sheen h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
            />
          </div>
          <p className="mt-1.5 truncate text-[11px] text-slate-400">
            {profile?.displayName || user?.displayName || user?.email}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition-all hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-200 active:scale-[0.98]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#080d1e]/90 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar('desktop')}</div>
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 w-64 border-r border-white/10 bg-[#080d1e]"
            >
              {renderSidebar('mobile')}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#060a18]/80 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 transition-colors hover:bg-white/10 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs text-slate-400">Active Target Role</p>
              {analyses.length > 0 ? (
                <select
                  aria-label="Select saved job analysis"
                  value={selectedAnalysisId ?? ''}
                  onChange={(e) => setSelectedAnalysisId(e.target.value || null)}
                  className="mt-0.5 rounded-lg border border-white/15 bg-[#0c142a] px-2.5 py-1 text-xs font-semibold text-white transition-colors focus:border-blue-400 focus:outline-none"
                >
                  {analyses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.jobTitle} ({a.companyName})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs font-medium text-slate-300">
                  No role decoded yet — analyze a job to begin
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span
              title={backendReachable ? 'Express API Connected' : 'API Disconnected'}
              className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium md:inline-flex ${
                backendReachable
                  ? 'border-blue-400/25 bg-blue-500/10 text-blue-200'
                  : 'border-rose-400/25 bg-rose-500/10 text-rose-200'
              }`}
            >
              <PulseBeacon color={backendReachable ? 'emerald' : 'rose'} />
              {backendReachable
                ? authMode === 'local-backend'
                  ? 'Local API Ready'
                  : 'Cloud API Ready'
                : 'API Offline'}
            </span>

            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200 sm:inline-flex">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              {profile?.streakDays ?? 1}d streak
            </span>

            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-right">
              <p className="text-xs font-semibold text-white">
                {profile?.displayName || user?.displayName || 'Student'}
              </p>
              <p className="text-[11px] text-slate-400">{user?.email}</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
