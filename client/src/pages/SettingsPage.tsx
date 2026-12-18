import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Save, Server, XCircle } from 'lucide-react';
import { PulseBeacon } from '../components/ui/MotionPrimitives';
import { Badge, GlassCard } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { checkBackendHealth, type BackendHealthStatus } from '../services/apiClient';
import type { SkillLevel } from '../types/domain';

export function SettingsPage() {
  const { profile, user, firebaseReady, authMode, updateProfileData } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [college, setCollege] = useState(profile?.college ?? '');
  const [degree, setDegree] = useState(profile?.degree ?? '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear ?? '');
  const [targetRole, setTargetRole] = useState(profile?.targetRole ?? '');
  const [experienceLevel, setExperienceLevel] = useState<SkillLevel>(
    profile?.experienceLevel ?? 'beginner'
  );
  const [saving, setSaving] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const [health, setHealth] = useState<{
    reachable: boolean;
    data?: BackendHealthStatus;
  } | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setCollege(profile.college);
      setDegree(profile.degree);
      setGraduationYear(profile.graduationYear);
      setTargetRole(profile.targetRole);
      setExperienceLevel(profile.experienceLevel);
    }
  }, [profile]);

  const refreshHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const res = await checkBackendHealth();
      setHealth({ reachable: true, data: res });
    } catch {
      setHealth({ reachable: false });
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      showToast('Display name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateProfileData({
        displayName: displayName.trim(),
        college: college.trim(),
        degree: degree.trim(),
        graduationYear: graduationYear.trim(),
        targetRole: targetRole.trim(),
        experienceLevel
      });
      showToast('Student profile saved!', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to save profile settings.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const deps = health?.data?.dependencies;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Profile & System Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your student career profile and inspect live backend integration health.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-white">Student Profile</h2>
          <form onSubmit={handleSave} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
              <input
                type="email"
                value={user?.email ?? ''}
                disabled
                className="input-field opacity-60"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                College / University
              </label>
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="MRVTC Institute of Technology"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Degree / Major
              </label>
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="B.Tech Computer Science"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Graduation Year
              </label>
              <input
                type="text"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                placeholder="2027"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Target Career Role
              </label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="AI/ML Intern"
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as SkillLevel)}
                className="input-field"
              >
                <option value="beginner">Beginner (Student / Fresher)</option>
                <option value="intermediate">Intermediate (Projects / Prior Internship)</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="flex justify-end sm:col-span-2">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Profile
                  </>
                )}
              </button>
            </div>
          </form>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-blue-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Backend Diagnostics
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void refreshHealth()}
              disabled={checkingHealth}
              aria-label="Refresh backend status"
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">Express Backend API</span>
              <Badge variant={health?.reachable ? 'emerald' : 'rose'}>
                <PulseBeacon color={health?.reachable ? 'emerald' : 'rose'} />
                {health?.reachable ? 'Connected' : 'Offline'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">Auth Mode</span>
              <Badge variant={firebaseReady ? 'emerald' : 'blue'}>
                {authMode === 'firebase' ? 'Firebase Auth' : 'Local Session'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">Storage Engine</span>
              <Badge variant={deps?.storageMode === 'firestore' ? 'emerald' : 'blue'}>
                {deps?.storageMode === 'firestore'
                  ? 'Cloud Firestore'
                  : deps?.storageMode === 'local-json'
                    ? 'Local JSON DB'
                    : 'Not Connected'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">AI Engine</span>
              <Badge variant={deps?.geminiConfigured ? 'emerald' : 'amber'}>
                {deps?.geminiConfigured
                  ? 'Gemini API Live'
                  : deps?.demoAiFallbackActive
                    ? 'Local Preview'
                    : 'Pending Key'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">Firebase Web Client</span>
              <Badge variant={firebaseReady ? 'emerald' : 'neutral'}>
                {firebaseReady ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </>
                ) : (
                  <>
                    <XCircle className="h-3 w-3" /> Optional in Local
                  </>
                )}
              </Badge>
            </div>

            {health?.data?.uptimeSeconds !== undefined ? (
              <p className="text-center font-mono text-[11px] text-slate-500">
                API Uptime: {health.data.uptimeSeconds}s
              </p>
            ) : null}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
