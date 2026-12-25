import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { DinovoLogo } from '../../components/DinovoLogo';
import { useAuth } from '../../context/AuthContext';
import { ApiError, warmUpServer } from '../../services/api';
import { authService } from '../../services/authService';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get('next');
  const safeNext = nextParam && nextParam.startsWith('/') ? nextParam : '/dashboard';
  const { setSessionData } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    warmUpServer();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError('Please enter your email or mobile number and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.login({ identifier, password, rememberMe });
      setSessionData(res.owner, res.restaurant, res.restaurants);
      navigate(safeNext);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.details?.[0]?.message || err.message);
      } else {
        setError('Server is waking up or temporarily unreachable. Please wait 20–30 seconds and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6"
      style={{ backgroundColor: 'var(--dinovo-surface)' }}
    >
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex justify-center">
          <DinovoLogo variant="dark" />
        </Link>
        <h1 className="mt-6 text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          Owner Login
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Sign in to access your Dinovo restaurant dashboard.
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div
          className="rounded-3xl bg-[#FBF8EC] p-6 sm:p-8 shadow-sm"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl px-4 py-3 text-sm"
              style={{
                backgroundColor: 'rgba(191, 137, 127, 0.2)',
                border: '1px solid rgba(191, 137, 127, 0.55)',
                color: '#3A3D3A',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-sm font-medium mb-1"
                style={{ color: 'var(--dinovo-navy)' }}
              >
                Email or Mobile Number
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="owner@restaurant.in or +919876543210"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium mb-1"
                style={{ color: 'var(--dinovo-navy)' }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm focus:outline-none"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center cursor-pointer"
                  style={{ color: 'var(--dinovo-slate-blue)' }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label
              className="flex items-center gap-2 text-sm cursor-pointer"
              style={{ color: 'var(--dinovo-slate-blue)' }}
            >
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded"
              />
              Remember me on this device
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-full px-4 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60 hover:opacity-90"
              style={{
                backgroundColor: '#3A3D3A',
                color: '#F7F2E0',
              }}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
            New to Dinovo?{' '}
            <Link
              to={nextParam ? `/register?next=${encodeURIComponent(safeNext)}` : '/register'}
              className="font-semibold underline"
              style={{ color: 'var(--dinovo-navy)' }}
            >
              Register your restaurant
            </Link>
          </p>
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium"
            style={{ color: 'var(--dinovo-slate-blue)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dinovo home
          </Link>
        </div>
      </div>
    </div>
  );
}
