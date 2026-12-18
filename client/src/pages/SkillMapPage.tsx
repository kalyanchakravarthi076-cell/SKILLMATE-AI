import { Link } from 'react-router-dom';
import { GitBranch, Info } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { SkillDependencyGraph } from '../components/SkillDependencyGraph';
import { EmptyState, GlassCard } from '../components/ui/Primitives';

export function SkillMapPage() {
  const { selectedAnalysis } = useWorkspace();

  if (!selectedAnalysis) {
    return (
      <EmptyState
        icon={<GitBranch className="h-7 w-7" />}
        title="No Skill Dependency Map available"
        description="Analyze a job description first to generate an interactive prerequisite graph and recommended learning sequence."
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
        <h1 className="font-display text-2xl font-bold text-white">
          Interactive Skill Dependency Map
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Explore how required skills for{' '}
          <span className="font-semibold text-blue-300">{selectedAnalysis.jobTitle}</span> connect
          from foundational prerequisites to specialized concepts.
        </p>
      </div>

      {selectedAnalysis.skillDependencies.length > 0 ? (
        <SkillDependencyGraph nodes={selectedAnalysis.skillDependencies} />
      ) : (
        <GlassCard>
          <p className="text-sm text-slate-300">
            No dependency nodes were returned for this analysis. Try re-analyzing the job
            description.
          </p>
        </GlassCard>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-400/20 bg-blue-500/10 p-4 text-xs text-blue-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
        <span>
          Dependencies labeled <strong>Established Prerequisite Chain</strong> follow standard
          technical foundations (for example, Python before NumPy and Pandas). Nodes labeled{' '}
          <strong>Suggested Learning Order</strong> represent helpful study sequencing.
        </span>
      </div>
    </div>
  );
}
