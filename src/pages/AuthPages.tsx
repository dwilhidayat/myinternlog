import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Input, PasswordInput, Button, AlertBox } from '../components/ui';
import { GraduationCap } from 'lucide-react';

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
      <div className="w-full max-w-sm">
        {/* Logo & Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-11 h-11 bg-slate-900 rounded-xl mb-3 text-white shadow-xs">
            <GraduationCap className="h-5 w-5 stroke-[1.75]" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            MyInternLog
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Industrial Training Logbook & Attendance
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Sign In</h2>
            <p className="text-xs text-slate-500 mt-0.5">Enter your email and password to access your entries</p>
          </div>

          {error && <div className="mb-4"><AlertBox type="error">{error}</AlertBox></div>}

          <form onSubmit={handleSubmit} className="space-y-3.5">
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
              className="w-full h-10 font-semibold text-sm bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white shadow-xs mt-2"
              size="md"
            >
              Sign In
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center space-y-2">
            <Link
              to="/reset-password"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline block"
            >
              Forgot your password?
            </Link>
            <p className="text-xs text-slate-500">
              Don't have an account yet?{' '}
              <Link to="/register" className="text-slate-900 hover:underline font-semibold">
                Create one now
              </Link>
            </p>
          </div>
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
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-11 h-11 bg-slate-900 rounded-xl mb-3 text-white shadow-xs">
            <GraduationCap className="h-5 w-5 stroke-[1.75]" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            MyInternLog
          </h1>
          <p className="text-slate-500 text-xs mt-1">Create your internship logbook account</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Create Account</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sync daily records seamlessly across your devices
            </p>
          </div>

          {error && <div className="mb-4"><AlertBox type="error">{error}</AlertBox></div>}

          <form onSubmit={handleSubmit} className="space-y-3.5">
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
            <Button
              type="submit"
              loading={loading}
              className="w-full h-10 font-semibold text-sm bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white shadow-xs mt-2"
              size="md"
            >
              Register & Start Logging
            </Button>
          </form>

          <p className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="text-slate-900 hover:underline font-semibold">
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
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Reset Password</h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Enter your email and we'll send a password reset link.
            </p>
          </div>

          {error && <div className="mb-4"><AlertBox type="error">{error}</AlertBox></div>}
          {sent && (
            <div className="mb-4">
              <AlertBox type="success">
                Password reset link sent to your email. Follow the instructions to reset your password.
              </AlertBox>
            </div>
          )}

          {!sent && (
            <form onSubmit={handleSubmit} className="space-y-3.5">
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
                className="w-full h-10 font-semibold text-sm bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white btn-tactile"
                size="md"
              >
                Send Reset Email
              </Button>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 text-center space-y-2">
            <Link to="/login" className="text-xs font-semibold text-slate-900 hover:underline block">
              Back to Sign In
            </Link>
            <p className="text-xs text-slate-500">
              Don't have an account yet?{' '}
              <Link to="/register" className="text-slate-900 hover:underline font-semibold">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
