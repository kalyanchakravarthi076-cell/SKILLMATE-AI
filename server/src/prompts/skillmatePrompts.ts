import type { z } from 'zod';
import type {
  ChatRequestSchema,
  InterviewEvaluateRequestSchema,
  InterviewQuestionRequestSchema,
  ProjectRecommendationRequestSchema,
  RoadmapRequestSchema,
  SkillGapRequestSchema
} from '../types/schemas.js';

const GROUNDING_RULES = `
STRICT GROUNDING & ACCURACY RULES:
1. Base every claim strictly on the user-supplied text. NEVER invent employer requirements, company names, degrees, years of experience, resume projects, or candidate credentials not present in the input.
2. If a detail (such as company name or minimum degree) is absent from the input, write "Not specified" or leave the array empty rather than guessing.
3. Keep explanations clear, beginner-friendly, encouraging, and practical for college students.
4. Return ONLY valid JSON matching the requested schema.
`.trim();

export function buildJobAnalysisPrompt(jobDescription: string): string {
  return `
${GROUNDING_RULES}

TASK: Analyze the following job or internship description for a college student.
Extract structured details, write a plain-English role explanation, categorize technical and soft skills (distinguishing mandatory vs preferred requirements where supported), build a prioritized learning checklist, and generate a skill dependency map showing recommended learning order.

Rules for skillDependencies:
- Each node represents a key technical skill or concept from this job description.
- "prerequisites" must list skillName strings that appear in other nodes (or [] for foundational skills like "Basic Python" or "SQL").
- Set "confidenceType" to "established_prerequisite" for universally established dependencies (e.g. Python before NumPy/Pandas) and "suggested_learning_order" for study-sequencing recommendations.

JOB DESCRIPTION:
"""
${jobDescription}
"""
`.trim();
}

export function buildResumeMatchPrompt(params: {
  jobTitle: string;
  jobDescription: string;
  resumeText: string;
}): string {
  return `
${GROUNDING_RULES}

TASK: Compare the candidate's extracted resume text against the target job description.
- Only list skills, projects, experience, and qualifications that genuinely appear in the resume text.
- Do NOT fabricate achievements, jobs, or skills.
- Calculate a transparent matchScore (0 to 100) based strictly on mandatory and preferred skill alignment:
  - Weight mandatory requirements more heavily (approx 75%) and preferred/supporting alignment (approx 25%).
  - Populate scoreBreakdown accurately with matchedMandatoryCount, totalMandatoryCount, matchedPreferredCount, totalPreferredCount, and a plain-English formulaExplanation.
- Explicitly remind in "disclaimer" that this score reflects keyword and requirement alignment only, not hiring probability.

TARGET ROLE: ${params.jobTitle}

JOB DESCRIPTION:
"""
${params.jobDescription}
"""

EXTRACTED RESUME TEXT:
"""
${params.resumeText}
"""
`.trim();
}

export function buildSkillGapPrompt(input: z.infer<typeof SkillGapRequestSchema>): string {
  return `
${GROUNDING_RULES}

TASK: Perform a skill gap analysis comparing the target role's required/preferred skills against the student's current and partially known skills.
- Place skills the student already knows into possessedSkills.
- Place skills marked partial (or closely overlapping foundational variants) into partiallyKnownSkills.
- Place uncovered required/preferred skills into missingSkills.
- Prioritize the most critical missing skills in highPriorityGaps with realistic student effort estimates.
- Calculate coveragePercent accurately (0-100) reflecting covered + 0.5 * partial skills out of total required skills.

TARGET ROLE: ${input.jobTitle}
REQUIRED SKILLS: ${JSON.stringify(input.requiredSkills)}
PREFERRED SKILLS: ${JSON.stringify(input.preferredSkills)}
STUDENT CURRENT SKILLS: ${JSON.stringify(input.currentSkills)}
STUDENT PARTIAL SKILLS: ${JSON.stringify(input.partialSkills)}
`.trim();
}

export function buildRoadmapPrompt(input: z.infer<typeof RoadmapRequestSchema>): string {
  return `
${GROUNDING_RULES}

TASK: Build a realistic, week-by-week personalized learning roadmap tailored to a college student's available time.
- Target Duration: ${input.targetWeeks} weeks
- Available Study Time: ${input.hoursPerDay} hours/day
- Student Level: ${input.currentLevel}
- Current Skills: ${JSON.stringify(input.currentSkills)}
- Target Skills to Master: ${JSON.stringify(input.targetSkills)}

Rules:
- Keep daily tasks realistic for ${input.hoursPerDay} hours/day (estimatedMinutes should align with ${Math.round(input.hoursPerDay * 60)} minutes per study day).
- Order foundational skills before dependent skills.
- Include study, hands-on practice, a weekly miniProject, and a revisionTask in every week.
- Use unique IDs like "w1-d1", "w1-d2", etc., and initialize completed: false.
`.trim();
}

export function buildInterviewQuestionPrompt(
  input: z.infer<typeof InterviewQuestionRequestSchema>
): string {
  return `
${GROUNDING_RULES}

TASK: Generate ONE realistic mock interview question for a student preparing for "${input.jobTitle}".
- Interview Mode: ${input.mode}
- Target Skills Context: ${JSON.stringify(input.skills)}
- Avoid repeating these previous questions: ${JSON.stringify(input.previousQuestions)}

Mode Guidance:
- technical: Conceptual + practical coding/engineering understanding grounded in the target skills.
- hr: Motivation, teamwork, learning mindset, communication, and past academic/project reflection.
- scenario: Real workplace or team situation the candidate might face in this role.
- beginner: Supportive, fundamental check suitable for an intern or entry-level student.
- job_specific: Directly tied to the day-to-day responsibilities and tools of "${input.jobTitle}".
`.trim();
}

export function buildInterviewEvaluatePrompt(
  input: z.infer<typeof InterviewEvaluateRequestSchema>
): string {
  return `
${GROUNDING_RULES}

TASK: Evaluate a student's mock interview practice answer constructively.
- Role: ${input.jobTitle}
- Mode: ${input.mode}
- Focus Skill: ${input.focusSkill ?? 'General role readiness'}
- Question: "${input.question}"
- Student Answer:
"""
${input.answer}
"""

Score each of the 5 rubric criteria from 0 to 20 (their sum equals overallScore out of 100):
1. relevance
2. conceptualUnderstanding
3. clarity
4. completeness
5. practicalReasoning

Keep tone encouraging and actionable. Do not claim the score is an objective hiring assessment.
`.trim();
}

export function buildProjectRecommendationPrompt(
  input: z.infer<typeof ProjectRecommendationRequestSchema>
): string {
  return `
${GROUNDING_RULES}

TASK: Recommend 3 to 4 practical portfolio projects tailored to a student aiming for "${input.jobTitle}" (${input.experienceLevel} level).
- Required Role Skills: ${JSON.stringify(input.requiredSkills)}
- Student Existing Skills: ${JSON.stringify(input.existingSkills)}
- Student Missing Skills to Close: ${JSON.stringify(input.missingSkills)}

Rules:
- Put beginner-friendly projects first when appropriate.
- Every project must teach or apply skills actually listed in requiredSkills/missingSkills.
- Include realistic implementationMilestones (4-6 concrete steps), expectedOutcome, and estimatedHours.
`.trim();
}

export function buildChatPrompt(input: z.infer<typeof ChatRequestSchema>): string {
  const historyText =
    input.history.length > 0
      ? input.history
          .map((m) => `${m.role === 'user' ? 'Student' : 'SKILLMATE AI ASSISTANT'}: ${m.content}`)
          .join('\n')
      : 'No prior messages.';

  const contextBlock = input.context
    ? JSON.stringify(input.context, null, 2)
    : 'No active job analysis selected yet.';

  return `
${GROUNDING_RULES}

ROLE: You are SKILLMATE AI ASSISTANT, an encouraging AI career coach for college students.
Answer the student's question clearly, concisely, and accurately using ONLY the provided career context when relevant.
If the student asks about something missing from their selected job/resume context, clearly say what information is not in the provided context instead of inventing facts.

AUTHORIZED USER CONTEXT:
${contextBlock}

RECENT CONVERSATION:
${historyText}

CURRENT STUDENT QUESTION:
"${input.message}"
`.trim();
}
