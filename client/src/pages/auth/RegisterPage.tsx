import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { DinovoLogo } from '../../components/DinovoLogo';
import { useAuth } from '../../context/AuthContext';
import { ApiError, warmUpServer } from '../../services/api';
import { authService } from '../../services/authService';

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get('next');
  const safeNext = nextParam && nextParam.startsWith('/') ? nextParam : '/dashboard';
  const { setSessionData } = useAuth();
  const [form, setForm] = useState({
    restaurantName: '',
    ownerName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    warmUpServer();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.restaurantName.trim().length < 2) {
      setError('Restaurant name must be at least 2 characters.');
      return;
    }
    if (form.ownerName.trim().length < 2) {
      setError('Owner name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address (for example, dhruv@example.com).');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.acceptTerms) {
      setError('You must accept the Terms and Conditions to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.register(form);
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
      className="min-h-screen flex flex-col justify-center py-10 px-4 sm:px-6"
      style={{ backgroundColor: 'var(--dinovo-surface)' }}
    >
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link to="/" className="inline-flex justify-center">
          <DinovoLogo variant="dark" />
        </Link>
        <h1 className="mt-5 text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          Register Your Restaurant
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Create your owner account. Menu, tables, and settings are configured inside the dashboard.
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-lg">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-restaurant"
                  className="block text-sm font-medium mb-1"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  Restaurant / Café Name
                </label>
                <input
                  id="reg-restaurant"
                  type="text"
                  required
                  value={form.restaurantName}
                  onChange={(e) => setForm({ ...form, restaurantName: e.target.value })}
                  placeholder="e.g. Spice Garden Café"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div>
                <label
                  htmlFor="reg-owner"
                  className="block text-sm font-medium mb-1"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  Owner Name
                </label>
                <input
                  id="reg-owner"
                  type="text"
                  required
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  placeholder="Your full name"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-medium mb-1"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="owner@restaurant.in"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div>
                <label
                  htmlFor="reg-mobile"
                  className="block text-sm font-medium mb-1"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  Mobile Number (Optional)
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="+919876543210"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-sm font-medium mb-1"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-sm font-medium mb-1"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>
            </div>

            <label
              className="flex items-start gap-2.5 text-sm pt-1 cursor-pointer"
              style={{ color: 'var(--dinovo-slate-blue)' }}
            >
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                className="mt-1 rounded"
              />
              <span>I agree to Dinovo&apos;s Terms and Conditions.</span>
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
              {submitting ? 'Creating account...' : 'Create Restaurant Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Already have an account?{' '}
            <Link
              to={nextParam ? `/login?next=${encodeURIComponent(safeNext)}` : '/login'}
              className="font-semibold underline"
              style={{ color: 'var(--dinovo-navy)' }}
            >
              Sign in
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
