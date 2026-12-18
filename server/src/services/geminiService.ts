import { createHash } from 'node:crypto';
import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { z } from 'zod';
import { envConfig } from '../config/env.js';
import { AppError, extractAndParseJson } from '../utils/jsonParser.js';
import { logger } from '../utils/logger.js';
import {
  ChatResponseSchema,
  InterviewEvaluateResultSchema,
  InterviewQuestionResultSchema,
  JobAnalysisResultSchema,
  ProjectRecommendationResultSchema,
  ResumeMatchResultSchema,
  RoadmapResultSchema,
  SkillGapResultSchema,
  type ChatResponse,
  type InterviewEvaluateResult,
  type InterviewQuestionResult,
  type JobAnalysisResult,
  type ProjectRecommendationResult,
  type ResumeMatchResult,
  type RoadmapResult,
  type SkillGapResult
} from '../types/schemas.js';
import {
  buildChatPrompt,
  buildInterviewEvaluatePrompt,
  buildInterviewQuestionPrompt,
  buildJobAnalysisPrompt,
  buildProjectRecommendationPrompt,
  buildResumeMatchPrompt,
  buildRoadmapPrompt,
  buildSkillGapPrompt
} from '../prompts/skillmatePrompts.js';
import {
  buildDemoChatResponse,
  buildDemoInterviewEvaluation,
  buildDemoInterviewQuestion,
  buildDemoJobAnalysis,
  buildDemoProjects,
  buildDemoResumeMatch,
  buildDemoRoadmap,
  buildDemoSkillGap
} from './demoAiService.js';

const skillItemGenSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    importance: { type: Type.STRING, enum: ['mandatory', 'preferred'] },
    level: { type: Type.STRING, enum: ['beginner', 'intermediate', 'advanced'] },
    evidence: { type: Type.STRING }
  },
  required: ['name', 'importance', 'level', 'evidence']
};

const GEMINI_SCHEMAS = {
  jobAnalysis: {
    type: Type.OBJECT,
    properties: {
      jobTitle: { type: Type.STRING },
      companyName: { type: Type.STRING },
      experienceLevel: { type: Type.STRING },
      requiredQualifications: { type: Type.ARRAY, items: { type: Type.STRING } },
      responsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
      toolsAndTechnologies: { type: Type.ARRAY, items: { type: Type.STRING } },
      roleExplanation: {
        type: Type.OBJECT,
        properties: {
          whatJobMeans: { type: Type.STRING },
          dailyWork: { type: Type.ARRAY, items: { type: Type.STRING } },
          mainResponsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
          requiredKnowledge: { type: Type.ARRAY, items: { type: Type.STRING } },
          suitableFor: { type: Type.STRING },
          beginnerSummary: { type: Type.STRING }
        },
        required: [
          'whatJobMeans',
          'dailyWork',
          'mainResponsibilities',
          'requiredKnowledge',
          'suitableFor',
          'beginnerSummary'
        ]
      },
      technicalSkills: {
        type: Type.OBJECT,
        properties: {
          programmingLanguages: { type: Type.ARRAY, items: skillItemGenSchema },
          frameworks: { type: Type.ARRAY, items: skillItemGenSchema },
          databases: { type: Type.ARRAY, items: skillItemGenSchema },
          tools: { type: Type.ARRAY, items: skillItemGenSchema },
          platforms: { type: Type.ARRAY, items: skillItemGenSchema },
          technicalConcepts: { type: Type.ARRAY, items: skillItemGenSchema }
        },
        required: [
          'programmingLanguages',
          'frameworks',
          'databases',
          'tools',
          'platforms',
          'technicalConcepts'
        ]
      },
      softSkills: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            importance: { type: Type.STRING, enum: ['mandatory', 'preferred'] },
            context: { type: Type.STRING }
          },
          required: ['name', 'importance', 'context']
        }
      },
      checklist: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            skillName: { type: Type.STRING },
            category: { type: Type.STRING },
            whyImportant: { type: Type.STRING },
            priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
            level: { type: Type.STRING, enum: ['beginner', 'intermediate', 'advanced'] },
            practicalActivity: { type: Type.STRING },
            completed: { type: Type.BOOLEAN }
          },
          required: [
            'id',
            'skillName',
            'category',
            'whyImportant',
            'priority',
            'level',
            'practicalActivity',
            'completed'
          ]
        }
      },
      skillDependencies: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            skillName: { type: Type.STRING },
            prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
            category: { type: Type.STRING },
            learningOrder: { type: Type.INTEGER },
            relationshipNote: { type: Type.STRING },
            confidenceType: {
              type: Type.STRING,
              enum: ['established_prerequisite', 'suggested_learning_order']
            }
          },
          required: [
            'id',
            'skillName',
            'prerequisites',
            'category',
            'learningOrder',
            'relationshipNote',
            'confidenceType'
          ]
        }
      },
      groundingNote: { type: Type.STRING }
    },
    required: [
      'jobTitle',
      'companyName',
      'experienceLevel',
      'requiredQualifications',
      'responsibilities',
      'toolsAndTechnologies',
      'roleExplanation',
      'technicalSkills',
      'softSkills',
      'checklist',
      'skillDependencies',
      'groundingNote'
    ]
  } satisfies Schema,

  resumeMatch: {
    type: Type.OBJECT,
    properties: {
      matchScore: { type: Type.INTEGER },
      scoreBreakdown: {
        type: Type.OBJECT,
        properties: {
          matchedMandatoryCount: { type: Type.INTEGER },
          totalMandatoryCount: { type: Type.INTEGER },
          matchedPreferredCount: { type: Type.INTEGER },
          totalPreferredCount: { type: Type.INTEGER },
          formulaExplanation: { type: Type.STRING }
        },
        required: [
          'matchedMandatoryCount',
          'totalMandatoryCount',
          'matchedPreferredCount',
          'totalPreferredCount',
          'formulaExplanation'
        ]
      },
      matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      relevantProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
      relevantExperience: { type: Type.ARRAY, items: { type: Type.STRING } },
      qualifications: { type: Type.ARRAY, items: { type: Type.STRING } },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
      disclaimer: { type: Type.STRING }
    },
    required: [
      'matchScore',
      'scoreBreakdown',
      'matchingSkills',
      'missingSkills',
      'relevantProjects',
      'relevantExperience',
      'qualifications',
      'strengths',
      'improvements',
      'disclaimer'
    ]
  } satisfies Schema,

  skillGap: {
    type: Type.OBJECT,
    properties: {
      possessedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      partiallyKnownSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      highPriorityGaps: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            reason: { type: Type.STRING },
            estimatedEffort: { type: Type.STRING }
          },
          required: ['skill', 'reason', 'estimatedEffort']
        }
      },
      suggestedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
      coveragePercent: { type: Type.NUMBER }
    },
    required: [
      'possessedSkills',
      'partiallyKnownSkills',
      'missingSkills',
      'highPriorityGaps',
      'suggestedNextSteps',
      'coveragePercent'
    ]
  } satisfies Schema,

  roadmap: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      targetWeeks: { type: Type.INTEGER },
      hoursPerDay: { type: Type.NUMBER },
      summary: { type: Type.STRING },
      weeks: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            weekNumber: { type: Type.INTEGER },
            theme: { type: Type.STRING },
            objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
            dailyTasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  dayLabel: { type: Type.STRING },
                  title: { type: Type.STRING },
                  taskType: {
                    type: Type.STRING,
                    enum: ['study', 'practice', 'mini_project', 'revision']
                  },
                  estimatedMinutes: { type: Type.INTEGER },
                  description: { type: Type.STRING },
                  completed: { type: Type.BOOLEAN }
                },
                required: [
                  'id',
                  'dayLabel',
                  'title',
                  'taskType',
                  'estimatedMinutes',
                  'description',
                  'completed'
                ]
              }
            },
            miniProject: { type: Type.STRING },
            revisionTask: { type: Type.STRING }
          },
          required: [
            'weekNumber',
            'theme',
            'objectives',
            'dailyTasks',
            'miniProject',
            'revisionTask'
          ]
        }
      }
    },
    required: ['title', 'targetWeeks', 'hoursPerDay', 'summary', 'weeks']
  } satisfies Schema,

  interviewQuestion: {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      focusSkill: { type: Type.STRING },
      difficulty: { type: Type.STRING, enum: ['beginner', 'intermediate', 'advanced'] },
      hints: { type: Type.ARRAY, items: { type: Type.STRING } },
      evaluationCriteria: { type: Type.ARRAY, items: { type: Type.STRING } }
    },
    required: ['question', 'focusSkill', 'difficulty', 'hints', 'evaluationCriteria']
  } satisfies Schema,

  interviewEvaluate: {
    type: Type.OBJECT,
    properties: {
      overallScore: { type: Type.INTEGER },
      rubric: {
        type: Type.OBJECT,
        properties: {
          relevance: { type: Type.INTEGER },
          conceptualUnderstanding: { type: Type.INTEGER },
          clarity: { type: Type.INTEGER },
          completeness: { type: Type.INTEGER },
          practicalReasoning: { type: Type.INTEGER }
        },
        required: [
          'relevance',
          'conceptualUnderstanding',
          'clarity',
          'completeness',
          'practicalReasoning'
        ]
      },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
      sampleStrongOutline: { type: Type.STRING },
      disclaimer: { type: Type.STRING }
    },
    required: [
      'overallScore',
      'rubric',
      'strengths',
      'gaps',
      'improvements',
      'sampleStrongOutline',
      'disclaimer'
    ]
  } satisfies Schema,

  projects: {
    type: Type.OBJECT,
    properties: {
      projects: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            problemStatement: { type: Type.STRING },
            technologiesRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
            skillsDeveloped: { type: Type.ARRAY, items: { type: Type.STRING } },
            difficulty: { type: Type.STRING, enum: ['beginner', 'intermediate', 'advanced'] },
            estimatedHours: { type: Type.INTEGER },
            expectedOutcome: { type: Type.STRING },
            implementationMilestones: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: [
            'id',
            'title',
            'problemStatement',
            'technologiesRequired',
            'skillsDeveloped',
            'difficulty',
            'estimatedHours',
            'expectedOutcome',
            'implementationMilestones'
          ]
        }
      }
    },
    required: ['projects']
  } satisfies Schema,

  chat: {
    type: Type.OBJECT,
    properties: {
      reply: { type: Type.STRING },
      suggestedFollowUps: { type: Type.ARRAY, items: { type: Type.STRING } }
    },
    required: ['reply', 'suggestedFollowUps']
  } satisfies Schema
};

export interface GeminiClientAdapter {
  generateJsonText(params: {
    model: string;
    prompt: string;
    responseSchema: Schema;
    temperature?: number;
  }): Promise<string>;
}

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

function getHttpStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: unknown }).status;
    return typeof status === 'number' ? status : undefined;
  }
  return undefined;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class GeminiService {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly cacheTtlMs = 10 * 60 * 1000;
  private readonly maxCacheEntries = 100;
  private readonly adapter?: GeminiClientAdapter;
  private readonly models: string[];
  private readonly apiKey: string;
  private readonly enableDemoFallback: boolean;

  constructor(options?: {
    adapter?: GeminiClientAdapter;
    apiKey?: string;
    models?: string[];
    enableDemoFallback?: boolean;
  }) {
    this.adapter = options?.adapter;
    this.apiKey = options?.apiKey ?? envConfig.geminiApiKey;
    this.models = options?.models ?? envConfig.geminiFallbackModels;
    this.enableDemoFallback = options?.enableDemoFallback ?? envConfig.enableLocalAiFallback;
  }

  public isConfigured(): boolean {
    return Boolean(this.adapter || this.apiKey);
  }

  public isDemoFallbackActive(): boolean {
    return !this.adapter && !this.apiKey && this.enableDemoFallback;
  }

  private shouldUseDemoFallback(): boolean {
    return this.isDemoFallbackActive();
  }

  private getDefaultAdapter(): GeminiClientAdapter {
    if (!this.apiKey) {
      throw new AppError(
        'GEMINI_API_KEY is not configured on the server. Add your Google AI Studio API key to .env.',
        503,
        'GEMINI_NOT_CONFIGURED'
      );
    }

    const ai = new GoogleGenAI({ apiKey: this.apiKey });
    return {
      async generateJsonText({ model, prompt, responseSchema, temperature = 0.25 }) {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            temperature,
            responseMimeType: 'application/json',
            responseSchema
          }
        });
        return response.text ?? '';
      }
    };
  }

  private makeCacheKey(feature: string, prompt: string): string {
    return createHash('sha256').update(`${feature}:${prompt}`).digest('hex');
  }

  private readCache<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.value as T;
  }

  private writeCache(key: string, value: unknown): void {
    if (this.cache.size >= this.maxCacheEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + this.cacheTtlMs
    });
  }

  private async runStructuredPrompt<T>(params: {
    feature: string;
    prompt: string;
    responseSchema: Schema;
    zodSchema: z.ZodType<T>;
    temperature?: number;
    useCache?: boolean;
  }): Promise<T> {
    const useCache = params.useCache ?? true;
    const cacheKey = this.makeCacheKey(params.feature, params.prompt);

    if (useCache) {
      const cached = this.readCache<T>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const adapter = this.adapter ?? this.getDefaultAdapter();
    let lastError: unknown;

    for (const model of this.models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const rawText = await adapter.generateJsonText({
            model,
            prompt: params.prompt,
            responseSchema: params.responseSchema,
            temperature: params.temperature
          });

          const parsedJson = extractAndParseJson(rawText);
          const validated = params.zodSchema.safeParse(parsedJson);

          if (!validated.success) {
            logger.warn('Gemini JSON failed schema validation', {
              feature: params.feature,
              model,
              issues: validated.error.issues.slice(0, 3)
            });
            throw new AppError(
              'AI returned an incomplete response structure. Please try again.',
              502,
              'AI_SCHEMA_VALIDATION_FAILED'
            );
          }

          if (useCache) {
            this.writeCache(cacheKey, validated.data);
          }
          return validated.data;
        } catch (error) {
          lastError = error;
          const status = getHttpStatus(error);
          const msg = error instanceof Error ? error.message.toLowerCase() : '';

          // Model not found / deprecated -> immediately try next configured fallback model
          if (status === 404 || msg.includes('not found') || msg.includes('deprecated')) {
            logger.warn('Configured Gemini model unavailable, trying fallback model', {
              model,
              feature: params.feature
            });
            break;
          }

          // Transient rate limit / temporary unavailability -> brief retry
          if ((status === 429 || status === 503 || msg.includes('quota')) && attempt === 0) {
            await sleep(600);
            continue;
          }

          if (status === 429 || msg.includes('quota') || msg.includes('resource_exhausted')) {
            throw new AppError(
              'Gemini API quota limit reached right now. Please wait a moment and try again.',
              429,
              'AI_QUOTA_EXCEEDED'
            );
          }

          if (error instanceof AppError) {
            throw error;
          }

          throw new AppError(
            'Gemini AI service temporarily failed to process your request.',
            502,
            'AI_UPSTREAM_ERROR'
          );
        }
      }
    }

    if (lastError instanceof AppError) {
      throw lastError;
    }

    throw new AppError(
      'Unable to reach an active supported Gemini model. Verify GEMINI_MODEL and GEMINI_API_KEY.',
      502,
      'AI_MODEL_UNAVAILABLE'
    );
  }

  public async analyzeJobDescription(jobDescription: string): Promise<JobAnalysisResult> {
    if (this.shouldUseDemoFallback()) {
      logger.info('Serving local preview job analysis (GEMINI_API_KEY unset)');
      return buildDemoJobAnalysis(jobDescription);
    }
    return this.runStructuredPrompt({
      feature: 'job_analysis',
      prompt: buildJobAnalysisPrompt(jobDescription),
      responseSchema: GEMINI_SCHEMAS.jobAnalysis,
      zodSchema: JobAnalysisResultSchema,
      temperature: 0.2
    });
  }

  public async matchResumeToJob(params: {
    jobTitle: string;
    jobDescription: string;
    resumeText: string;
  }): Promise<ResumeMatchResult> {
    if (this.shouldUseDemoFallback()) {
      logger.info('Serving local preview resume match (GEMINI_API_KEY unset)');
      return buildDemoResumeMatch(params);
    }
    return this.runStructuredPrompt({
      feature: 'resume_match',
      prompt: buildResumeMatchPrompt(params),
      responseSchema: GEMINI_SCHEMAS.resumeMatch,
      zodSchema: ResumeMatchResultSchema,
      temperature: 0.2
    });
  }

  public async analyzeSkillGap(
    input: Parameters<typeof buildSkillGapPrompt>[0]
  ): Promise<SkillGapResult> {
    if (this.shouldUseDemoFallback()) {
      return buildDemoSkillGap(input);
    }
    return this.runStructuredPrompt({
      feature: 'skill_gap',
      prompt: buildSkillGapPrompt(input),
      responseSchema: GEMINI_SCHEMAS.skillGap,
      zodSchema: SkillGapResultSchema,
      temperature: 0.2
    });
  }

  public async generateLearningRoadmap(
    input: Parameters<typeof buildRoadmapPrompt>[0]
  ): Promise<RoadmapResult> {
    if (this.shouldUseDemoFallback()) {
      return buildDemoRoadmap(input);
    }
    return this.runStructuredPrompt({
      feature: 'roadmap',
      prompt: buildRoadmapPrompt(input),
      responseSchema: GEMINI_SCHEMAS.roadmap,
      zodSchema: RoadmapResultSchema,
      temperature: 0.3
    });
  }

  public async generateInterviewQuestion(
    input: Parameters<typeof buildInterviewQuestionPrompt>[0]
  ): Promise<InterviewQuestionResult> {
    if (this.shouldUseDemoFallback()) {
      return buildDemoInterviewQuestion(input);
    }
    return this.runStructuredPrompt({
      feature: 'interview_question',
      prompt: buildInterviewQuestionPrompt(input),
      responseSchema: GEMINI_SCHEMAS.interviewQuestion,
      zodSchema: InterviewQuestionResultSchema,
      temperature: 0.5,
      useCache: false
    });
  }

  public async evaluateInterviewAnswer(
    input: Parameters<typeof buildInterviewEvaluatePrompt>[0]
  ): Promise<InterviewEvaluateResult> {
    if (this.shouldUseDemoFallback()) {
      return buildDemoInterviewEvaluation(input);
    }
    return this.runStructuredPrompt({
      feature: 'interview_evaluate',
      prompt: buildInterviewEvaluatePrompt(input),
      responseSchema: GEMINI_SCHEMAS.interviewEvaluate,
      zodSchema: InterviewEvaluateResultSchema,
      temperature: 0.25,
      useCache: false
    });
  }

  public async recommendProjects(
    input: Parameters<typeof buildProjectRecommendationPrompt>[0]
  ): Promise<ProjectRecommendationResult> {
    if (this.shouldUseDemoFallback()) {
      return buildDemoProjects(input);
    }
    return this.runStructuredPrompt({
      feature: 'projects',
      prompt: buildProjectRecommendationPrompt(input),
      responseSchema: GEMINI_SCHEMAS.projects,
      zodSchema: ProjectRecommendationResultSchema,
      temperature: 0.35
    });
  }

  public async chatAssistant(input: Parameters<typeof buildChatPrompt>[0]): Promise<ChatResponse> {
    if (this.shouldUseDemoFallback()) {
      return buildDemoChatResponse(input);
    }
    return this.runStructuredPrompt({
      feature: 'chat',
      prompt: buildChatPrompt(input),
      responseSchema: GEMINI_SCHEMAS.chat,
      zodSchema: ChatResponseSchema,
      temperature: 0.4,
      useCache: false
    });
  }
}

export const defaultGeminiService = new GeminiService();
