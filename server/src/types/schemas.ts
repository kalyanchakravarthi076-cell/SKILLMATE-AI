import { z } from 'zod';

export const SkillItemSchema = z.object({
  name: z.string().min(1),
  importance: z.enum(['mandatory', 'preferred']),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  evidence: z.string().default('Mentioned in job description')
});

export const SoftSkillItemSchema = z.object({
  name: z.string().min(1),
  importance: z.enum(['mandatory', 'preferred']),
  context: z.string().min(1)
});

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  skillName: z.string().min(1),
  category: z.string().min(1),
  whyImportant: z.string().min(1),
  priority: z.enum(['high', 'medium', 'low']),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  practicalActivity: z.string().min(1),
  completed: z.boolean().default(false)
});

export const SkillDependencyNodeSchema = z.object({
  id: z.string().min(1),
  skillName: z.string().min(1),
  prerequisites: z.array(z.string()).default([]),
  category: z.string().min(1),
  learningOrder: z.number().int().min(1),
  relationshipNote: z.string().min(1),
  confidenceType: z.enum(['established_prerequisite', 'suggested_learning_order'])
});

export const JobAnalysisRequestSchema = z.object({
  jobDescription: z
    .string()
    .trim()
    .min(30, 'Please enter a job description with at least 30 characters.')
    .max(25000, 'Job description must be 25,000 characters or fewer.')
});

export const JobAnalysisResultSchema = z.object({
  jobTitle: z.string().min(1),
  companyName: z.string().default('Not specified'),
  experienceLevel: z.string().min(1),
  requiredQualifications: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
  toolsAndTechnologies: z.array(z.string()).default([]),
  roleExplanation: z.object({
    whatJobMeans: z.string().min(1),
    dailyWork: z.array(z.string()).min(1),
    mainResponsibilities: z.array(z.string()).min(1),
    requiredKnowledge: z.array(z.string()).min(1),
    suitableFor: z.string().min(1),
    beginnerSummary: z.string().min(1)
  }),
  technicalSkills: z.object({
    programmingLanguages: z.array(SkillItemSchema).default([]),
    frameworks: z.array(SkillItemSchema).default([]),
    databases: z.array(SkillItemSchema).default([]),
    tools: z.array(SkillItemSchema).default([]),
    platforms: z.array(SkillItemSchema).default([]),
    technicalConcepts: z.array(SkillItemSchema).default([])
  }),
  softSkills: z.array(SoftSkillItemSchema).default([]),
  checklist: z.array(ChecklistItemSchema).default([]),
  skillDependencies: z.array(SkillDependencyNodeSchema).default([]),
  groundingNote: z
    .string()
    .default(
      'Extracted directly from your supplied job description. Dependencies marked as suggested learning order represent recommended study sequencing.'
    )
});

export const ResumeMatchResultSchema = z.object({
  matchScore: z.number().min(0).max(100),
  scoreBreakdown: z.object({
    matchedMandatoryCount: z.number().int().min(0),
    totalMandatoryCount: z.number().int().min(0),
    matchedPreferredCount: z.number().int().min(0),
    totalPreferredCount: z.number().int().min(0),
    formulaExplanation: z.string().min(1)
  }),
  matchingSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  relevantProjects: z.array(z.string()).default([]),
  relevantExperience: z.array(z.string()).default([]),
  qualifications: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  disclaimer: z
    .string()
    .default(
      'This score measures keyword and skill alignment between the provided resume text and job description. It does not predict hiring probability.'
    )
});

export const SkillGapRequestSchema = z.object({
  jobTitle: z.string().trim().min(1).max(200),
  requiredSkills: z.array(z.string().trim().min(1)).min(1).max(100),
  preferredSkills: z.array(z.string().trim().min(1)).max(100).default([]),
  currentSkills: z.array(z.string().trim().min(1)).max(100).default([]),
  partialSkills: z.array(z.string().trim().min(1)).max(100).default([])
});

export const SkillGapResultSchema = z.object({
  possessedSkills: z.array(z.string()).default([]),
  partiallyKnownSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  highPriorityGaps: z
    .array(
      z.object({
        skill: z.string().min(1),
        reason: z.string().min(1),
        estimatedEffort: z.string().min(1)
      })
    )
    .default([]),
  suggestedNextSteps: z.array(z.string()).default([]),
  coveragePercent: z.number().min(0).max(100)
});

export const RoadmapRequestSchema = z.object({
  jobTitle: z.string().trim().min(1).max(200),
  currentLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  hoursPerDay: z.number().min(0.5).max(12),
  targetWeeks: z.number().int().min(1).max(24),
  currentSkills: z.array(z.string().trim().min(1)).max(100).default([]),
  targetSkills: z.array(z.string().trim().min(1)).min(1).max(100)
});

export const RoadmapDailyTaskSchema = z.object({
  id: z.string().min(1),
  dayLabel: z.string().min(1),
  title: z.string().min(1),
  taskType: z.enum(['study', 'practice', 'mini_project', 'revision']),
  estimatedMinutes: z.number().int().min(10).max(720),
  description: z.string().min(1),
  completed: z.boolean().default(false)
});

export const RoadmapResultSchema = z.object({
  title: z.string().min(1),
  targetWeeks: z.number().int().min(1),
  hoursPerDay: z.number().min(0.5),
  summary: z.string().min(1),
  weeks: z
    .array(
      z.object({
        weekNumber: z.number().int().min(1),
        theme: z.string().min(1),
        objectives: z.array(z.string()).min(1),
        dailyTasks: z.array(RoadmapDailyTaskSchema).min(1),
        miniProject: z.string().min(1),
        revisionTask: z.string().min(1)
      })
    )
    .min(1)
});

export const InterviewModeSchema = z.enum([
  'technical',
  'hr',
  'scenario',
  'beginner',
  'job_specific'
]);

export const InterviewQuestionRequestSchema = z.object({
  mode: InterviewModeSchema,
  jobTitle: z.string().trim().min(1).max(200),
  skills: z.array(z.string().trim().min(1)).max(50).default([]),
  previousQuestions: z.array(z.string()).max(20).default([])
});

export const InterviewQuestionResultSchema = z.object({
  question: z.string().min(1),
  focusSkill: z.string().min(1),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  hints: z.array(z.string()).default([]),
  evaluationCriteria: z.array(z.string()).min(1)
});

export const InterviewEvaluateRequestSchema = z.object({
  mode: InterviewModeSchema,
  jobTitle: z.string().trim().min(1).max(200),
  question: z.string().trim().min(5).max(3000),
  answer: z.string().trim().min(5, 'Please provide a fuller answer to evaluate.').max(10000),
  focusSkill: z.string().trim().max(150).optional()
});

export const InterviewEvaluateResultSchema = z.object({
  overallScore: z.number().min(0).max(100),
  rubric: z.object({
    relevance: z.number().min(0).max(20),
    conceptualUnderstanding: z.number().min(0).max(20),
    clarity: z.number().min(0).max(20),
    completeness: z.number().min(0).max(20),
    practicalReasoning: z.number().min(0).max(20)
  }),
  strengths: z.array(z.string()).default([]),
  gaps: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  sampleStrongOutline: z.string().min(1),
  disclaimer: z
    .string()
    .default(
      'AI practice feedback is meant for learning and reflection. It is not an objective or formal hiring assessment.'
    )
});

export const ProjectRecommendationRequestSchema = z.object({
  jobTitle: z.string().trim().min(1).max(200),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  requiredSkills: z.array(z.string().trim().min(1)).min(1).max(100),
  existingSkills: z.array(z.string().trim().min(1)).max(100).default([]),
  missingSkills: z.array(z.string().trim().min(1)).max(100).default([])
});

export const ProjectRecommendationResultSchema = z.object({
  projects: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        problemStatement: z.string().min(1),
        technologiesRequired: z.array(z.string()).min(1),
        skillsDeveloped: z.array(z.string()).min(1),
        difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
        estimatedHours: z.number().int().min(1).max(300),
        expectedOutcome: z.string().min(1),
        implementationMilestones: z.array(z.string()).min(2)
      })
    )
    .min(1)
});

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(6000)
});

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  history: z.array(ChatMessageSchema).max(20).default([]),
  context: z
    .object({
      jobTitle: z.string().max(200).optional(),
      requiredSkills: z.array(z.string()).max(60).optional(),
      missingSkills: z.array(z.string()).max(60).optional(),
      resumeScore: z.number().min(0).max(100).optional(),
      roadmapSummary: z.string().max(2000).optional(),
      recommendedProjects: z.array(z.string()).max(15).optional()
    })
    .optional()
});

export const ChatResponseSchema = z.object({
  reply: z.string().min(1),
  suggestedFollowUps: z.array(z.string()).max(4).default([])
});

export const AuthRegisterSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128)
});

export const AuthLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  password: z.string().min(1, 'Password is required.').max(128)
});

export const ProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(120).optional(),
  college: z.string().trim().max(160).optional(),
  degree: z.string().trim().max(160).optional(),
  graduationYear: z.string().trim().max(20).optional(),
  targetRole: z.string().trim().max(160).optional(),
  currentSkills: z.array(z.string().trim().min(1).max(200)).max(100).optional(),
  partialSkills: z.array(z.string().trim().min(1).max(200)).max(100).optional(),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional()
});

export const SaveJobAnalysisRequestSchema = z.object({
  payload: JobAnalysisResultSchema,
  rawDescription: z.string().trim().min(1).max(30000),
  isSampleData: z.boolean().default(false)
});

export const ToggleChecklistRequestSchema = z.object({
  itemId: z.string().trim().min(1).max(128)
});

export const SaveResumeMatchRequestSchema = z.object({
  analysisId: z.string().trim().min(1).max(128),
  jobTitle: z.string().trim().min(1).max(300),
  result: ResumeMatchResultSchema.extend({
    fileName: z.string().trim().min(1).max(300),
    pageCount: z.number().int().min(0).max(500).optional()
  })
});

export const SaveSkillGapRequestSchema = z.object({
  analysisId: z.string().trim().min(1).max(128),
  jobTitle: z.string().trim().min(1).max(300),
  skillGap: SkillGapResultSchema
});

export const SaveRoadmapRequestSchema = z.object({
  analysisId: z.string().trim().min(1).max(128),
  jobTitle: z.string().trim().min(1).max(300),
  payload: RoadmapResultSchema
});

export const ToggleRoadmapTaskRequestSchema = z.object({
  taskId: z.string().trim().min(1).max(128)
});

export const SaveInterviewRequestSchema = z.object({
  analysisId: z.string().trim().min(1).max(128),
  jobTitle: z.string().trim().min(1).max(300),
  mode: InterviewModeSchema,
  question: z.string().trim().min(1).max(3000),
  focusSkill: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(15000),
  evaluation: InterviewEvaluateResultSchema
});

export const SaveProjectsRequestSchema = z.object({
  analysisId: z.string().trim().min(1).max(128),
  jobTitle: z.string().trim().min(1).max(300),
  projects: ProjectRecommendationResultSchema.shape.projects
});

export const UpdateProjectProgressRequestSchema = z.object({
  status: z.enum(['recommended', 'in_progress', 'completed']),
  completedMilestones: z.array(z.string().trim().min(1).max(500)).max(50)
});

export type JobAnalysisResult = z.infer<typeof JobAnalysisResultSchema>;
export type ResumeMatchResult = z.infer<typeof ResumeMatchResultSchema>;
export type SkillGapResult = z.infer<typeof SkillGapResultSchema>;
export type RoadmapResult = z.infer<typeof RoadmapResultSchema>;
export type InterviewQuestionResult = z.infer<typeof InterviewQuestionResultSchema>;
export type InterviewEvaluateResult = z.infer<typeof InterviewEvaluateResultSchema>;
export type ProjectRecommendationResult = z.infer<typeof ProjectRecommendationResultSchema>;
export type ChatResponse = z.infer<typeof ChatResponseSchema>;
