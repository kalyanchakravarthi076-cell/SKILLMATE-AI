import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { GeminiService } from '../services/geminiService.js';

function createMockApp() {
  const mockGemini = new GeminiService({
    adapter: {
      generateJsonText: vi.fn(async ({ prompt }) => {
        if (prompt.includes('Analyze the following job or internship description')) {
          return JSON.stringify({
            jobTitle: 'AI/ML Intern',
            companyName: 'Not specified',
            experienceLevel: 'Entry-level / Internship',
            requiredQualifications: ['Basic Python programming'],
            responsibilities: ['Assist in preparing datasets'],
            toolsAndTechnologies: ['Python', 'NumPy', 'Pandas', 'SQL'],
            roleExplanation: {
              whatJobMeans: 'Support ML engineers with datasets and starter models.',
              dailyWork: ['Clean CSV datasets', 'Explore data in Jupyter Notebook'],
              mainResponsibilities: ['Prepare datasets', 'Document experiments'],
              requiredKnowledge: ['Python', 'ML basics', 'SQL'],
              suitableFor: 'Students with introductory Python and data skills.',
              beginnerSummary: 'Beginner-friendly internship in machine learning.'
            },
            technicalSkills: {
              programmingLanguages: [
                { name: 'Python', importance: 'mandatory', level: 'beginner', evidence: 'Basic Python programming' }
              ],
              frameworks: [],
              databases: [],
              tools: [
                { name: 'Jupyter Notebook', importance: 'mandatory', level: 'beginner', evidence: 'Familiarity with Jupyter Notebook' }
              ],
              platforms: [],
              technicalConcepts: [
                { name: 'Data preprocessing', importance: 'mandatory', level: 'beginner', evidence: 'Understanding of data preprocessing' }
              ]
            },
            softSkills: [
              { name: 'Problem-solving', importance: 'mandatory', context: 'Good problem-solving skills' }
            ],
            checklist: [
              {
                id: 'c1',
                skillName: 'Python',
                category: 'Language',
                whyImportant: 'Core language for ML workflows.',
                priority: 'high',
                level: 'beginner',
                practicalActivity: 'Practice lists, dicts, and functions.',
                completed: false
              }
            ],
            skillDependencies: [
              {
                id: 'd1',
                skillName: 'Python',
                prerequisites: [],
                category: 'Language',
                learningOrder: 1,
                relationshipNote: 'Prerequisite for NumPy and Pandas.',
                confidenceType: 'established_prerequisite'
              }
            ],
            groundingNote: 'Grounded in user-provided text.'
          });
        }

        if (prompt.includes('skill gap analysis')) {
          return JSON.stringify({
            possessedSkills: ['Python'],
            partiallyKnownSkills: ['SQL'],
            missingSkills: ['Pandas'],
            highPriorityGaps: [
              { skill: 'Pandas', reason: 'Required for dataset prep', estimatedEffort: '1 week' }
            ],
            suggestedNextSteps: ['Complete a Pandas DataFrame tutorial'],
            coveragePercent: 50
          });
        }

        if (prompt.includes('personalized learning roadmap')) {
          return JSON.stringify({
            title: 'AI/ML Intern Roadmap',
            targetWeeks: 2,
            hoursPerDay: 2,
            summary: 'Focused 2-week plan.',
            weeks: [
              {
                weekNumber: 1,
                theme: 'Python & Data Preprocessing',
                objectives: ['Master Pandas basics'],
                dailyTasks: [
                  {
                    id: 'w1-d1',
                    dayLabel: 'Day 1',
                    title: 'NumPy Arrays',
                    taskType: 'study',
                    estimatedMinutes: 120,
                    description: 'Learn vectorized arrays.',
                    completed: false
                  }
                ],
                miniProject: 'Clean a public Titanic CSV dataset',
                revisionTask: 'Review SQL JOIN queries'
              }
            ]
          });
        }

        if (prompt.includes('Generate ONE realistic mock interview question')) {
          return JSON.stringify({
            question: 'How would you handle missing values in a Pandas DataFrame?',
            focusSkill: 'Data preprocessing',
            difficulty: 'beginner',
            hints: ['Think about dropna vs fillna'],
            evaluationCriteria: ['Mentions inspection', 'Explains imputation trade-offs']
          });
        }

        if (prompt.includes('Evaluate a student')) {
          return JSON.stringify({
            overallScore: 80,
            rubric: {
              relevance: 17,
              conceptualUnderstanding: 16,
              clarity: 16,
              completeness: 15,
              practicalReasoning: 16
            },
            strengths: ['Clear explanation of fillna'],
            gaps: ['Could mention median vs mean for skewed data'],
            improvements: ['Give a concrete dataset example'],
            sampleStrongOutline: 'Inspect nulls with isna().sum(), then drop or impute thoughtfully.',
            disclaimer: 'Practice feedback only, not a hiring assessment.'
          });
        }

        if (prompt.includes('Recommend 3 to 4 practical portfolio projects')) {
          return JSON.stringify({
            projects: [
              {
                id: 'proj-1',
                title: 'Student Performance Data Cleaner & Predictor',
                problemStatement: 'Clean noisy academic CSV data and build a baseline classifier.',
                technologiesRequired: ['Python', 'Pandas', 'NumPy', 'Jupyter Notebook'],
                skillsDeveloped: ['Data preprocessing', 'Model evaluation'],
                difficulty: 'beginner',
                estimatedHours: 12,
                expectedOutcome: 'Documented Jupyter Notebook on GitHub.',
                implementationMilestones: ['Load and inspect CSV', 'Clean missing values', 'Train baseline model']
              }
            ]
          });
        }

        return JSON.stringify({
          reply: 'Start with Python and Pandas before jumping into ML model evaluation.',
          suggestedFollowUps: ['What mini-project should I build first?']
        });
      })
    },
    models: ['gemini-4-hydrogen']
  });

  const tokenVerifier = vi.fn(async (token: string) => {
    if (token === 'valid-student-token') {
      return { uid: 'student-1', email: 'student@college.edu' };
    }
    throw new Error('Invalid token');
  });

  return createApp({ geminiService: mockGemini, tokenVerifier });
}

describe('API Routes Integration', () => {
  it('GET /api/health returns 200 publicly', async () => {
    const app = createMockApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects unauthenticated requests to protected AI endpoints', async () => {
    const app = createMockApp();
    const res = await request(app)
      .post('/api/analyze/job')
      .send({ jobDescription: 'AI/ML Intern role requiring Python, NumPy, Pandas, and SQL.' });
    expect(res.status).toBe(401);
  });

  it('validates malformed or too-short job descriptions with 400', async () => {
    const app = createMockApp();
    const res = await request(app)
      .post('/api/analyze/job')
      .set('Authorization', 'Bearer valid-student-token')
      .send({ jobDescription: 'Too short' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('analyzes the sample AI/ML Intern job description cleanly', async () => {
    const app = createMockApp();
    const res = await request(app)
      .post('/api/analyze/job')
      .set('Authorization', 'Bearer valid-student-token')
      .send({
        jobDescription:
          'Position: AI/ML Intern. Requirements: Basic Python programming, Machine Learning fundamentals, NumPy, Pandas, SQL, Jupyter Notebook, Git and GitHub.'
      });
    expect(res.status).toBe(200);
    expect(res.body.data.jobTitle).toBe('AI/ML Intern');
    expect(res.body.data.checklist).toHaveLength(1);
  });

  it('rejects non-PDF resume uploads and missing files', async () => {
    const app = createMockApp();
    const missingRes = await request(app)
      .post('/api/resume/match')
      .set('Authorization', 'Bearer valid-student-token')
      .field('jobTitle', 'AI/ML Intern')
      .field('jobDescription', 'Basic Python programming, NumPy, Pandas, SQL, Git.');
    expect(missingRes.status).toBe(400);

    const txtRes = await request(app)
      .post('/api/resume/match')
      .set('Authorization', 'Bearer valid-student-token')
      .field('jobTitle', 'AI/ML Intern')
      .field('jobDescription', 'Basic Python programming, NumPy, Pandas, SQL, Git.')
      .attach('resume', Buffer.from('not a pdf'), {
        filename: 'resume.txt',
        contentType: 'text/plain'
      });
    expect(txtRes.status).toBe(400);
  });

  it('handles skill-gap, roadmap, interview, projects, and chat endpoints', async () => {
    const app = createMockApp();
    const auth = { Authorization: 'Bearer valid-student-token' };

    const gap = await request(app).post('/api/skill-gap/analyze').set(auth).send({
      jobTitle: 'AI/ML Intern',
      requiredSkills: ['Python', 'Pandas'],
      currentSkills: ['Python']
    });
    expect(gap.status).toBe(200);
    expect(gap.body.data.coveragePercent).toBe(50);

    const roadmap = await request(app).post('/api/roadmap/generate').set(auth).send({
      jobTitle: 'AI/ML Intern',
      hoursPerDay: 2,
      targetWeeks: 2,
      targetSkills: ['Python', 'Pandas']
    });
    expect(roadmap.status).toBe(200);
    expect(roadmap.body.data.weeks).toHaveLength(1);

    const question = await request(app).post('/api/interview/question').set(auth).send({
      mode: 'beginner',
      jobTitle: 'AI/ML Intern',
      skills: ['Pandas']
    });
    expect(question.status).toBe(200);

    const evaluation = await request(app).post('/api/interview/evaluate').set(auth).send({
      mode: 'beginner',
      jobTitle: 'AI/ML Intern',
      question: 'How would you handle missing values in Pandas?',
      answer: 'I would check nulls using isna() and decide whether to drop or fill with median.'
    });
    expect(evaluation.status).toBe(200);
    expect(evaluation.body.data.overallScore).toBe(80);

    const projects = await request(app).post('/api/projects/recommend').set(auth).send({
      jobTitle: 'AI/ML Intern',
      requiredSkills: ['Python', 'Pandas']
    });
    expect(projects.status).toBe(200);
    expect(projects.body.data.projects).toHaveLength(1);

    const chat = await request(app).post('/api/chat').set(auth).send({
      message: 'What should I study first?'
    });
    expect(chat.status).toBe(200);
    expect(chat.body.data.reply).toContain('Python');
  });
});
