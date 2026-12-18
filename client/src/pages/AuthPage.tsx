import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  KeyRound,
  Loader2,
  Rocket,
  Server,
  Sparkles
} from 'lucide-react';
import { AnimatedTabs, PulseBeacon } from '../components/ui/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthPage() {
  const {
    user,
    firebaseReady,
    authMode,
    backendReachable,
    login,
    register,
    loginDemo,
    resetPassword
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (user) {
    return <Navigate to={redirectTarget} replace />;
  }

  const tabs: Array<{ id: AuthMode; label: string }> = firebaseReady
    ? [
        { id: 'login', label: 'Sign In' },
        { id: 'register', label: 'Register' },
        { id: 'reset', label: 'Reset' }
      ]
    : [
        { id: 'login', label: 'Sign In' },
        { id: 'register', label: 'Create Account' }
      ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim()) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (mode !== 'reset' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
        showToast('Welcome back to SKILLMATE AI!', 'success');
        navigate(redirectTarget, { replace: true });
      } else if (mode === 'register') {
        await register({ name: name.trim(), email: email.trim(), password });
        showToast('Account created! Your career workspace is ready.', 'success');
        navigate(redirectTarget, { replace: true });
      } else {
        await resetPassword(email.trim());
        showToast('Password reset email sent. Check your inbox.', 'success');
        setMode('login');
      }
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Authentication failed. Please try again.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLaunch = async () => {
    setErrorMsg(null);
    setDemoLoading(true);
    try {
      await loginDemo();
      showToast('Launched Demo Student Workspace with sample AI/ML Intern prep!', 'success');
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Could not reach the backend server.';
      setErrorMsg(msg);
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        <div className="glass-card p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: [0, 6, -6, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-glow"
            >
              <Sparkles className="h-5 w-5 text-white" />
            </motion.div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                {mode === 'login'
                  ? 'Sign In to SKILLMATE AI'
                  : mode === 'register'
                    ? 'Create Student Account'
                    : 'Reset Password'}
              </h1>
              <p className="text-xs text-slate-400">
                Decode Jobs. Discover Skills. Build Your Career.
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs">
            <span className="inline-flex items-center gap-2 text-slate-300">
              <Server className="h-3.5 w-3.5 text-blue-300" />
              {authMode === 'firebase'
                ? 'Firebase Cloud Auth Active'
                : 'Local Backend Session Auth Active'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
              <PulseBeacon color={backendReachable || firebaseReady ? 'emerald' : 'amber'} />
              {backendReachable ? 'API Ready' : firebaseReady ? 'Firebase' : 'Start API'}
            </span>
          </div>

          <div className="mt-5 flex justify-center">
            <AnimatedTabs
              tabs={tabs}
              activeId={mode}
              onChange={(next) => {
                setMode(next);
                setErrorMsg(null);
              }}
              layoutGroupId="authModeTabs"
              className="w-full justify-center"
            />
          </div>

          <AnimatePresence>
            {errorMsg ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                role="alert"
                className="mt-4 overflow-hidden rounded-xl border border-rose-500/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100"
              >
                {errorMsg}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <AnimatePresence initial={false}>
              {mode === 'register' ? (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="input-field"
                    required
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className="input-field"
                required
              />
            </div>

            {mode !== 'reset' ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="input-field"
                  required
                  minLength={6}
                />
              </div>
            ) : null}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : mode === 'login' ? (
                'Sign In'
              ) : mode === 'register' ? (
                'Create Account'
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Send Reset Link
                </>
              )}
            </button>
          </form>

          {!firebaseReady ? (
            <div className="mt-5 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={handleDemoLaunch}
                disabled={demoLoading}
                className="btn-secondary w-full border-blue-400/30 bg-blue-500/10 text-blue-100 hover:bg-blue-500/20"
              >
                {demoLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Preparing Demo Workspace...
                  </>
                ) : (
                  <>
                    <Rocket className="h-4 w-4 text-blue-300" />
                    Launch Instant Demo Student Workspace
                  </>
                )}
              </button>
              <p className="mt-2 text-center text-[11px] text-slate-400">
                Runs on local Express backend persistence — add Firebase & Gemini keys in{' '}
                <code>.env</code> anytime for cloud sync.
              </p>
            </div>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
