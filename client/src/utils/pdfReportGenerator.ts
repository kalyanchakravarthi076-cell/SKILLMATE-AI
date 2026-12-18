import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  SavedInterview,
  SavedJobAnalysis,
  SavedProgressSnapshot,
  SavedProjectPlan,
  SavedResumeMatch,
  SavedRoadmap,
  UserProfile
} from '../types/domain';
import { computeReadinessSummary } from './readinessCalc';

interface ReportPayload {
  profile: UserProfile | null;
  analysis: SavedJobAnalysis;
  resumeMatch: SavedResumeMatch | null;
  skillGapSnapshot: SavedProgressSnapshot | null;
  roadmap: SavedRoadmap | null;
  interviews: SavedInterview[];
  projects: SavedProjectPlan[];
}

export function generateCareerReportPdf(payload: ReportPayload): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  const ensureSpace = (needed = 80) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 56) {
      doc.addPage();
      y = 52;
    }
  };

  const addSectionHeading = (title: string) => {
    ensureSpace(50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(37, 99, 235);
    doc.text(title, 40, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(40, y, pageWidth - 40, y);
    y += 16;
    doc.setTextColor(30, 41, 59);
  };

  const addWrappedText = (text: string, fontSize = 10, indent = 40) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, pageWidth - indent - 40) as string[];
    ensureSpace(lines.length * (fontSize + 4) + 12);
    doc.text(lines, indent, y);
    y += lines.length * (fontSize + 4) + 6;
  };

  // Cover Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('SKILLMATE AI — Career Readiness Report', 40, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Decode Jobs. Discover Skills. Build Your Career.  |  Generated: ${new Date().toLocaleDateString()}`,
    40,
    66
  );
  doc.text(
    `Target Role: ${payload.analysis.jobTitle} (${payload.analysis.companyName})`,
    40,
    84
  );
  y = 132;

  // 1. Student Profile
  addSectionHeading('1. Student Profile & Readiness Overview');
  const studentName = payload.profile?.displayName || 'Student Learner';
  const studentEmail = payload.profile?.email || 'Not specified';
  const readiness = computeReadinessSummary({
    analysis: payload.analysis,
    roadmaps: payload.roadmap ? [payload.roadmap] : [],
    resumeMatches: payload.resumeMatch ? [payload.resumeMatch] : [],
    interviews: payload.interviews,
    projects: payload.projects
  });

  autoTable(doc, {
    startY: y,
    head: [['Profile Field', 'Details']],
    body: [
      ['Student Name', studentName],
      ['Email', studentEmail],
      ['College / Degree', `${payload.profile?.college || 'Not set'} — ${payload.profile?.degree || 'Not set'}`],
      ['Experience Level', payload.profile?.experienceLevel || 'beginner'],
      ['Career XP & Level', `${payload.profile?.xp ?? 0} XP (Level ${payload.profile?.level ?? 1})`],
      ['Preparation Index', `${readiness.preparationIndex}% (${readiness.skillsCompleted}/${readiness.totalSkillsIdentified} skills checked)`]
    ],
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 9.5 }
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // Visual Progress Bar Chart inside PDF
  ensureSpace(95);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Preparation Progress Breakdown', 40, y);
  y += 14;
  const chartBars = [
    { label: 'Skill Checklist', val: readiness.checklistCompletionPct },
    { label: 'Roadmap Tasks', val: readiness.roadmapProgressPct },
    { label: 'Resume Match', val: readiness.latestResumeMatchScore ?? 0 }
  ];
  for (const bar of chartBars) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`${bar.label}: ${bar.val}%`, 40, y + 8);
    doc.setFillColor(226, 232, 240);
    doc.rect(160, y, 320, 10, 'F');
    doc.setFillColor(59, 130, 246);
    doc.rect(160, y, (320 * Math.min(100, bar.val)) / 100, 10, 'F');
    y += 18;
  }
  y += 10;

  // 2. Role Explanation & Job Summary
  addSectionHeading('2. Role Explanation (Plain English)');
  addWrappedText(`Role Summary: ${payload.analysis.roleExplanation.whatJobMeans}`);
  addWrappedText(`Beginner Overview: ${payload.analysis.roleExplanation.beginnerSummary}`);
  addWrappedText(`Who Should Apply: ${payload.analysis.roleExplanation.suitableFor}`);
  addWrappedText(
    `Daily Work: ${payload.analysis.roleExplanation.dailyWork.join(' | ')}`
  );

  // 3. Extracted Skills Tables
  addSectionHeading('3. Required Technical & Soft Skills');
  const techGroups = [
    ['Programming Languages', payload.analysis.technicalSkills.programmingLanguages],
    ['Frameworks', payload.analysis.technicalSkills.frameworks],
    ['Databases', payload.analysis.technicalSkills.databases],
    ['Tools', payload.analysis.technicalSkills.tools],
    ['Platforms', payload.analysis.technicalSkills.platforms],
    ['Technical Concepts', payload.analysis.technicalSkills.technicalConcepts]
  ] as const;

  const techRows = techGroups.flatMap(([category, list]) =>
    list.map((s) => [category, s.name, s.importance.toUpperCase(), s.level])
  );

  if (techRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Category', 'Technical Skill', 'Requirement', 'Level']],
      body: techRows,
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 9 }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16;
  }

  if (payload.analysis.softSkills.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Soft Skill', 'Priority', 'Context in Role']],
      body: payload.analysis.softSkills.map((s) => [s.name, s.importance, s.context]),
      theme: 'striped',
      headStyles: { fillColor: [109, 40, 217] },
      styles: { fontSize: 9 }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  // 4. Resume Match Analysis
  if (payload.resumeMatch) {
    addSectionHeading('4. Resume vs. Job Match Analysis');
    addWrappedText(
      `Alignment Score: ${payload.resumeMatch.matchScore}% (${payload.resumeMatch.scoreBreakdown.formulaExplanation})`
    );
    addWrappedText(`Matching Skills: ${payload.resumeMatch.matchingSkills.join(', ') || 'None detected'}`);
    addWrappedText(`Missing Skills: ${payload.resumeMatch.missingSkills.join(', ') || 'None'}`);
    addWrappedText(`Improvement Suggestions: ${payload.resumeMatch.improvements.join(' | ')}`);
    addWrappedText(`Note: ${payload.resumeMatch.disclaimer}`, 8.5);
  }

  // 5. Skill Gap Analysis
  if (payload.skillGapSnapshot?.skillGap) {
    const gap = payload.skillGapSnapshot.skillGap;
    addSectionHeading('5. Skill Gap Analysis');
    addWrappedText(`Coverage: ${Math.round(gap.coveragePercent)}%`);
    addWrappedText(`Skills Possessed: ${gap.possessedSkills.join(', ') || 'None listed'}`);
    addWrappedText(`Partially Known: ${gap.partiallyKnownSkills.join(', ') || 'None'}`);
    addWrappedText(`Missing Skills: ${gap.missingSkills.join(', ') || 'None'}`);
  }

  // 6. Personalized Learning Roadmap
  if (payload.roadmap) {
    addSectionHeading(`6. Learning Roadmap (${payload.roadmap.title})`);
    addWrappedText(payload.roadmap.summary);
    autoTable(doc, {
      startY: y,
      head: [['Week', 'Theme', 'Mini-Project', 'Tasks Done']],
      body: payload.roadmap.weeks.map((w) => [
        `Week ${w.weekNumber}`,
        w.theme,
        w.miniProject,
        `${w.dailyTasks.filter((t) => t.completed).length}/${w.dailyTasks.length}`
      ]),
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  // 7. Recommended Projects & Interview Prep
  if (payload.projects.length > 0) {
    addSectionHeading('7. Recommended Portfolio Projects');
    autoTable(doc, {
      startY: y,
      head: [['Project Title', 'Difficulty', 'Technologies', 'Status']],
      body: payload.projects.map((p) => [
        p.project.title,
        p.project.difficulty,
        p.project.technologiesRequired.join(', '),
        p.status
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontSize: 9 }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  if (payload.interviews.length > 0) {
    addSectionHeading('8. Mock Interview Practice Suggestions');
    payload.interviews.slice(0, 4).forEach((iv, idx) => {
      addWrappedText(
        `${idx + 1}. [${iv.mode.toUpperCase()}] ${iv.question} — Score: ${iv.evaluation.overallScore}/100. Next tip: ${iv.evaluation.improvements[0] || 'Keep practicing concise examples.'}`,
        9.5
      );
    });
  }

  // Page numbering footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `SKILLMATE AI • MRVTC HACK DAY 2026 • Grounded Study Guidance`,
      40,
      doc.internal.pageSize.getHeight() - 24
    );
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - 90,
      doc.internal.pageSize.getHeight() - 24
    );
  }

  const safeSlug = payload.analysis.jobTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`skillmate-ai-report-${safeSlug}.pdf`);
}
