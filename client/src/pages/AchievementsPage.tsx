import { motion } from 'framer-motion';
import { Award, Flame, Lock, Sparkles, Trophy } from 'lucide-react';
import {
  AnimatedCounter,
  StaggerGrid,
  StaggerItem
} from '../components/ui/MotionPrimitives';
import { Badge, GlassCard } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { BADGES, XP_REWARDS, getLevelInfo } from '../utils/xpRules';

export function AchievementsPage() {
  const { profile } = useAuth();
  const { achievements } = useWorkspace();

  const xp = profile?.xp ?? 0;
  const levelInfo = getLevelInfo(xp);
  const unlockedSet = new Set(profile?.unlockedBadges ?? []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Career XP & Achievements</h1>
        <p className="mt-1 text-sm text-slate-400">
          Earn XP and unlock badges through genuine study milestones — duplicate clicks are
          automatically prevented by idempotent server tracking.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <motion.div
                whileHover={{ rotate: 8, scale: 1.05 }}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-glow"
              >
                <Trophy className="h-6 w-6 text-white" />
              </motion.div>
              <div>
                <p className="text-xs text-slate-400">Current Rank</p>
                <h2 className="font-display text-xl font-bold text-white">
                  Level {levelInfo.level} Career Builder
                </h2>
              </div>
            </div>
            <Badge variant="blue">
              <AnimatedCounter value={xp} suffix=" Total XP" />
            </Badge>
          </div>

          <div className="mt-5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Level Progress</span>
              <span>
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to Level{' '}
                {levelInfo.level + 1}
              </span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.progressPercent}%` }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="xp-sheen h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-400 to-violet-500"
              />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-center">
          <div className="flex items-center gap-2 text-amber-300">
            <Flame className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Active Streak</span>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={profile?.streakDays ?? 1} /> Day
            {(profile?.streakDays ?? 1) === 1 ? '' : 's'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Badges unlocked: {unlockedSet.size} / {BADGES.length}
          </p>
        </GlassCard>
      </div>

      <GlassCard>
        <h3 className="text-sm font-semibold text-white">How Career XP Works</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <span className="font-semibold text-blue-300">+{XP_REWARDS.first_analysis} XP</span>
            <p className="mt-0.5 text-slate-300">Job Description Analyzed</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <span className="font-semibold text-emerald-300">
              +{XP_REWARDS.checklist_task} XP
            </span>
            <p className="mt-0.5 text-slate-300">Unique Checklist Skill Done</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <span className="font-semibold text-violet-300">+{XP_REWARDS.mock_interview} XP</span>
            <p className="mt-0.5 text-slate-300">Mock Interview Evaluated</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <span className="font-semibold text-amber-300">
              +{XP_REWARDS.project_completed} XP
            </span>
            <p className="mt-0.5 text-slate-300">Portfolio Project Completed</p>
          </div>
        </div>
      </GlassCard>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BADGES.map((badge) => {
          const isUnlocked = unlockedSet.has(badge.id);
          const unlockedRecord = achievements.find((a) => a.badgeId === badge.id);
          return (
            <StaggerItem key={badge.id}>
              <GlassCard
                hover
                className={`h-full ${
                  isUnlocked
                    ? 'border-blue-400/45 bg-gradient-to-br from-blue-500/15 to-violet-500/10 shadow-glow'
                    : 'opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      isUnlocked
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    {isUnlocked ? <Award className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                  </div>
                  <Badge variant={isUnlocked ? 'emerald' : 'neutral'}>
                    <Sparkles className="h-3 w-3" /> +{badge.xpBonus} XP
                  </Badge>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-white">{badge.name}</h3>
                <p className="mt-1 text-xs text-slate-300">{badge.description}</p>
                <p className="mt-3 text-[11px] font-medium text-blue-300">
                  {isUnlocked && unlockedRecord
                    ? `Unlocked ${new Date(unlockedRecord.unlockedAt).toLocaleDateString()}`
                    : `Unlock rule: ${badge.criteriaLabel}`}
                </p>
              </GlassCard>
            </StaggerItem>
          );
        })}
      </StaggerGrid>
    </div>
  );
}
