import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export function HorizontalMetricBars({
  items
}: {
  items: Array<{
    label: string;
    value: number;
    max?: number;
    color?: string;
    suffix?: string;
  }>;
}) {
  return (
    <div className="space-y-3.5">
      {items.map((item, idx) => {
        const max = item.max ?? 100;
        const pct = Math.max(0, Math.min(100, Math.round((item.value / max) * 100)));
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">{item.label}</span>
              <span className="font-mono text-slate-300">
                {item.value}
                {item.suffix ?? (max === 100 ? '%' : `/${max}`)}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.7, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className={`h-full rounded-full ${
                  item.color ?? 'bg-gradient-to-r from-blue-500 to-violet-500'
                }`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function InterviewTrendSparkline({
  scores
}: {
  scores: Array<{ label: string; score: number }>;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (scores.length === 0) {
    return null;
  }

  const width = 440;
  const height = 152;
  const padX = 28;
  const padY = 22;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = scores.map((item, idx) => {
    const x =
      scores.length === 1 ? width / 2 : padX + (idx / (scores.length - 1)) * innerW;
    const y = padY + innerH - (Math.max(0, Math.min(100, item.score)) / 100) * innerH;
    return { x, y, ...item };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1]!.x.toFixed(1)} ${(padY + innerH).toFixed(
          1
        )} L ${points[0]!.x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] ?? null : null;

  return (
    <div className="relative w-full overflow-x-auto">
      <AnimatePresence>
        {hoveredPoint ? (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute right-2 top-0 rounded-lg border border-blue-400/35 bg-[#0a1022]/95 px-2.5 py-1 text-[11px] font-medium text-blue-100 shadow-lg"
          >
            Session {hoveredPoint.label}: <span className="font-mono font-bold">{hoveredPoint.score}/100</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full min-w-[280px]">
        <defs>
          <linearGradient id="sparkAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[25, 50, 75, 100].map((mark) => {
          const y = padY + innerH - (mark / 100) * innerH;
          return (
            <g key={mark}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="4 4"
              />
              <text x={2} y={y + 4} fill="#64748b" fontSize="9">
                {mark}
              </text>
            </g>
          );
        })}

        {points.length > 1 ? (
          <>
            <motion.path
              d={areaPath}
              fill="url(#sparkAreaGrad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            />
            <motion.path
              d={linePath}
              fill="none"
              stroke="#60A5FA"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            />
          </>
        ) : null}

        {points.map((pt, i) => {
          const active = hoveredIdx === i;
          return (
            <g
              key={`${pt.label}-${i}`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {active ? (
                <circle cx={pt.x} cy={pt.y} r={10} fill="rgba(96, 165, 250, 0.25)" />
              ) : null}
              <motion.circle
                cx={pt.x}
                cy={pt.y}
                r={active ? 6 : 4.5}
                fill="#8B5CF6"
                stroke="#fff"
                strokeWidth="1.5"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15 + i * 0.08, type: 'spring', stiffness: 360 }}
              />
              <text x={pt.x} y={height - 4} textAnchor="middle" fill="#94a3b8" fontSize="9">
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
