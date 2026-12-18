import type { WorkspaceRepository } from './workspaceRepository.js';

const DEMO_JD = `Position: AI/ML Intern

Requirements:
- Basic Python programming.
- Understanding of Machine Learning fundamentals.
- Knowledge of NumPy and Pandas.
- Basic SQL knowledge.
- Familiarity with Jupyter Notebook.
- Understanding of data preprocessing.
- Basic knowledge of Git and GitHub.
- Good problem-solving skills.
- Communication and teamwork.

Responsibilities:
- Assist in preparing datasets.
- Support machine learning model development.
- Perform basic data analysis.
- Work with the development team.
- Document experiments and results.`;

export async function seedDemoWorkspaceIfEmpty(
  uid: string,
  repo: WorkspaceRepository
): Promise<void> {
  const existing = await repo.getWorkspace(uid);
  if (existing.analyses.length > 0) {
    return;
  }

  await repo.updateUserProfile(uid, {
    displayName: 'Aarav (Demo Student)',
    college: 'MRVTC Institute of Technology',
    degree: 'B.Tech Computer Science',
    graduationYear: '2027',
    targetRole: 'AI/ML Intern',
    currentSkills: ['Python', 'Git & GitHub'],
    partialSkills: ['SQL', 'NumPy'],
    experienceLevel: 'beginner'
  });

  const { record: analysis } = await repo.saveJobAnalysis(uid, {
    isSampleData: true,
    rawDescription: DEMO_JD,
    payload: {
      jobTitle: 'AI/ML Intern',
      companyName: 'Sample Tech Lab (Demo)',
      experienceLevel: 'Internship / Entry-Level',
      requiredQualifications: [
        'Basic Python programming',
        'Understanding of Machine Learning fundamentals',
        'Knowledge of NumPy and Pandas',
        'Basic SQL knowledge'
      ],
      responsibilities: [
        'Assist in preparing and cleaning datasets',
        'Support machine learning model experiments',
        'Perform exploratory data analysis and document findings'
      ],
      toolsAndTechnologies: [
        'Python',
        'NumPy',
        'Pandas',
        'SQL',
        'Jupyter Notebook',
        'Git & GitHub'
      ],
      roleExplanation: {
        whatJobMeans:
          'You collaborate with data scientists and ML engineers to prepare clean training datasets, explore trends, and run starter machine learning experiments.',
        dailyWork: [
          'Load CSV/SQL datasets in Jupyter Notebook and check missing or skewed values',
          'Write clean Python transformation scripts using NumPy and Pandas',
          'Track experiment metrics and commit notebook changes with Git'
        ],
        mainResponsibilities: [
          'Prepare and validate training datasets',
          'Support baseline model training and evaluation',
          'Document experiment outcomes for team review'
        ],
        requiredKnowledge: [
          'Python functions, lists, dictionaries',
          'Tabular manipulation with Pandas & NumPy',
          'Basic SQL SELECT/JOIN queries',
          'Train/test split & overfitting basics'
        ],
        suitableFor:
          '2nd or 3rd year CS/IT students building practical Python and data analysis fluency.',
        beginnerSummary:
          'Focus first on Python + Pandas data cleaning, then pair it with SQL queries and a small supervised learning notebook.'
      },
      technicalSkills: {
        programmingLanguages: [
          {
            name: 'Python',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Basic Python programming'
          }
        ],
        frameworks: [
          {
            name: 'NumPy',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Knowledge of NumPy and Pandas'
          },
          {
            name: 'Pandas',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Knowledge of NumPy and Pandas'
          }
        ],
        databases: [
          {
            name: 'SQL',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Basic SQL knowledge'
          }
        ],
        tools: [
          {
            name: 'Jupyter Notebook',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Familiarity with Jupyter Notebook'
          },
          {
            name: 'Git & GitHub',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Basic knowledge of Git and GitHub'
          }
        ],
        platforms: [],
        technicalConcepts: [
          {
            name: 'Data preprocessing',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Understanding of data preprocessing'
          },
          {
            name: 'Machine Learning fundamentals',
            importance: 'mandatory',
            level: 'beginner',
            evidence: 'Understanding of Machine Learning fundamentals'
          }
        ]
      },
      softSkills: [
        {
          name: 'Problem-solving',
          importance: 'mandatory',
          context: 'Diagnosing messy data issues and debugging pipelines'
        },
        {
          name: 'Communication & teamwork',
          importance: 'mandatory',
          context: 'Documenting experiments clearly for teammates'
        }
      ],
      checklist: [
        {
          id: 'chk-python',
          skillName: 'Python',
          category: 'Programming Language',
          whyImportant: 'Primary language for every ML and data script.',
          priority: 'high',
          level: 'beginner',
          practicalActivity: 'Write a script that loads a JSON/CSV file and computes summary stats.',
          completed: false
        },
        {
          id: 'chk-numpy',
          skillName: 'NumPy',
          category: 'Data Library',
          whyImportant: 'Powers fast numerical arrays behind ML libraries.',
          priority: 'high',
          level: 'beginner',
          practicalActivity: 'Normalize a 2D feature matrix with vectorized NumPy operations.',
          completed: false
        },
        {
          id: 'chk-pandas',
          skillName: 'Pandas',
          category: 'Data Library',
          whyImportant: 'Essential for inspecting, filtering, and cleaning datasets.',
          priority: 'high',
          level: 'beginner',
          practicalActivity: 'Clean missing values and group aggregates on a student grades CSV.',
          completed: false
        },
        {
          id: 'chk-sql',
          skillName: 'SQL',
          category: 'Database',
          whyImportant: 'Pulls structured records directly from company databases.',
          priority: 'medium',
          level: 'beginner',
          practicalActivity: 'Write 5 SELECT queries with WHERE, GROUP BY, and LEFT JOIN.',
          completed: false
        },
        {
          id: 'chk-git',
          skillName: 'Git & GitHub',
          category: 'Version Control',
          whyImportant: 'Required for safe collaboration and experiment tracking.',
          priority: 'medium',
          level: 'beginner',
          practicalActivity: 'Create a branch, commit clean changes, and write a concise README.',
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
          relationshipNote: 'Foundational syntax and data structures needed before ML libraries.',
          confidenceType: 'established_prerequisite'
        },
        {
          id: 'dep-sql',
          skillName: 'SQL',
          prerequisites: [],
          category: 'Database',
          learningOrder: 2,
          relationshipNote: 'Independent querying skill for extracting raw datasets.',
          confidenceType: 'suggested_learning_order'
        },
        {
          id: 'dep-numpy',
          skillName: 'NumPy',
          prerequisites: ['Python'],
          category: 'Library',
          learningOrder: 3,
          relationshipNote: 'Builds directly on Python loops and list indexing for vectorized math.',
          confidenceType: 'established_prerequisite'
        },
        {
          id: 'dep-pandas',
          skillName: 'Pandas',
          prerequisites: ['Python', 'NumPy'],
          category: 'Library',
          learningOrder: 4,
          relationshipNote: 'Uses NumPy arrays under the hood for DataFrames.',
          confidenceType: 'established_prerequisite'
        },
        {
          id: 'dep-prep',
          skillName: 'Data preprocessing',
          prerequisites: ['Pandas', 'SQL'],
          category: 'Core Concept',
          learningOrder: 5,
          relationshipNote: 'Combines SQL extraction and Pandas cleaning before modeling.',
          confidenceType: 'established_prerequisite'
        },
        {
          id: 'dep-ml',
          skillName: 'Machine Learning fundamentals',
          prerequisites: ['Data preprocessing', 'NumPy'],
          category: 'Core Concept',
          learningOrder: 6,
          relationshipNote: 'Requires clean features and numerical arrays for training models.',
          confidenceType: 'established_prerequisite'
        }
      ],
      groundingNote:
        'Demo sample workspace (MRVTC HACK DAY 2026) — loaded so you can explore every module immediately.'
    }
  });

  await repo.toggleChecklistItem(uid, analysis.id, 'chk-python');
  await repo.toggleChecklistItem(uid, analysis.id, 'chk-git');

  const { record: roadmap } = await repo.saveRoadmap(uid, {
    analysisId: analysis.id,
    jobTitle: analysis.jobTitle,
    payload: {
      title: 'AI/ML Intern — 2-Week Kickstart Roadmap',
      targetWeeks: 2,
      hoursPerDay: 2,
      summary: 'Sample starter roadmap balancing Pandas data prep, SQL, and ML basics.',
      weeks: [
        {
          weekNumber: 1,
          theme: 'Vectorized Math & Data Wrangling',
          objectives: ['NumPy arrays & broadcasting', 'Pandas DataFrame cleaning'],
          dailyTasks: [
            {
              id: 'demo-w1-d1',
              dayLabel: 'Day 1',
              title: 'NumPy Array Indexing & Broadcasting',
              taskType: 'study',
              estimatedMinutes: 90,
              description: 'Practice slicing 2D arrays and computing column-wise means.',
              completed: false
            },
            {
              id: 'demo-w1-d2',
              dayLabel: 'Day 2',
              title: 'Pandas Missing-Value Strategy Drill',
              taskType: 'practice',
              estimatedMinutes: 120,
              description: 'Compare dropna vs median/mode imputation on sample tabular data.',
              completed: false
            }
          ],
          miniProject: 'Clean and summarize a messy public campus attendance CSV.',
          revisionTask: 'Explain DataFrame vs NumPy ndarray differences out loud.'
        },
        {
          weekNumber: 2,
          theme: 'SQL Extraction & Baseline Modeling',
          objectives: ['SQL Joins & Aggregations', 'Train/Test Split Discipline'],
          dailyTasks: [
            {
              id: 'demo-w2-d1',
              dayLabel: 'Day 1',
              title: 'SQL Joins & Grouping Queries',
              taskType: 'practice',
              estimatedMinutes: 90,
              description: 'Join students and submissions tables to build feature columns.',
              completed: false
            },
            {
              id: 'demo-w2-d2',
              dayLabel: 'Day 2',
              title: 'Baseline Classifier & Overfitting Check',
              taskType: 'mini_project',
              estimatedMinutes: 120,
              description: 'Fit a baseline logistic regression and compare train vs validation score.',
              completed: false
            }
          ],
          miniProject: 'Publish a clean Jupyter Notebook walkthrough on GitHub.',
          revisionTask: 'Review 5 common data-leakage pitfalls before mock interviews.'
        }
      ]
    }
  });

  await repo.toggleRoadmapTask(uid, roadmap.id, 'demo-w1-d1');

  await repo.saveInterview(uid, {
    analysisId: analysis.id,
    jobTitle: analysis.jobTitle,
    mode: 'beginner',
    question: 'How would you handle missing values in a Pandas DataFrame before training a model?',
    focusSkill: 'Data preprocessing',
    answer:
      'First I inspect how many missing values exist per column using isna().sum(). For small gaps in numeric columns I consider median imputation so outliers do not skew the fill, and I fit the imputer only on the training split to prevent data leakage.',
    evaluation: {
      overallScore: 84,
      rubric: {
        relevance: 18,
        conceptualUnderstanding: 17,
        clarity: 17,
        completeness: 15,
        practicalReasoning: 17
      },
      strengths: [
        'Great mention of preventing data leakage by fitting on training data only',
        'Good choice of median over mean for skewed numeric columns'
      ],
      gaps: ['Could mention categorical imputation (mode or explicit Unknown category)'],
      improvements: ['Briefly note when dropping a sparse column (>60% null) makes sense'],
      sampleStrongOutline:
        'Audit nulls with isna().sum() -> differentiate numeric vs categorical -> fit imputation strictly on train split -> verify post-clean shape.',
      disclaimer: 'Sample demo interview evaluation for preview.'
    }
  });
}
