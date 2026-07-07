import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../../services/api';
import { setSession } from '../../../services/auth';
import { useNotifications } from '../../../services/notificationService.jsx';
import DashboardMockup from './DashboardMockup';

function EyeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );
}

function EyeOffIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L5.636 5.636m1.06 1.06l2.122 2.122m8.121 8.121a9.97 9.97 0 001.558-3.03C21.733 14.057 17.943 17 12 17c-.89 0-1.748-.115-2.56-.33m8.12-8.121a3 3 0 01-4.243-4.243m4.243 4.242L18.364 5.636" />
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { reinit } = useNotifications();
  const [form, setForm] = useState({ email: '', password: '' });
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setMessage('Please fill in all fields.');
      return;
    }
    try {
      setLoading(true);
      setMessage('');
      const res = await api.post('/auth/login', form);
      // persist=true → localStorage so token survives tab/window close
      setSession({ token: res.data.token, user: res.data.user }, true);
      // Reconnect SSE for the newly-logged-in user
      reinit();
      const redirectPath = res.data.user.role === 'admin' ? '/admin' : '/employee';
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Unable to reach the server. Please make sure the backend is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left Column (Form) */}
      <div className="flex w-full flex-col justify-between px-6 py-8 md:px-12 lg:w-[45%] xl:w-[40%]">

        {/* Logo */}
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 grid-cols-2 gap-1 rounded-lg bg-indigo-600 p-1.5 shadow-md">
            <span className="rounded-sm bg-orange-500" />
            <span className="rounded-sm bg-amber-500" />
            <span className="rounded-sm bg-amber-600" />
            <span className="rounded-sm bg-orange-600" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">Employa</span>
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-sm py-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-950">Welcome back</h2>
          <p className="mt-2.5 text-sm text-slate-500">
            Sign in to your employee portal to continue.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-800">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm shadow-sm outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400"
                placeholder="name@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-semibold text-slate-800">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-200 bg-white pl-3.5 pr-10 py-2 text-sm shadow-sm outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              id="login-submit-btn"
              disabled={loading}
              className="mt-6 flex w-full justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:bg-slate-300 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {message && (
            <div className="mt-4 rounded-lg bg-rose-50 border border-rose-100 px-3.5 py-2 text-xs font-medium text-rose-600">
              {message}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700 transition">
            Create account
          </Link>
        </div>
      </div>

      {/* Right Column (Visual) */}
      <div className="hidden lg:flex w-[55%] xl:w-[60%] flex-col justify-center items-center bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 px-12 py-16 relative overflow-hidden">

        {/* Grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        {/* Blur circles */}
        <div className="absolute top-0 right-0 h-[400px] w-[400px] rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative z-10 w-full max-w-xl text-center mb-8">
          <h1 className="text-3xl font-extrabold text-white tracking-tight leading-tight">
            Effortlessly manage your team and operations.
          </h1>
          <p className="mt-3 text-sm text-indigo-100 font-medium">
            Sign in to access your HR dashboard and manage your workforce.
          </p>
        </div>

        <div className="relative z-10 w-full max-w-xl">
          <DashboardMockup />
        </div>
      </div>
    </div>
  );
}
