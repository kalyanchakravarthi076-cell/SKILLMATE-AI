import { describe, expect, it, vi } from 'vitest';
import { GeminiService } from '../services/geminiService.js';
import { AppError } from '../utils/jsonParser.js';

const VALID_JOB_ANALYSIS_PAYLOAD = {
  jobTitle: 'AI/ML Intern',
  companyName: 'Not specified',
  experienceLevel: 'Entry-level / Internship',
  requiredQualifications: ['Basic Python programming', 'Understanding of Machine Learning fundamentals'],
  responsibilities: ['Assist in preparing datasets', 'Support machine learning model development'],
  toolsAndTechnologies: ['Python', 'NumPy', 'Pandas', 'SQL', 'Jupyter Notebook', 'Git', 'GitHub'],
  roleExplanation: {
    whatJobMeans: 'You help engineers prepare data and build beginner ML models.',
    dailyWork: ['Clean datasets in Python', 'Run experiments in Jupyter Notebook'],
    mainResponsibilities: ['Assist in preparing datasets', 'Document experiments and results'],
    requiredKnowledge: ['Python basics', 'ML fundamentals', 'SQL'],
    suitableFor: 'College students learning Python and foundational machine learning.',
    beginnerSummary: 'A hands-on internship focused on data preparation and starter ML workflows.'
  },
  technicalSkills: {
    programmingLanguages: [
      { name: 'Python', importance: 'mandatory', level: 'beginner', evidence: 'Basic Python programming' },
      { name: 'SQL', importance: 'mandatory', level: 'beginner', evidence: 'Basic SQL knowledge' }
    ],
    frameworks: [],
    databases: [],
    tools: [
      { name: 'Jupyter Notebook', importance: 'mandatory', level: 'beginner', evidence: 'Familiarity with Jupyter Notebook' },
      { name: 'Git & GitHub', importance: 'mandatory', level: 'beginner', evidence: 'Basic knowledge of Git and GitHub' }
    ],
    platforms: [],
    technicalConcepts: [
      { name: 'Machine Learning fundamentals', importance: 'mandatory', level: 'beginner', evidence: 'Understanding of ML fundamentals' },
      { name: 'Data preprocessing', importance: 'mandatory', level: 'beginner', evidence: 'Understanding of data preprocessing' }
    ]
  },
  softSkills: [
    { name: 'Problem-solving', importance: 'mandatory', context: 'Good problem-solving skills' },
    { name: 'Communication & teamwork', importance: 'mandatory', context: 'Work with the development team' }
  ],
  checklist: [
    {
      id: 'chk-1',
      skillName: 'Python',
      category: 'Programming Language',
      whyImportant: 'Core language for data preprocessing and ML.',
      priority: 'high',
      level: 'beginner',
      practicalActivity: 'Write a script to load and clean a CSV file.',
      completed: false
    }
  ],
  skillDependencies: [
    {
      id: 'dep-python',
      skillName: 'Python',
      prerequisites: [],
      category: 'Programming',
      learningOrder: 1,
      relationshipNote: 'Foundational programming language.',
      confidenceType: 'established_prerequisite'
    },
    {
      id: 'dep-pandas',
      skillName: 'Pandas',
      prerequisites: ['Python'],
      category: 'Library',
      learningOrder: 2,
      relationshipNote: 'Built on Python for tabular data preprocessing.',
      confidenceType: 'established_prerequisite'
    }
  ],
  groundingNote: 'Grounded strictly in the supplied job description.'
};

describe('GeminiService', () => {
  it('validates structured job analysis JSON and caches identical prompts', async () => {
    const generateJsonText = vi
      .fn()
      .mockResolvedValue(JSON.stringify(VALID_JOB_ANALYSIS_PAYLOAD));
    const service = new GeminiService({
      adapter: { generateJsonText },
      models: ['gemini-4-hydrogen']
    });

    const jd = 'Position: AI/ML Intern. Basic Python programming, NumPy, Pandas, SQL, Git.';
    const first = await service.analyzeJobDescription(jd);
    const second = await service.analyzeJobDescription(jd);

    expect(first.jobTitle).toBe('AI/ML Intern');
    expect(second.skillDependencies).toHaveLength(2);
    expect(generateJsonText).toHaveBeenCalledTimes(1);
  });

  it('falls back to the next supported model when primary model returns 404', async () => {
    const generateJsonText = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('Model not found'), { status: 404 }))
      .mockResolvedValueOnce(JSON.stringify(VALID_JOB_ANALYSIS_PAYLOAD));

    const service = new GeminiService({
      adapter: { generateJsonText },
      models: ['old-model', 'gemini-3.5-flash-lite']
    });

    const result = await service.analyzeJobDescription(
      'AI/ML Intern role requiring Python, Pandas, NumPy, and SQL fundamentals.'
    );
    expect(result.jobTitle).toBe('AI/ML Intern');
    expect(generateJsonText).toHaveBeenCalledTimes(2);
  });

  it('returns 429 AppError when quota is exhausted after retry', async () => {
    const quotaError = Object.assign(new Error('Resource exhausted quota'), { status: 429 });
    const generateJsonText = vi.fn().mockRejectedValue(quotaError);

    const service = new GeminiService({
      adapter: { generateJsonText },
      models: ['gemini-4-hydrogen']
    });

    await expect(
      service.analyzeJobDescription('Software Intern needing Python, SQL, and Git basics.')
    ).rejects.toMatchObject({ statusCode: 429, code: 'AI_QUOTA_EXCEEDED' });
  });

  it('rejects responses failing Zod schema validation', async () => {
    const generateJsonText = vi.fn().mockResolvedValue('{"jobTitle":"Incomplete"}');
    const service = new GeminiService({
      adapter: { generateJsonText },
      models: ['gemini-4-hydrogen']
    });

    await expect(
      service.analyzeJobDescription('Software Intern needing Python, SQL, and Git basics.')
    ).rejects.toBeInstanceOf(AppError);
  });
});
