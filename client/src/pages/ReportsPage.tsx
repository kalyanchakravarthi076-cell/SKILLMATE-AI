import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Database, FileDown, Loader2, Share2 } from 'lucide-react';
import { StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import { Badge, EmptyState, GlassCard } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportBackendWorkspace } from '../services/apiClient';
import { generateCareerReportPdf } from '../utils/pdfReportGenerator';

export function ReportsPage() {
  const { profile, authMode, backendStorageMode } = useAuth();
  const { showToast } = useToast();
  const {
    selectedAnalysis,
    resumeMatches,
    progressSnapshots,
    roadmaps,
    interviews,
    projects
  } = useWorkspace();
  const [exportingJson, setExportingJson] = useState(false);

  if (!selectedAnalysis) {
    return (
      <EmptyState
        icon={<FileDown className="h-7 w-7" />}
        title="No job analysis ready for PDF export"
        description="Decode a job description first to generate a comprehensive career preparation PDF report."
        action={
          <Link to="/dashboard/analyzer" className="btn-primary">
            Open Job Analyzer
          </Link>
        }
      />
    );
  }

  const matchingResume =
    resumeMatches.find((m) => m.analysisId === selectedAnalysis.id) ??
    resumeMatches[0] ??
    null;
  const matchingGap =
    progressSnapshots.find(
      (s) => s.type === 'skill_gap' && s.analysisId === selectedAnalysis.id
    ) ?? null;
  const matchingRoadmap =
    roadmaps.find((r) => r.analysisId === selectedAnalysis.id) ?? roadmaps[0] ?? null;
  const matchingInterviews = interviews.filter(
    (iv) => iv.analysisId === selectedAnalysis.id
  );
  const matchingProjects = projects.filter((p) => p.analysisId === selectedAnalysis.id);

  const handleDownloadPdf = () => {
    try {
      generateCareerReportPdf({
        profile,
        analysis: selectedAnalysis,
        resumeMatch: matchingResume,
        skillGapSnapshot: matchingGap,
        roadmap: matchingRoadmap,
        interviews: matchingInterviews,
        projects: matchingProjects
      });
      showToast('Career readiness PDF downloaded!', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'PDF generation failed.',
        'error'
      );
    }
  };

  const handleExportJson = async () => {
    setExportingJson(true);
    try {
      const bundle = await exportBackendWorkspace();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `skillmate-workspace-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('Workspace JSON exported from backend!', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Backend JSON export unavailable.',
        'error'
      );
    } finally {
      setExportingJson(false);
    }
  };

  const handleCopyShareSummary = async () => {
    const done = selectedAnalysis.checklist.filter((c) => c.completed).length;
    const summaryText = `SKILLMATE AI Career Prep Summary\nRole: ${selectedAnalysis.jobTitle} (${selectedAnalysis.companyName})\nChecklist Progress: ${done}/${selectedAnalysis.checklist.length} skills\nResume Match: ${matchingResume ? `${matchingResume.matchScore}%` : 'Not run yet'}\nRoadmap Weeks: ${matchingRoadmap ? matchingRoadmap.targetWeeks : 'Not generated yet'}`;
    try {
      await navigator.clipboard.writeText(summaryText);
      showToast('Shareable preparation summary copied to clipboard.', 'success');
    } catch {
      showToast('Clipboard permission unavailable in this browser.', 'error');
    }
  };

  const sections = [
    { label: 'Student Profile & Readiness Chart', ready: true },
    { label: 'Analyzed Job Description & Plain-English Role Explanation', ready: true },
    { label: 'Categorized Technical & Soft Skills Tables', ready: true },
    { label: 'Resume vs Job Match Analysis', ready: Boolean(matchingResume) },
    { label: 'Skill Gap Report', ready: Boolean(matchingGap) },
    { label: 'Personalized Learning Roadmap Schedule', ready: Boolean(matchingRoadmap) },
    { label: 'Recommended Portfolio Projects', ready: matchingProjects.length > 0 },
    { label: 'Interview Preparation Notes', ready: matchingInterviews.length > 0 }
  ];

  const canExportBackend = authMode === 'local-backend' || backendStorageMode === 'firestore';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Career Readiness PDF Reports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Export a formatted, multi-section PDF report with tables, progress charts, and page
            numbers for{' '}
            <span className="font-semibold text-blue-300">{selectedAnalysis.jobTitle}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleCopyShareSummary} className="btn-secondary">
            <Share2 className="h-4 w-4" />
            Copy Share Summary
          </button>
          {canExportBackend ? (
            <button
              type="button"
              onClick={handleExportJson}
              disabled={exportingJson}
              className="btn-secondary"
            >
              {exportingJson ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4 text-blue-300" />
              )}
              Export Workspace JSON
            </button>
          ) : null}
          <button type="button" onClick={handleDownloadPdf} className="btn-primary">
            <FileDown className="h-4 w-4" />
            Download PDF Report
          </button>
        </div>
      </div>

      <GlassCard>
        <h2 className="font-display text-lg font-semibold text-white">
          Included Report Sections
        </h2>
        <StaggerGrid className="mt-4 grid gap-3 sm:grid-cols-2">
          {sections.map((sec) => (
            <StaggerItem key={sec.label}>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs">
                <span className="flex items-center gap-2 text-slate-200">
                  <CheckCircle2
                    className={`h-4 w-4 ${sec.ready ? 'text-emerald-400' : 'text-slate-600'}`}
                  />
                  {sec.label}
                </span>
                <Badge variant={sec.ready ? 'emerald' : 'neutral'}>
                  {sec.ready ? 'Included' : 'Optional — Not run yet'}
                </Badge>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </GlassCard>
    </div>
  );
}
