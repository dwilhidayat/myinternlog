import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Input, PasswordInput, Button, AlertBox } from '../components/ui';
import { GraduationCap, BookOpen, CalendarDays, FileStack } from 'lucide-react';

function parseFirebaseError(code: string, rawMessage?: string): string {
  const map: Record<string, string> = {
    'auth/user-not-found': 'No account found with this email. Please click "Create one" to register your account first.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/email-already-in-use': 'An account with this email already exists. Please sign in.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Please check your internet connection.',
    'auth/invalid-credential': 'Incorrect email or password, or account does not exist yet. Please register first.',
    'auth/operation-not-allowed': 'Email/Password sign-in is not enabled yet in your Firebase Console. Go to Firebase Console -> Authentication -> Sign-in method and enable Email/Password.',
    'auth/unauthorized-domain': 'This domain is not authorized in Firebase. Go to Firebase Console -> Authentication -> Settings -> Authorized domains.',
  };
  return map[code] || rawMessage || (code ? `Error: ${code}` : 'Authentication failed. Please try again.');
}

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#f6f4ef]">
      {/* Left Archival Editorial Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#152232] text-stone-100 p-10 xl:p-12 flex-col justify-between border-r border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#f6f4ef]">
            <GraduationCap className="h-5 w-5 stroke-[1.75]" />
          </div>
          <div>
            <span className="font-display font-semibold text-xl text-white tracking-tight block leading-none">
              MyInternLog
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              Industrial Training Documentation
            </span>
          </div>
        </div>

        <div className="space-y-8 my-auto py-8">
          <div className="space-y-3">
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#e8c589]">
              Academic Field Ledger
            </p>
            <h1 className="font-display text-4xl font-medium text-white leading-[1.12] tracking-tight">
              Keep every training day structured, archived, and submission-ready.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              A dedicated workspace for university industrial trainees to log daily activities, monitor weekly attendance, and compile formatted Word and PDF dossiers.
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t border-white/10">
            <div className="flex items-start gap-3">
              <BookOpen className="h-4 w-4 text-[#e8c589] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">Structured Daily Entries</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Auto-saved drafts with optional formal sentence assistance and evidence photo attachments.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="h-4 w-4 text-[#e8c589] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">Placement Calendar & Streaks</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Track completed workdays, spot unlogged weekdays immediately, and follow week counts.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileStack className="h-4 w-4 text-[#e8c589] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">Matching Word (.docx) & PDF Export</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Compile a week, month, or full placement into a 1-page-per-entry A4 dossier with cover page.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-[11px] font-mono text-slate-500">
          Private per-student cloud storage · Direct A4 document generation
        </p>
      </div>

      {/* Right Form Surface */}
      <div className="lg:col-span-7 flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="text-center mb-6 lg:hidden">
            <div className="inline-flex items-center justify-center w-11 h-11 bg-[#152232] rounded-xl mb-3 text-[#f6f4ef] shadow-xs">
              <GraduationCap className="h-5 w-5 stroke-[1.75]" />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#152232]">
              MyInternLog
            </h1>
            <p className="text-stone-500 text-xs mt-1">
              Industrial Training Logbook & Attendance
            </p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
      navigate('/');
    } catch (err: unknown) {
      const code = (err as { code?: string }).code || '';
      const msg = (err as { message?: string }).message;
      setError(parseFirebaseError(code, msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="paper-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-semibold text-[#152232] tracking-tight">
            Sign in to your logbook
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Enter your account email and password to access your records
          </p>
        </div>

        {error && <div className="mb-4"><AlertBox type="error">{error}</AlertBox></div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="student@example.com"
          />
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
          <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
            Sign In
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#efece5] text-center space-y-2">
          <Link
            to="/reset-password"
            className="text-xs font-medium text-stone-600 hover:text-[#1e3a5f] hover:underline block"
          >
            Forgot your password?
          </Link>
          <p className="text-xs text-stone-500">
            Don't have an account yet?{' '}
            <Link to="/register" className="text-[#1e3a5f] hover:underline font-semibold">
              Create one now
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await signUp(email, password);
      navigate('/');
    } catch (err: unknown) {
      const code = (err as { code?: string }).code || '';
      const msg = (err as { message?: string }).message;
      setError(parseFirebaseError(code, msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="paper-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-semibold text-[#152232] tracking-tight">
            Create your account
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Sync daily internship records across your laptop and phone
          </p>
        </div>

        {error && <div className="mb-4"><AlertBox type="error">{error}</AlertBox></div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="student@example.com"
          />
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            placeholder="At least 6 characters"
          />
          <PasswordInput
            label="Confirm Password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            autoComplete="new-password"
            placeholder="Repeat your password"
          />
          <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
            Register & Start Logging
          </Button>
        </form>

        <p className="mt-6 pt-5 border-t border-[#efece5] text-center text-xs text-stone-500">
          Already have an account?{' '}
          <Link to="/login" className="text-[#1e3a5f] hover:underline font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err: unknown) {
      const code = (err as { code?: string }).code || '';
      const msg = (err as { message?: string }).message;
      setError(parseFirebaseError(code, msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="paper-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-semibold text-[#152232] tracking-tight">
            Reset password
          </h2>
          <p className="text-xs text-stone-500 mt-1 leading-relaxed">
            Enter your email address and we'll send a password reset link.
          </p>
        </div>

        {error && <div className="mb-4"><AlertBox type="error">{error}</AlertBox></div>}
        {sent && (
          <div className="mb-4">
            <AlertBox type="success">
              Password reset link sent to your email. Follow the instructions to set a new password.
            </AlertBox>
          </div>
        )}

        {!sent && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="student@example.com"
            />
            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              Send Reset Email
            </Button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-[#efece5] text-center space-y-2">
          <Link to="/login" className="text-xs font-semibold text-[#1e3a5f] hover:underline block">
            Back to Sign In
          </Link>
          <p className="text-xs text-stone-500">
            Don't have an account yet?{' '}
            <Link to="/register" className="text-[#1e3a5f] hover:underline font-semibold">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
