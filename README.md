# SKILLMATE AI

**Tagline:** *Decode Jobs. Discover Skills. Build Your Career.*  
**Event:** MRVTC HACK DAY 2026

SKILLMATE AI is a full-stack AI career preparation platform built for college students using **Google AI Studio**, **Gemini API**, **Firebase**, and **Google Cloud**. It translates dense job and internship descriptions into plain-English explanations, structured skill checklists, resume alignment breakdowns, skill dependency maps, personalized study roadmaps, AI mock interviews, and downloadable PDF career reports.

---

## 1. Problem Statement & Solution

**Problem:** College students often struggle to interpret real-world job postings. Descriptions mix mandatory requirements with wish-list tools, omit prerequisite learning order, and make it hard to judge what to study first or how a resume aligns.

**Solution:** SKILLMATE AI provides a guided, grounded 14-module workspace:
- **Never fabricates employer requirements or candidate achievements:** prompts instruct Gemini to rely strictly on supplied job descriptions, extracted resume text, and explicit student inputs.
- **Transparent scoring:** Resume match and readiness metrics show the exact counts and formulas behind every number and explicitly avoid predicting hiring probability.
- **Private user persistence:** Every decoded analysis, checklist toggle, resume match, roadmap, mock interview, project milestone, and XP achievement is saved in Cloud Firestore under owner-only security rules.

---

## 2. Implemented Feature Modules (All 14)

1. **Job Description Analyzer** (`/dashboard/analyzer`) — Extracts role title, company, experience level, qualifications, responsibilities, and tools; includes a built-in AI/ML Intern test sample.
2. **Role Explanation** (`/dashboard/analyzer`) — Translates the role into plain English: what the job means, daily work, responsibilities, prerequisites, and beginner summary.
3. **Technical & Soft Skills Extraction** (`/dashboard/analyzer`) — Organizes languages, frameworks, databases, tools, platforms, concepts, and soft skills with mandatory/preferred and level tags.
4. **Learning Checklist & Priorities** (`/dashboard/analyzer`) — Interactive checklist with priority, practical exercises, and Firestore persistence.
5. **AI Resume vs. Job Matcher** (`/dashboard/resume`) — Secure PDF upload (`unpdf` in-memory parsing, 5 MB limit, `%PDF-` signature validation), matching/missing skills, strengths, and formula explanation.
6. **Skill Gap Analyzer** (`/dashboard/skill-gap`) — Editable known/partial skill profile compared against role requirements with prioritized gap effort estimates.
7. **Personalized Learning Roadmap** (`/dashboard/roadmap`) — Week-by-week and daily schedules tailored to study hours/day, target weeks, and current level.
8. **AI Mock Interview** (`/dashboard/interview`) — 5 modes (Technical, HR, Scenario, Beginner, Job-Specific), optional browser Web Speech dictation, and 5-axis rubric evaluation.
9. **Project Recommendation Engine** (`/dashboard/projects`) — Tailored beginner-first portfolio projects with milestone tracking.
10. **Career Readiness Dashboard** (`/dashboard/readiness`) — Visual rings, progress bars, interview trend chart, and transparent preparation index.
11. **SKILLMATE AI ASSISTANT** (`/dashboard/assistant`) — Context-grounded career Q&A chatbot with suggested follow-ups.
12. **Interactive Skill Dependency Map** (`/dashboard/skill-map`) — Interactive prerequisite DAG distinguishing established prerequisites from suggested learning order.
13. **Career XP & Achievements** (`/dashboard/achievements`) — Idempotent XP tracking (prevents duplicate action farming) and 6 unlockable badges.
14. **PDF Report Generator** (`/dashboard/reports`) — Multi-page formatted PDF export (`jspdf` + `jspdf-autotable`) with progress chart, skill tables, roadmap table, and page numbers.

---

## 3. Architecture & Google Technology Stack

```text
React + Vite + TypeScript + Tailwind + Framer Motion (Firebase Hosting)
        |
        | HTTPS + Firebase Auth ID Token (Bearer JWT)
        v
Node.js + Express + TypeScript Backend API (Cloud Run)
        |--- Google Gen AI SDK (@google/genai) -> Gemini API (structured JSON + Zod)
        |--- Firebase Admin SDK                 -> JWT Verification
        |--- unpdf                              -> In-memory PDF text extraction
        |--- Cloud Logging / Secret Manager     -> Structured logs & prod secrets
        v
Firebase Authentication + Cloud Firestore (Owner-scoped firestore.rules)
```

### Why Each Google Cloud Service Was Selected
- **Google AI Studio & Gemini API (`@google/genai`)**: Server-side structured JSON generation (`responseSchema`) validated with Zod, model fallback support, in-memory TTL caching, and rate-limit/quota protection.
- **Firebase Authentication**: Email/password registration, login, logout, password reset, persistent sessions, and JWT verification on the backend.
- **Cloud Firestore**: Stores `users/{userId}` and subcollections (`analyses`, `resumeMatches`, `roadmaps`, `interviews`, `projects`, `progress`, `achievements`) protected by owner-only `firestore.rules`.
- **Firebase Hosting**: Serves the React/Vite static SPA over global CDN with clean URLs and SPA rewrites. (Preferred over Firebase App Hosting, which targets SSR Next.js/Angular apps.)
- **Cloud Run + Cloud Build + Secret Manager + Cloud Logging + IAM**: Hosts the Express/TypeScript API securely so `GEMINI_API_KEY` stays off the browser, automates container builds (`cloudbuild.yaml`), injects `GEMINI_API_KEY` from Secret Manager, emits JSON Cloud Logs, and runs under a least-privilege service account.

---

## 4. Folder Structure

```text
skillmate-ai/
├── .env.example
├── .gitignore
├── .firebaserc.example
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── cloudbuild.yaml
├── package.json
├── client/
│   └── src/
│       ├── auth/           # Firebase Web Client initialization
│       ├── components/     # UI primitives, ProtectedRoute, Dependency Graph, Charts
│       ├── context/        # AuthContext, WorkspaceContext, ToastContext
│       ├── db/             # Firestore repository CRUD + XP transactions
│       ├── hooks/          # Web Speech Recognition hook
│       ├── layouts/        # DashboardLayout (13-item sidebar)
│       ├── pages/          # Landing, Auth, Overview, 14 modules, Settings
│       ├── services/       # Authenticated API client
│       ├── tests/          # Client unit tests (Vitest)
│       ├── types/          # Domain TypeScript types
│       └── utils/          # PDF report generator, readiness calc, XP rules, sample JD
└── server/
    ├── Dockerfile
    └── src/
        ├── auth/           # Firebase Admin initialization & token verifier
        ├── config/         # Environment validation
        ├── db/             # Admin Firestore helper
        ├── middleware/     # Auth, rate limiting, upload limits, Zod validator, errors
        ├── prompts/        # Grounded feature-specific prompt builders
        ├── routes/         # Modular Express routers
        ├── services/       # Reusable GeminiService, PDF extractor, XP rules
        ├── tests/          # Unit & Supertest API integration tests
        ├── types/          # Zod schemas
        └── utils/          # Cloud Logging redacting logger, safe JSON parser
```

---

## 5. Setup Instructions

### Prerequisites
- **Node.js `>= 20`** and `npm`
- **Google AI Studio account** ([https://aistudio.google.com/](https://aistudio.google.com/))
- **Firebase project** ([https://console.firebase.google.com/](https://console.firebase.google.com/)) with **Email/Password Authentication** and **Cloud Firestore** enabled

### Step 1: Google AI Studio & Gemini API Key
1. Sign in at [Google AI Studio](https://aistudio.google.com/).
2. Open **Get API key** (`https://aistudio.google.com/apikey`), click **Create API key**, and copy it.
3. Copy `.env.example` to `.env` in the repository root and set `GEMINI_API_KEY=<your-key>`.
4. Never place `GEMINI_API_KEY` inside `VITE_*` variables or commit `.env`.

### Step 2: Firebase Project & Credentials
1. Copy `.firebaserc.example` to `.firebaserc` and replace `YOUR_FIREBASE_PROJECT_ID` with your Firebase Project ID (or run `npx -y firebase-tools@latest use <PROJECT_ID>`).
2. Authenticate Firebase CLI:
   - Interactive: `npx -y firebase-tools@latest login`
   - Headless/CI: set `FIREBASE_TOKEN` or `GOOGLE_APPLICATION_CREDENTIALS`.
3. Fetch your public Web SDK config and place values in `.env` (`VITE_FIREBASE_*`):
   ```bash
   npx -y firebase-tools@latest apps:sdkconfig WEB --project <PROJECT_ID>
   ```
4. Configure Firebase Admin credentials in `.env` (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, or `GOOGLE_APPLICATION_CREDENTIALS`) so the Express backend can verify Firebase ID tokens.
5. Deploy Auth provider config and Firestore Security Rules:
   ```bash
   npx -y firebase-tools@latest deploy --only auth,firestore
   ```

### Step 3: Install Dependencies & Run Locally
```bash
npm --prefix server install
npm --prefix client install

# Terminal 1: Start Express API (http://localhost:8080)
npm run dev:server

# Terminal 2: Start Vite React Client (http://localhost:5173)
npm run dev:client
```

---

## 6. Testing & Verification Commands

```bash
# TypeScript type checks
npm run typecheck

# Backend & Client unit/integration tests (Vitest + Supertest)
npm test

# Production builds
npm run build
```

---

## 7. Deployment Instructions

### Backend API -> Google Cloud Run
1. Ensure Cloud Run, Cloud Build, Artifact Registry, and Secret Manager APIs are enabled (requires billing enabled on the GCP project).
2. Store `GEMINI_API_KEY` in Cloud Secret Manager (`GEMINI_API_KEY`).
3. Create a least-privilege service account (e.g., `skillmate-api-sa`) with `roles/secretmanager.secretAccessor`, `roles/datastore.user`, and `roles/logging.logWriter`.
4. Submit `cloudbuild.yaml`:
   ```bash
   gcloud builds submit --config cloudbuild.yaml --substitutions=_CORS_ORIGIN=https://<PROJECT_ID>.web.app
   ```

### Frontend SPA -> Firebase Hosting
1. Set `VITE_API_BASE_URL` to your deployed Cloud Run URL before building `client`.
2. Build and deploy:
   ```bash
   npm run build:client
   npx -y firebase-tools@latest deploy --only hosting,firestore
   ```

---

## 8. Known Limitations

- **Scanned image PDFs:** `unpdf` extracts embedded text from PDF resumes; image-only scanned PDFs without an OCR text layer will prompt the student to upload a text-based PDF.
- **Voice dictation:** Browser speech recognition in Mock Interviews uses the Web Speech API (`SpeechRecognition`), which is supported primarily in Chromium-based browsers and gracefully hides when unavailable.
- **Quota limits:** Free-tier Google AI Studio API keys enforce requests-per-minute limits; `GeminiService` caches repeated prompts in memory and surfaces clear `429` messages when quotas are exceeded.

---

## 9. Hackathon Presentation Talking Points (MRVTC HACK DAY 2026)

1. **The Student Pain Point:** Job descriptions are written for experienced engineers, leaving students overwhelmed by 20+ buzzwords with no clear starting order.
2. **Real Full-Stack Architecture (Zero Key Exposure):** React SPA authenticates via Firebase Auth, sends JWT ID tokens to a hardened Express/TypeScript API, and calls Gemini `@google/genai` strictly server-side with `responseSchema` + Zod validation.
3. **Trustworthy Grounded AI:** Every skill, resume match score, and readiness metric explains *why* and refuses to fabricate candidate qualifications or fake hiring odds.
4. **End-to-End Continuity:** From pasting a JD to practicing interviews, building milestone projects, earning anti-spam XP badges, and exporting a multi-page PDF report, every step persists per user in Cloud Firestore under strict owner-only rules.
