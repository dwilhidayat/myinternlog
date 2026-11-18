import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Input, PasswordInput, Button, AlertBox } from '../components/ui';
import { GraduationCap, ShieldCheck, Cloud, FileText } from 'lucide-react';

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
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo & Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-600 rounded-2xl mb-4 shadow-sm shadow-blue-600/20 text-white">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            MyInternLog
          </h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium">
            Industrial Training & Attendance Record
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-200/50 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Sign In</h2>
            <p className="text-xs text-slate-500 mt-1">Access your saved logbook entries and sync across devices</p>
          </div>

          {error && <div className="mb-5"><AlertBox type="error">{error}</AlertBox></div>}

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
            <Button
              type="submit"
              loading={loading}
              className="w-full h-11 font-bold text-sm bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-500/25 mt-2"
              size="lg"
            >
              Sign In to Logbook
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-2">
            <Link
              to="/reset-password"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline block"
            >
              Forgot your password?
            </Link>
            <p className="text-xs text-slate-600 pt-1">
              Don't have an account yet?{' '}
              <Link to="/register" className="text-blue-600 hover:underline font-bold">
                Create one now
              </Link>
            </p>
          </div>
        </div>

        {/* Institutional Trust Indicators */}
        <div className="mt-6 flex items-center justify-center gap-5 text-[11px] font-medium text-slate-500">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Private & Isolated</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Cloud className="h-3.5 w-3.5 text-blue-600" />
            <span>Cloud Sync</span>
          </span>
          <span className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-600" />
            <span>Word Export</span>
          </span>
        </div>
      </div>
    </div>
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
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-600 rounded-2xl mb-4 shadow-sm shadow-blue-600/20 text-white">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            MyInternLog
          </h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium">Create your free internship account</p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-200/50 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Create Account</h2>
            <p className="text-xs text-slate-500 mt-1">
              Your entries will sync automatically across your phone, laptop, and desktop.
            </p>
          </div>

          {error && <div className="mb-5"><AlertBox type="error">{error}</AlertBox></div>}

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
              hint="Must contain a minimum of 6 characters."
            />
            <PasswordInput
              label="Confirm Password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              autoComplete="new-password"
              placeholder="Repeat your password"
            />
            <Button
              type="submit"
              loading={loading}
              className="w-full h-11 font-bold text-sm bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-500/25 mt-2"
              size="lg"
            >
              Register & Start Logging
            </Button>
          </form>

          <p className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 hover:underline font-bold">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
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
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-200/50 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Reset Password</h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Enter your registered email address and we will send you a password reset link.
            </p>
          </div>

          {error && <div className="mb-5"><AlertBox type="error">{error}</AlertBox></div>}
          {sent && (
            <div className="mb-5">
              <AlertBox type="success">
                Password reset email sent! Check your inbox (and spam folder) and follow the link to set a new password.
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
              <Button
                type="submit"
                loading={loading}
                className="w-full py-2.5 font-bold text-sm bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-500/25"
              >
                Send Reset Email
              </Button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-2">
            <Link to="/login" className="text-xs font-semibold text-blue-600 hover:underline block">
              Back to Sign In
            </Link>
            <p className="text-xs text-slate-500">
              Don't have an account yet?{' '}
              <Link to="/register" className="text-blue-600 hover:underline font-bold">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
