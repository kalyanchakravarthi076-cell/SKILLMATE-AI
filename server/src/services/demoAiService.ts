import type { z } from 'zod';
import type {
  ChatRequestSchema,
  ChatResponse,
  InterviewEvaluateRequestSchema,
  InterviewEvaluateResult,
  InterviewQuestionRequestSchema,
  InterviewQuestionResult,
  JobAnalysisResult,
  ProjectRecommendationRequestSchema,
  ProjectRecommendationResult,
  ResumeMatchResult,
  RoadmapRequestSchema,
  RoadmapResult,
  SkillGapRequestSchema,
  SkillGapResult
} from '../types/schemas.js';

interface KnownSkillPattern {
  label: string;
  category:
    | 'programmingLanguages'
    | 'frameworks'
    | 'databases'
    | 'tools'
    | 'platforms'
    | 'technicalConcepts';
  checklistCategory: string;
  prerequisites: string[];
  activity: string;
}

const KNOWN_SKILLS: KnownSkillPattern[] = [
  {
    label: 'Python',
    category: 'programmingLanguages',
    checklistCategory: 'Programming Language',
    prerequisites: [],
    activity: 'Build a clean Python script that reads, filters, and summarizes a CSV dataset.'
  },
  {
    label: 'TypeScript',
    category: 'programmingLanguages',
    checklistCategory: 'Programming Language',
    prerequisites: ['JavaScript'],
    activity: 'Add strict TypeScript interfaces and generics to a small API client module.'
  },
  {
    label: 'JavaScript',
    category: 'programmingLanguages',
    checklistCategory: 'Programming Language',
    prerequisites: [],
    activity: 'Write async fetch helpers and array transformations with clean error handling.'
  },
  {
    label: 'SQL',
    category: 'databases',
    checklistCategory: 'Database & Querying',
    prerequisites: [],
    activity: 'Practice SELECT, GROUP BY, and JOIN queries on a sample student-projects database.'
  },
  {
    label: 'React',
    category: 'frameworks',
    checklistCategory: 'Frontend Framework',
    prerequisites: ['JavaScript'],
    activity: 'Build a stateful dashboard filter component with accessible keyboard navigation.'
  },
  {
    label: 'Node.js',
    category: 'frameworks',
    checklistCategory: 'Backend Runtime',
    prerequisites: ['JavaScript'],
    activity: 'Create an Express endpoint with Zod request validation and structured error JSON.'
  },
  {
    label: 'NumPy',
    category: 'frameworks',
    checklistCategory: 'Data Library',
    prerequisites: ['Python'],
    activity: 'Implement vectorized matrix normalization and summary statistics using NumPy arrays.'
  },
  {
    label: 'Pandas',
    category: 'frameworks',
    checklistCategory: 'Data Library',
    prerequisites: ['Python'],
    activity: 'Clean missing values, group rows, and export summary metrics from a CSV in Pandas.'
  },
  {
    label: 'Machine Learning',
    category: 'technicalConcepts',
    checklistCategory: 'Core Concept',
    prerequisites: ['Python', 'NumPy', 'Pandas'],
    activity: 'Train and cross-validate a baseline scikit-learn classifier with precision/recall metrics.'
  },
  {
    label: 'Data preprocessing',
    category: 'technicalConcepts',
    checklistCategory: 'Core Concept',
    prerequisites: ['Python', 'Pandas'],
    activity: 'Handle missing values, outliers, and train/test splits without data leakage.'
  },
  {
    label: 'Jupyter Notebook',
    category: 'tools',
    checklistCategory: 'Developer Tool',
    prerequisites: ['Python'],
    activity: 'Document an exploratory data analysis notebook with markdown findings and charts.'
  },
  {
    label: 'Git & GitHub',
    category: 'tools',
    checklistCategory: 'Version Control',
    prerequisites: [],
    activity: 'Create a feature branch, make clean commits, and open a documented pull request.'
  },
  {
    label: 'Docker',
    category: 'platforms',
    checklistCategory: 'Cloud & Containers',
    prerequisites: ['Git & GitHub'],
    activity: 'Containerize a lightweight web API with a multi-stage Dockerfile.'
  },
  {
    label: 'Firebase',
    category: 'platforms',
    checklistCategory: 'Cloud Platform',
    prerequisites: ['JavaScript'],
    activity: 'Wire up Firebase Auth sign-in and owner-scoped Cloud Firestore reads/writes.'
  }
];

function extractTitle(jd: string): string {
  const explicitMatch = jd.match(/(?:position|role|title)\s*:\s*([^\n\r]+)/i);
  if (explicitMatch?.[1]) {
    return explicitMatch[1].trim().slice(0, 120);
  }
  const firstLine = jd
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 4 && l.length <= 90);
  return firstLine || 'Entry-Level Technical Role';
}

function detectSkillsInText(text: string): KnownSkillPattern[] {
  const lower = text.toLowerCase();
  const matched = KNOWN_SKILLS.filter((item) => {
    const token = item.label.toLowerCase().replace('&', ' ').trim();
    if (item.label === 'Git & GitHub') {
      return /\bgit\b|\bgithub\b/.test(lower);
    }
    return lower.includes(token);
  });

  if (matched.length > 0) return matched;

  return [
    KNOWN_SKILLS[0]!,
    KNOWN_SKILLS[3]!,
    KNOWN_SKILLS[11]!
  ];
}

export function buildDemoJobAnalysis(jobDescription: string): JobAnalysisResult {
  const jobTitle = extractTitle(jobDescription);
  const detected = detectSkillsInText(jobDescription);
  const lines = jobDescription
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\s]+/, '').trim())
    .filter((l) => l.length >= 12);

  const technicalSkills: JobAnalysisResult['technicalSkills'] = {
    programmingLanguages: [],
    frameworks: [],
    databases: [],
    tools: [],
    platforms: [],
    technicalConcepts: []
  };

  for (const s of detected) {
    technicalSkills[s.category].push({
      name: s.label,
      importance: 'mandatory',
      level: 'beginner',
      evidence: `Referenced in supplied description for ${jobTitle}`
    });
  }

  const checklist: JobAnalysisResult['checklist'] = detected.map((s, idx) => ({
    id: `demo-chk-${idx + 1}`,
    skillName: s.label,
    category: s.checklistCategory,
    whyImportant: `${s.label} appears in your supplied posting and directly supports day-to-day execution.`,
    priority: idx < 3 ? 'high' : idx < 6 ? 'medium' : 'low',
    level: 'beginner',
    practicalActivity: s.activity,
    completed: false
  }));

  const detectedNames = new Set(detected.map((d) => d.label));
  const skillDependencies: JobAnalysisResult['skillDependencies'] = detected.map((s, idx) => {
    const validPrereqs = s.prerequisites.filter((p) => detectedNames.has(p));
    return {
      id: `demo-dep-${idx + 1}`,
      skillName: s.label,
      prerequisites: validPrereqs,
      category: s.checklistCategory,
      learningOrder: idx + 1,
      relationshipNote:
        validPrereqs.length > 0
          ? `Build ${validPrereqs.join(', ')} first before diving into ${s.label}.`
          : `Foundational starting block for ${jobTitle}.`,
      confidenceType:
        validPrereqs.length > 0 ? 'established_prerequisite' : 'suggested_learning_order'
    };
  });

  const softSkills: JobAnalysisResult['softSkills'] = [];
  if (/communicat|team/i.test(jobDescription)) {
    softSkills.push({
      name: 'Communication & Teamwork',
      importance: 'mandatory',
      context: 'Collaborating with engineers and documenting progress clearly.'
    });
  }
  if (/problem|analy/i.test(jobDescription)) {
    softSkills.push({
      name: 'Structured Problem-Solving',
      importance: 'mandatory',
      context: 'Breaking open-ended tasks into testable steps.'
    });
  }

  return {
    jobTitle,
    companyName: 'Not specified',
    experienceLevel: /intern/i.test(jobDescription) ? 'Internship / Entry-Level' : 'Entry-Level',
    requiredQualifications: lines.slice(0, 5),
    responsibilities: lines.slice(5, 10).length > 0 ? lines.slice(5, 10) : lines.slice(0, 4),
    toolsAndTechnologies: detected.map((d) => d.label),
    roleExplanation: {
      whatJobMeans: `This ${jobTitle} opportunity focuses on applying ${detected
        .slice(0, 4)
        .map((d) => d.label)
        .join(', ')} to real team deliverables while building core engineering habits.`,
      dailyWork: [
        `Practice and apply ${detected[0]?.label ?? 'core'} fundamentals on small scoped tasks`,
        'Review code or data outputs with teammates and document findings clearly',
        'Iterate on bugs, edge cases, and reproducible workflows'
      ],
      mainResponsibilities:
        lines.slice(0, 4).length > 0
          ? lines.slice(0, 4)
          : ['Execute assigned technical tasks', 'Document experiments and outcomes'],
      requiredKnowledge: detected.map((d) => d.label),
      suitableFor:
        'College students and early-career builders developing hands-on confidence with the listed stack.',
      beginnerSummary: `Start by solidifying ${detected
        .slice(0, 2)
        .map((d) => d.label)
        .join(' and ')}, then combine them into a small portfolio build.`
    },
    technicalSkills,
    softSkills,
    checklist,
    skillDependencies,
    groundingNote:
      'Local Preview Mode (no GEMINI_API_KEY configured) — extracted deterministically from your supplied job description. Add GEMINI_API_KEY in .env for full Gemini AI reasoning.'
  };
}

export function buildDemoResumeMatch(params: {
  jobTitle: string;
  jobDescription: string;
  resumeText: string;
}): ResumeMatchResult {
  const required = detectSkillsInText(params.jobDescription).map((s) => s.label);
  const resumeLower = params.resumeText.toLowerCase();

  const matchingSkills = required.filter((skill) => {
    const token = skill === 'Git & GitHub' ? 'git' : skill.toLowerCase();
    return resumeLower.includes(token);
  });
  const missingSkills = required.filter((s) => !matchingSkills.includes(s));

  const totalMandatoryCount = required.length;
  const matchedMandatoryCount = matchingSkills.length;
  const matchScore =
    totalMandatoryCount > 0
      ? Math.round((matchedMandatoryCount / totalMandatoryCount) * 100)
      : 0;

  return {
    matchScore,
    scoreBreakdown: {
      matchedMandatoryCount,
      totalMandatoryCount,
      matchedPreferredCount: 0,
      totalPreferredCount: 0,
      formulaExplanation: `Local Preview Mode: matched ${matchedMandatoryCount} of ${totalMandatoryCount} detected core skills directly found in your uploaded PDF resume text.`
    },
    matchingSkills,
    missingSkills,
    relevantProjects:
      matchingSkills.length > 0
        ? [`Resume includes references to ${matchingSkills.join(', ')}.`]
        : [],
    relevantExperience: [],
    qualifications: [],
    strengths:
      matchingSkills.length > 0
        ? [`Clearly demonstrates ${matchingSkills.slice(0, 3).join(', ')} in your resume text.`]
        : ['Resume PDF text extracted cleanly for comparison.'],
    improvements:
      missingSkills.length > 0
        ? [
            `Build a small verifiable project demonstrating ${missingSkills.slice(0, 3).join(', ')} before adding them to your resume.`
          ]
        : ['Highlight measurable project outcomes and concrete links to GitHub demos.'],
    disclaimer:
      'Local Preview Mode (set GEMINI_API_KEY in .env for deep semantic matching). This score measures keyword alignment only and does not predict hiring probability.'
  };
}

export function buildDemoSkillGap(
  input: z.infer<typeof SkillGapRequestSchema>
): SkillGapResult {
  const known = new Set(input.currentSkills.map((s) => s.toLowerCase()));
  const partial = new Set(input.partialSkills.map((s) => s.toLowerCase()));
  const allTargets = Array.from(new Set([...input.requiredSkills, ...input.preferredSkills]));

  const possessedSkills: string[] = [];
  const partiallyKnownSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of allTargets) {
    const key = skill.toLowerCase();
    if (known.has(key)) {
      possessedSkills.push(skill);
    } else if (partial.has(key)) {
      partiallyKnownSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const total = Math.max(1, allTargets.length);
  const coveragePercent = Math.min(
    100,
    Math.round(((possessedSkills.length + partiallyKnownSkills.length * 0.5) / total) * 100)
  );

  return {
    possessedSkills,
    partiallyKnownSkills,
    missingSkills,
    highPriorityGaps: missingSkills.slice(0, 4).map((skill) => ({
      skill,
      reason: `Listed as a core requirement for ${input.jobTitle}.`,
      estimatedEffort: '4–7 days of focused practice'
    })),
    suggestedNextSteps: [
      ...partiallyKnownSkills
        .slice(0, 2)
        .map((s) => `Convert partial familiarity in ${s} into a short hands-on mini-exercise.`),
      ...missingSkills
        .slice(0, 3)
        .map((s) => `Start with beginner fundamentals and one guided build for ${s}.`)
    ],
    coveragePercent
  };
}

export function buildDemoRoadmap(
  input: z.infer<typeof RoadmapRequestSchema>
): RoadmapResult {
  const weeksCount = Math.max(1, Math.min(input.targetWeeks, 8));
  const dailyMinutes = Math.max(30, Math.round(input.hoursPerDay * 60));
  const knownLower = new Set(input.currentSkills.map((s) => s.toLowerCase()));
  const prioritized = input.targetSkills.filter((s) => !knownLower.has(s.toLowerCase()));
  const skillsPool = prioritized.length > 0 ? prioritized : input.targetSkills;

  const weeks = Array.from({ length: weeksCount }, (_, wIdx) => {
    const weekNumber = wIdx + 1;
    const primarySkill = skillsPool[wIdx % skillsPool.length] ?? input.jobTitle;
    const secondarySkill =
      skillsPool[(wIdx + 1) % skillsPool.length] ?? primarySkill;

    return {
      weekNumber,
      theme: `Core Mastery: ${primarySkill}${secondarySkill !== primarySkill ? ` & ${secondarySkill}` : ''}`,
      objectives: [
        `Understand core concepts and syntax of ${primarySkill}`,
        `Apply ${secondarySkill} in practical exercises`
      ],
      dailyTasks: [
        {
          id: `w${weekNumber}-d1`,
          dayLabel: 'Day 1',
          title: `${primarySkill} Foundations & Mental Model`,
          taskType: 'study' as const,
          estimatedMinutes: dailyMinutes,
          description: `Read official docs and walk through starter examples for ${primarySkill}.`,
          completed: false
        },
        {
          id: `w${weekNumber}-d2`,
          dayLabel: 'Day 2',
          title: `Guided ${primarySkill} Drills`,
          taskType: 'practice' as const,
          estimatedMinutes: dailyMinutes,
          description: `Solve 3–4 focused exercises testing edge cases in ${primarySkill}.`,
          completed: false
        },
        {
          id: `w${weekNumber}-d3`,
          dayLabel: 'Day 3',
          title: `Build Mini-Feature with ${secondarySkill}`,
          taskType: 'mini_project' as const,
          estimatedMinutes: dailyMinutes,
          description: `Combine ${primarySkill} and ${secondarySkill} into a small runnable snippet.`,
          completed: false
        },
        {
          id: `w${weekNumber}-d4`,
          dayLabel: 'Day 4',
          title: `Review, Refactor & Flash Notes`,
          taskType: 'revision' as const,
          estimatedMinutes: Math.max(30, Math.round(dailyMinutes * 0.8)),
          description: `Summarize what tripped you up and prepare 2 interview talking points.`,
          completed: false
        }
      ],
      miniProject: `Build a small, documented repository demo centered on ${primarySkill} for ${input.jobTitle}.`,
      revisionTask: `Explain ${primarySkill} trade-offs out loud in under 2 minutes without looking at notes.`
    };
  });

  return {
    title: `${input.jobTitle} — ${input.targetWeeks}-Week Study Plan`,
    targetWeeks: input.targetWeeks,
    hoursPerDay: input.hoursPerDay,
    summary: `Local Preview Mode roadmap (${input.currentLevel} level, ${input.hoursPerDay} hrs/day) prioritizing your missing skills first.`,
    weeks
  };
}

export function buildDemoInterviewQuestion(
  input: z.infer<typeof InterviewQuestionRequestSchema>
): InterviewQuestionResult {
  const focusSkill = input.skills[0] ?? input.jobTitle;
  const templates: Record<z.infer<typeof InterviewQuestionRequestSchema>['mode'], string> = {
    beginner: `In simple terms, how would you explain ${focusSkill} to a teammate, and where would you use it in a ${input.jobTitle} workflow?`,
    technical: `Walk through how you would debug an unexpected failure or bad data output while working with ${focusSkill} for ${input.jobTitle}.`,
    job_specific: `Imagine your first week as a ${input.jobTitle}: how would you combine ${focusSkill} with version control and testing to deliver a small task reliably?`,
    scenario: `Suppose a dataset or API response changes unexpectedly right before a team demo. How would you investigate and communicate the issue?`,
    hr: `Tell me about a challenging technical concept like ${focusSkill} that you learned recently—how did you break it down and verify your understanding?`
  };

  return {
    question: templates[input.mode],
    focusSkill,
    difficulty: input.mode === 'technical' ? 'intermediate' : 'beginner',
    hints: [
      'Start with a clear 1-sentence definition before giving a concrete example.',
      'Mention one edge case or verification step you would check.'
    ],
    evaluationCriteria: [
      'Directly addresses the question',
      'Shows conceptual clarity',
      'Includes practical steps or examples'
    ]
  };
}

export function buildDemoInterviewEvaluation(
  input: z.infer<typeof InterviewEvaluateRequestSchema>
): InterviewEvaluateResult {
  const words = input.answer.trim().split(/\s+/).length;
  const base = Math.min(18, Math.max(11, Math.round(10 + Math.min(words, 80) / 10)));
  const relevance = Math.min(20, base + 1);
  const conceptualUnderstanding = Math.min(20, base);
  const clarity = Math.min(20, words >= 18 ? base + 1 : base - 1);
  const completeness = Math.min(20, words >= 30 ? base : base - 2);
  const practicalReasoning = Math.min(
    20,
    /example|because|step|test|check|first|then/i.test(input.answer) ? base + 1 : base - 1
  );
  const overallScore =
    relevance + conceptualUnderstanding + clarity + completeness + practicalReasoning;

  return {
    overallScore,
    rubric: {
      relevance,
      conceptualUnderstanding,
      clarity,
      completeness,
      practicalReasoning
    },
    strengths: [
      'Addressed the core prompt in your own words.',
      words >= 20
        ? 'Provided helpful context and elaboration.'
        : 'Concise response structure.'
    ],
    gaps:
      words < 25
        ? ['Answer is brief — adding a concrete example or edge case will strengthen it.']
        : ['Consider explicitly calling out how you would verify correctness or measure success.'],
    improvements: [
      'Use a structured flow: Definition -> Concrete Example -> Verification / Edge Case.'
    ],
    sampleStrongOutline: `Start by defining ${input.focusSkill ?? 'the concept'} clearly, walk through a short concrete example relevant to ${input.jobTitle}, and close with how you validate your result.`,
    disclaimer:
      'Local Preview Mode rubric feedback (set GEMINI_API_KEY in .env for Gemini AI coaching). Practice feedback only, not a hiring assessment.'
  };
}

export function buildDemoProjects(
  input: z.infer<typeof ProjectRecommendationRequestSchema>
): ProjectRecommendationResult {
  const focus = input.missingSkills.length > 0 ? input.missingSkills : input.requiredSkills;
  const primary = focus[0] ?? 'Python';
  const secondary = focus[1] ?? input.requiredSkills[0] ?? 'Git & GitHub';

  return {
    projects: [
      {
        id: 'demo-proj-1',
        title: `${input.jobTitle} Starter Lab: ${primary} Mini-Pipeline`,
        problemStatement: `Build a clean, reproducible mini-project applying ${primary} and ${secondary} to a realistic student dataset or workflow.`,
        technologiesRequired: Array.from(new Set([primary, secondary, 'Git & GitHub'])).slice(0, 5),
        skillsDeveloped: [primary, secondary, 'Technical Documentation'],
        difficulty: 'beginner',
        estimatedHours: 8,
        expectedOutcome: 'Public GitHub repository with setup guide, tests, and sample outputs.',
        implementationMilestones: [
          `Set up project repository and environment for ${primary}`,
          'Implement core processing logic with sample inputs',
          'Add basic validation and edge-case checks',
          'Write a clear README explaining architecture and takeaways'
        ]
      },
      {
        id: 'demo-proj-2',
        title: `Interactive ${input.jobTitle} Portfolio Explorer`,
        problemStatement: `Create an end-to-end tool showcasing ${focus.slice(0, 3).join(', ')} with clear visual metrics and reproducible tests.`,
        technologiesRequired: focus.slice(0, 4),
        skillsDeveloped: focus.slice(0, 4),
        difficulty: input.experienceLevel === 'advanced' ? 'advanced' : 'intermediate',
        estimatedHours: 14,
        expectedOutcome: 'Deployed live demo link + walkthrough notes ready for interviews.',
        implementationMilestones: [
          'Design data schema and component/module boundaries',
          'Implement core workflow end-to-end',
          'Write unit tests for main edge cases',
          'Record a 2-minute demo walkthrough'
        ]
      }
    ]
  };
}

export function buildDemoChatResponse(
  input: z.infer<typeof ChatRequestSchema>
): ChatResponse {
  const role = input.context?.jobTitle ?? 'your target role';
  const missing = input.context?.missingSkills?.slice(0, 3) ?? [];
  const required = input.context?.requiredSkills?.slice(0, 4) ?? [];

  const replyParts = [
    `[Local Preview Mode — connect GEMINI_API_KEY in .env for live Gemini coaching]`,
    `For ${role}${required.length ? ` (focusing on ${required.join(', ')})` : ''}, prioritize foundational skills before advanced tooling.`
  ];

  if (missing.length > 0) {
    replyParts.push(
      `Based on your saved context, closing ${missing.join(', ')} with one small hands-on build and 2–3 mock interview answers will give you the strongest momentum.`
    );
  } else {
    replyParts.push(
      `Focus on turning each checklist skill into a concrete mini-exercise and rehearsing out-loud explanations in the Mock Interview Studio.`
    );
  }

  return {
    reply: replyParts.join('\n\n'),
    suggestedFollowUps: [
      `How should I structure a starter project for ${role}?`,
      'What should I study in a 30-minute sprint today?',
      'How do I explain partial skills honestly in an interview?'
    ]
  };
}
