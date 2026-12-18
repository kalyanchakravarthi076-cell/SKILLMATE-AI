import { getFirebaseClient } from '../auth/firebaseClient';
import type {
  AchievementRecord,
  RecommendedProject,
  ResumeMatchResult,
  RoadmapPayload,
  SavedInterview,
  SavedJobAnalysis,
  SavedProgressSnapshot,
  SavedProjectPlan,
  SavedResumeMatch,
  SavedRoadmap,
  SkillGapResult,
  UserProfile
} from '../types/domain';
import type { ReadinessSummary } from '../utils/readinessCalc';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '') || 'http://localhost:8080/api';

const LOCAL_TOKEN_KEY = 'skillmate_local_session_token';

export function getStoredSessionToken(): string | null {
  try {
    return window.localStorage.getItem(LOCAL_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string): void {
  try {
    window.localStorage.setItem(LOCAL_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredSessionToken(): void {
  try {
    window.localStorage.removeItem(LOCAL_TOKEN_KEY);
  } catch {
    // Ignore
  }
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function getIdTokenOrThrow(): Promise<string> {
  const { auth } = getFirebaseClient();
  const user = auth?.currentUser;
  if (user) {
    return user.getIdToken();
  }
  const localToken = getStoredSessionToken();
  if (localToken) {
    return localToken;
  }
  throw new ApiClientError('Please sign in to access AI analysis features.', 401, 'UNAUTHORIZED');
}

export async function apiRequest<T>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    formData?: FormData;
    requireAuth?: boolean;
  } = {}
): Promise<T> {
  const requireAuth = options.requireAuth ?? true;
  const headers: Record<string, string> = {};

  if (requireAuth) {
    const token = await getIdTokenOrThrow();
    headers.Authorization = `Bearer ${token}`;
  }

  let fetchBody: BodyInit | undefined;
  if (options.formData) {
    fetchBody = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: options.method ?? 'POST',
      headers,
      body: fetchBody
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the SKILLMATE AI backend server. Make sure the backend API is running.',
      503,
      'NETWORK_UNREACHABLE'
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMessage =
      payload?.error?.message || `Request failed with status ${response.status}.`;
    const errorCode = payload?.error?.code || 'API_ERROR';
    throw new ApiClientError(errorMessage, response.status, errorCode);
  }

  return (payload?.data ?? payload) as T;
}

export interface BackendHealthStatus {
  status: string;
  service: string;
  timestamp: string;
  uptimeSeconds?: number;
  dependencies: {
    geminiConfigured: boolean;
    demoAiFallbackActive?: boolean;
    firebaseAdminConfigured: boolean;
    storageMode?: 'firestore' | 'local-json' | 'memory';
    authMode?: 'firebase' | 'local-session';
  };
}

export async function checkBackendHealth(): Promise<BackendHealthStatus> {
  return apiRequest('/health', { method: 'GET', requireAuth: false });
}

export interface AuthSessionPayload {
  token: string;
  user: { uid: string; email?: string; name?: string };
  profile: UserProfile;
}

export async function registerLocalAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSessionPayload> {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: params,
    requireAuth: false
  });
}

export async function loginLocalAccount(params: {
  email: string;
  password: string;
}): Promise<AuthSessionPayload> {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: params,
    requireAuth: false
  });
}

export async function loginDemoStudentAccount(): Promise<AuthSessionPayload> {
  return apiRequest('/auth/demo', {
    method: 'POST',
    requireAuth: false
  });
}

export async function fetchCurrentSession(): Promise<{
  user: { uid: string; email?: string; name?: string };
  profile: UserProfile;
}> {
  return apiRequest('/auth/me', { method: 'GET' });
}

export interface XpResultPayload {
  updatedProfile: UserProfile;
  xpEarned: number;
  newBadges: AchievementRecord[];
}

export interface BackendWorkspaceResponse {
  profile: UserProfile;
  analyses: SavedJobAnalysis[];
  resumeMatches: SavedResumeMatch[];
  roadmaps: SavedRoadmap[];
  interviews: SavedInterview[];
  projects: SavedProjectPlan[];
  progressSnapshots: SavedProgressSnapshot[];
  achievements: AchievementRecord[];
  readiness: ReadinessSummary;
}

export async function fetchBackendWorkspace(): Promise<BackendWorkspaceResponse> {
  return apiRequest('/workspace', { method: 'GET' });
}

export async function patchBackendProfile(
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'college'
      | 'degree'
      | 'graduationYear'
      | 'targetRole'
      | 'currentSkills'
      | 'partialSkills'
      | 'experienceLevel'
    >
  >
): Promise<UserProfile> {
  return apiRequest('/workspace/profile', {
    method: 'PATCH',
    body: updates
  });
}

export async function saveBackendAnalysis(params: {
  payload: unknown;
  rawDescription: string;
  isSampleData: boolean;
}): Promise<{ record: SavedJobAnalysis; xpResult: XpResultPayload }> {
  return apiRequest('/workspace/analyses', { method: 'POST', body: params });
}

export async function toggleBackendChecklistItem(
  analysisId: string,
  itemId: string
): Promise<{ analysis: SavedJobAnalysis; xpResult?: XpResultPayload }> {
  return apiRequest(`/workspace/analyses/${analysisId}/checklist`, {
    method: 'PATCH',
    body: { itemId }
  });
}

export async function saveBackendResumeMatch(params: {
  analysisId: string;
  jobTitle: string;
  result: ResumeMatchResult;
}): Promise<{ record: SavedResumeMatch; xpResult: XpResultPayload }> {
  return apiRequest('/workspace/resume-matches', { method: 'POST', body: params });
}

export async function saveBackendSkillGap(params: {
  analysisId: string;
  jobTitle: string;
  skillGap: SkillGapResult;
}): Promise<SavedProgressSnapshot> {
  return apiRequest('/workspace/skill-gaps', { method: 'POST', body: params });
}

export async function saveBackendRoadmap(params: {
  analysisId: string;
  jobTitle: string;
  payload: RoadmapPayload;
}): Promise<{ record: SavedRoadmap; xpResult: XpResultPayload }> {
  return apiRequest('/workspace/roadmaps', { method: 'POST', body: params });
}

export async function toggleBackendRoadmapTask(
  roadmapId: string,
  taskId: string
): Promise<{ roadmap: SavedRoadmap; xpResult?: XpResultPayload }> {
  return apiRequest(`/workspace/roadmaps/${roadmapId}/tasks`, {
    method: 'PATCH',
    body: { taskId }
  });
}

export async function saveBackendInterview(
  record: Omit<SavedInterview, 'id' | 'userId' | 'createdAt'>
): Promise<{ record: SavedInterview; xpResult: XpResultPayload }> {
  return apiRequest('/workspace/interviews', { method: 'POST', body: record });
}

export async function saveBackendProjects(params: {
  analysisId: string;
  jobTitle: string;
  projects: RecommendedProject[];
}): Promise<SavedProjectPlan[]> {
  return apiRequest('/workspace/projects', { method: 'POST', body: params });
}

export async function patchBackendProjectProgress(
  projectId: string,
  status: SavedProjectPlan['status'],
  completedMilestones: string[]
): Promise<{ project: SavedProjectPlan; xpResult?: XpResultPayload }> {
  return apiRequest(`/workspace/projects/${projectId}`, {
    method: 'PATCH',
    body: { status, completedMilestones }
  });
}

export async function deleteBackendSubdocument(
  collectionName: string,
  docId: string
): Promise<void> {
  await apiRequest(`/workspace/${collectionName}/${docId}`, { method: 'DELETE' });
}

export async function exportBackendWorkspace(): Promise<{
  exportedAt: string;
  service: string;
  workspace: BackendWorkspaceResponse;
}> {
  return apiRequest('/workspace/export', { method: 'GET' });
}
