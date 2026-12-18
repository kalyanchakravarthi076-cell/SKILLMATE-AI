import { useEffect, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';

export function AmbientBackdrop({ intense = false }: { intense?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="bg-grid-subtle absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
      <motion.div
        animate={{
          x: [0, 32, -16, 0],
          y: [0, -24, 18, 0],
          scale: [1, 1.08, 0.96, 1]
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-600/20 blur-[110px] ${
          intense ? 'opacity-90' : 'opacity-65'
        }`}
      />
      <motion.div
        animate={{
          x: [0, -28, 22, 0],
          y: [0, 26, -14, 0],
          scale: [1, 0.94, 1.07, 1]
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute -right-24 top-1/4 h-[26rem] w-[26rem] rounded-full bg-violet-600/20 blur-[120px] ${
          intense ? 'opacity-85' : 'opacity-55'
        }`}
      />
      <motion.div
        animate={{
          x: [0, 18, -24, 0],
          y: [0, -18, 12, 0]
        }}
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-cyan-500/10 blur-[115px]"
      />
    </div>
  );
}

export function AnimatedPage({
  children,
  className = ''
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = '',
  delay = 0
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: delay,
            staggerChildren: 0.06
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = ''
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.98 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({
  value,
  suffix = '',
  prefix = '',
  duration = 0.75
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
}) {
  const motionVal = useMotionValue(0);
  const [display, setDisplay] = useState(Math.round(value));

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest))
    });
    return () => controls.stop();
  }, [value, duration, motionVal]);

  return (
    <span>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

export function PulseBeacon({
  color = 'emerald',
  size = 'sm'
}: {
  color?: 'emerald' | 'blue' | 'amber' | 'rose' | 'violet';
  size?: 'sm' | 'md';
}) {
  const palette: Record<string, { ping: string; dot: string }> = {
    emerald: { ping: 'bg-emerald-400', dot: 'bg-emerald-400' },
    blue: { ping: 'bg-blue-400', dot: 'bg-blue-400' },
    amber: { ping: 'bg-amber-400', dot: 'bg-amber-400' },
    rose: { ping: 'bg-rose-400', dot: 'bg-rose-400' },
    violet: { ping: 'bg-violet-400', dot: 'bg-violet-400' }
  };
  const dim = size === 'md' ? 'h-2.5 w-2.5' : 'h-2 w-2';
  const style = palette[color] ?? palette.emerald!;

  return (
    <span className={`relative inline-flex ${dim}`}>
      <span
        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${style.ping}`}
      />
      <span className={`relative inline-flex rounded-full ${dim} ${style.dot}`} />
    </span>
  );
}

export interface AnimatedTabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export function AnimatedTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  layoutGroupId,
  className = ''
}: {
  tabs: Array<AnimatedTabItem<T>>;
  activeId: T;
  onChange: (id: T) => void;
  layoutGroupId: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-[#070b18]/80 p-1.5 ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isActive ? (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 shadow-glow"
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-2">
              {tab.icon}
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
