import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GitBranch, Info, Layers } from 'lucide-react';
import type { SkillDependencyNode } from '../types/domain';
import { Badge, GlassCard } from './ui/Primitives';

interface PositionedNode extends SkillDependencyNode {
  col: number;
  row: number;
  x: number;
  y: number;
}

export function SkillDependencyGraph({
  nodes
}: {
  nodes: SkillDependencyNode[];
}) {
  const [selectedName, setSelectedName] = useState<string>(nodes[0]?.skillName ?? '');

  const layout = useMemo(() => {
    const byName = new Map<string, SkillDependencyNode>();
    nodes.forEach((n) => byName.set(n.skillName.toLowerCase(), n));

    const depthMemo = new Map<string, number>();
    const computeDepth = (name: string, visiting = new Set<string>()): number => {
      const key = name.toLowerCase();
      if (depthMemo.has(key)) return depthMemo.get(key)!;
      if (visiting.has(key)) return 0;

      visiting.add(key);
      const node = byName.get(key);
      if (!node || node.prerequisites.length === 0) {
        depthMemo.set(key, 0);
        return 0;
      }

      let maxParent = 0;
      for (const prereq of node.prerequisites) {
        if (byName.has(prereq.toLowerCase())) {
          maxParent = Math.max(maxParent, computeDepth(prereq, visiting) + 1);
        }
      }
      depthMemo.set(key, maxParent);
      return maxParent;
    };

    const sorted = [...nodes].sort((a, b) => a.learningOrder - b.learningOrder);
    const colCounters = new Map<number, number>();

    const positioned: PositionedNode[] = sorted.map((node) => {
      const col = computeDepth(node.skillName);
      const row = colCounters.get(col) ?? 0;
      colCounters.set(col, row + 1);
      return {
        ...node,
        col,
        row,
        x: 36 + col * 240,
        y: 34 + row * 94
      };
    });

    const maxCol = positioned.reduce((m, n) => Math.max(m, n.col), 0);
    const maxRow = positioned.reduce((m, n) => Math.max(m, n.row), 0);

    return {
      nodes: positioned,
      width: Math.max(640, (maxCol + 1) * 240 + 40),
      height: Math.max(280, (maxRow + 1) * 94 + 50)
    };
  }, [nodes]);

  const activeNode =
    layout.nodes.find((n) => n.skillName.toLowerCase() === selectedName.toLowerCase()) ??
    layout.nodes[0] ??
    null;

  const nodeMap = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    layout.nodes.forEach((n) => map.set(n.skillName.toLowerCase(), n));
    return map;
  }, [layout.nodes]);

  const unlockedByActive = useMemo(() => {
    if (!activeNode) return [];
    const target = activeNode.skillName.toLowerCase();
    return layout.nodes
      .filter((n) => n.prerequisites.some((p) => p.toLowerCase() === target))
      .map((n) => n.skillName);
  }, [activeNode, layout.nodes]);

  return (
    <div className="space-y-5">
      <div className="glass-card overflow-x-auto p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5 text-blue-400" />
            Click any skill node to trace prerequisites and next unlocked skills
          </span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Established prerequisite
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> Suggested learning order
            </span>
          </div>
        </div>

        <div className="relative" style={{ width: layout.width, height: layout.height }}>
          <svg
            width={layout.width}
            height={layout.height}
            className="pointer-events-none absolute inset-0"
          >
            {layout.nodes.map((node, nodeIdx) =>
              node.prerequisites.map((prereqName) => {
                const parent = nodeMap.get(prereqName.toLowerCase());
                if (!parent) return null;
                const x1 = parent.x + 178;
                const y1 = parent.y + 30;
                const x2 = node.x;
                const y2 = node.y + 30;
                const midX = (x1 + x2) / 2;
                const isRelated =
                  activeNode &&
                  (activeNode.skillName === node.skillName ||
                    activeNode.skillName.toLowerCase() === prereqName.toLowerCase());
                const pathD = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

                return (
                  <g key={`${parent.id}->${node.id}`}>
                    <motion.path
                      d={pathD}
                      fill="none"
                      stroke={
                        isRelated
                          ? node.confidenceType === 'established_prerequisite'
                            ? '#60A5FA'
                            : '#A78BFA'
                          : 'rgba(148, 163, 184, 0.25)'
                      }
                      strokeWidth={isRelated ? 2.6 : 1.5}
                      strokeDasharray={
                        node.confidenceType === 'suggested_learning_order' ? '5 4' : undefined
                      }
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.6, delay: 0.08 + nodeIdx * 0.04 }}
                    />
                    {isRelated ? (
                      <motion.path
                        d={pathD}
                        fill="none"
                        stroke="#E0F2FE"
                        strokeWidth={2}
                        strokeDasharray="6 18"
                        animate={{ strokeDashoffset: [24, 0] }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                      />
                    ) : null}
                  </g>
                );
              })
            )}
          </svg>

          {layout.nodes.map((node, idx) => {
            const isSelected = activeNode?.id === node.id;
            const isPrereqOfSelected = activeNode?.prerequisites.some(
              (p) => p.toLowerCase() === node.skillName.toLowerCase()
            );
            const isUnlockedBySelected = unlockedByActive.includes(node.skillName);

            return (
              <motion.button
                key={node.id}
                type="button"
                onClick={() => setSelectedName(node.skillName)}
                initial={{ opacity: 0, scale: 0.9, y: 8 }}
                animate={{
                  opacity: 1,
                  scale: isSelected ? 1.03 : 1,
                  y: 0
                }}
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                transition={{
                  duration: 0.3,
                  delay: idx * 0.04
                }}
                style={{ left: node.x, top: node.y, width: 178 }}
                className={`absolute rounded-xl border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-400 bg-blue-500/20 shadow-glow'
                    : isPrereqOfSelected
                      ? 'border-emerald-400/50 bg-emerald-500/10'
                      : isUnlockedBySelected
                        ? 'border-violet-400/50 bg-violet-500/10'
                        : 'border-white/15 bg-[#0c142a]/95 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-white">
                    {node.learningOrder}. {node.skillName}
                  </span>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      node.confidenceType === 'established_prerequisite'
                        ? 'bg-blue-400'
                        : 'bg-violet-400'
                    }`}
                  />
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">{node.category}</p>
              </motion.button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeNode ? (
          <motion.div
            key={activeNode.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <GlassCard>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Layers className="h-4 w-4 text-blue-400" />
                    <h3 className="font-display text-base font-semibold text-white">
                      {activeNode.skillName}
                    </h3>
                    <Badge
                      variant={
                        activeNode.confidenceType === 'established_prerequisite' ? 'blue' : 'violet'
                      }
                    >
                      {activeNode.confidenceType === 'established_prerequisite'
                        ? 'Established Prerequisite Chain'
                        : 'Suggested Learning Order'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{activeNode.relationshipNote}</p>
                </div>
                <Badge variant="neutral">Step #{activeNode.learningOrder}</Badge>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Prerequisites Needed First
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeNode.prerequisites.length > 0 ? (
                      activeNode.prerequisites.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setSelectedName(p)}
                          className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-200 transition-transform hover:scale-105 hover:bg-emerald-500/25"
                        >
                          {p}
                        </button>
                      ))
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Info className="h-3.5 w-3.5" /> Foundational starting point
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Unlocks Next
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {unlockedByActive.length > 0 ? (
                      unlockedByActive.map((next) => (
                        <button
                          key={next}
                          type="button"
                          onClick={() => setSelectedName(next)}
                          className="rounded-lg border border-violet-400/30 bg-violet-500/15 px-2.5 py-1 text-xs text-violet-200 transition-transform hover:scale-105 hover:bg-violet-500/25"
                        >
                          {next}
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">
                        Capstone / Advanced target skill
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
