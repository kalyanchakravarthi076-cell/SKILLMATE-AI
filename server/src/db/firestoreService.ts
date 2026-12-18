import { createDefaultWorkspaceRepository } from './workspaceRepository.js';

/**
 * Fetches verified user profile metadata from the active workspace repository
 * (Cloud Firestore Admin in production or local store in development).
 */
export async function getUserProfileSummary(uid: string): Promise<{
  displayName?: string;
  currentSkills?: string[];
  experienceLevel?: string;
} | null> {
  const repo = createDefaultWorkspaceRepository();
  const profile = await repo.getUserProfile(uid);
  if (!profile) {
    return null;
  }
  return {
    displayName: profile.displayName,
    currentSkills: profile.currentSkills,
    experienceLevel: profile.experienceLevel
  };
}
