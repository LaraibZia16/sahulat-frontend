import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { getHomePathForRole } from '../routes/ProtectedRoute.jsx';
import { prefersReducedMotion } from '../utils/formatters.js';

const KARACHI_AREAS = [
  'DHA',
  'Clifton',
  'PECHS',
  'Gulshan-e-Iqbal',
  'Gulistan-e-Johar',
  'North Nazimabad',
  'Nazimabad',
  'FB Area',
  'Saddar',
  'Malir',
  'Korangi',
  'Lyari',
];

export function AuthPage({ defaultMode = 'login' }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialMode = location.pathname === '/forgot-password' ? 'forgot' : defaultMode;

  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [authConfig, setAuthConfig] = useState({
    googleEnabled: false,
    googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    smtpEnabled: false,
  });

  const { user, login, googleLogin, register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const authShellRef = useRef(null);
  const googleBtnRef = useRef(null);

  const redirectTarget = searchParams.get('redirect') || '';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      area: 'DHA',
      role: 'Customer',
      inviteCode: '',
      password: '',
      confirmPassword: '',
    },
  });

  const selectedRole = watch('role');
  const passwordValue = watch('password');

  const resolveRedirectAfterAuth = (role) => {
    if (redirectTarget && redirectTarget.startsWith('/') && role === 'Customer') {
      return redirectTarget;
    }
    return getHomePathForRole(role);
  };

  useEffect(() => {
    if (location.pathname === '/forgot-password') {
      setMode('forgot');
    }
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      navigate(resolveRedirectAfterAuth(user.role), { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    api
      .get('/auth/demo-accounts')
      .then((res) => {
        if (res.data?.enabled && Array.isArray(res.data.accounts)) {
          setDemoAccounts(res.data.accounts);
        }
      })
      .catch(() => {});

    api
      .get('/auth/config')
      .then((res) => {
        setAuthConfig({
          googleEnabled: Boolean(res.data?.googleEnabled),
          googleClientId:
            res.data?.googleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
          smtpEnabled: Boolean(res.data?.smtpEnabled),
        });
      })
      .catch(() => {});
  }, []);

  // Load Google Identity Services script only when Google OAuth is genuinely configured
  const resolvedGoogleClientId =
    authConfig.googleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const isGoogleReady = Boolean(authConfig.googleEnabled && resolvedGoogleClientId);

  useEffect(() => {
    if (!isGoogleReady || mode === 'forgot' || !googleBtnRef.current) return;

    let cancelled = false;
    const renderGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: resolvedGoogleClientId,
        callback: async (response) => {
          if (!response?.credential) return;
          setServerError('');
          setSubmitting(true);
          try {
            const authData = await googleLogin(response.credential);
            showToast({
              title: `Welcome, ${authData.user.fullName}`,
              message: 'Signed in with verified Google account (Customer role).',
              variant: 'success',
            });
            navigate(resolveRedirectAfterAuth(authData.user.role), { replace: true });
          } catch (err) {
            setServerError(extractErrorMessage(err));
          } finally {
            setSubmitting(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: '100%',
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
    } else {
      const existingScript = document.querySelector('script[data-sahulat-gsi="true"]');
      if (existingScript) {
        existingScript.addEventListener('load', renderGoogleButton);
      } else {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.dataset.sahulatGsi = 'true';
        script.addEventListener('load', renderGoogleButton);
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [isGoogleReady, resolvedGoogleClientId, mode, googleLogin, navigate, showToast]);

  useEffect(() => {
    if (prefersReducedMotion() || !authShellRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(authShellRef.current, {
        y: 12,
        opacity: 0,
        duration: 0.35,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, authShellRef);
    return () => ctx.revert();
  }, []);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setServerError('');
    setForgotSuccess('');
    if (nextMode !== 'forgot') {
      reset({
        fullName: '',
        email: '',
        phone: '',
        area: 'DHA',
        role: 'Customer',
        inviteCode: '',
        password: '',
        confirmPassword: '',
      });
    }
  };

  const onSubmit = async (formValues) => {
    setServerError('');
    setSubmitting(true);
    try {
      let authData;
      if (mode === 'login') {
        authData = await login({
          email: formValues.email,
          password: formValues.password,
        });
      } else {
        authData = await registerAccount({
          fullName: formValues.fullName,
          email: formValues.email,
          phone: formValues.phone,
          area: formValues.area,
          role: formValues.role,
          inviteCode: formValues.role === 'Admin' ? formValues.inviteCode : undefined,
          password: formValues.password,
          confirmPassword: formValues.confirmPassword,
        });
      }

      showToast({
        title: `Welcome, ${authData.user.fullName}`,
        message: `Signed in as ${authData.user.role}.`,
        variant: 'success',
      });
      navigate(resolveRedirectAfterAuth(authData.user.role), { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setForgotSuccess('');
    if (!forgotEmail.trim()) {
      setServerError('Please enter your account email address.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotEmail.trim() });
      setForgotSuccess(
        data.message ||
          'If an account exists with this email, password reset instructions have been sent.'
      );
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoQuickFill = async (account) => {
    setMode('login');
    setServerError('');
    setValue('email', account.email);
    setValue('password', account.password);
    setSubmitting(true);
    try {
      const authData = await login({
        email: account.email,
        password: account.password,
      });
      showToast({
        title: `Signed in as ${authData.user.fullName}`,
        message: `${authData.user.role} demo session active.`,
        variant: 'success',
      });
      navigate(resolveRedirectAfterAuth(authData.user.role), { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div
        ref={authShellRef}
        className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12"
      >
        {/* Left Branded Panel */}
        <div className="relative hidden lg:col-span-5 lg:flex flex-col justify-between bg-[#134E4A] p-8 text-white overflow-hidden">
          <img
            src="/images/sahulat-auth-skyline.jpg"
            alt="Karachi neighborhood skyline"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10">
            <Link to="/" className="inline-block focus:outline-none">
              <BrandLogo dark />
            </Link>
            <h1 className="mt-8 font-display text-3xl font-extrabold leading-tight">
              Trusted Home &amp; Health Services Across Karachi.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-teal-100/90">
              Book verified technicians and doctors, track arrivals step-by-step in real time, and
              settle bills safely with your Sahulat Wallet.
            </p>
          </div>

          <div className="relative z-10 space-y-2.5 rounded-2xl border border-white/15 bg-[#0F172A]/55 p-4 backdrop-blur-sm text-xs text-teal-50">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-[#F59E0B]" />
              <span>CNIC-Verified Service Providers</span>
            </div>
            <div className="flex items-center gap-2 font-semibold">
              <UserCheck className="h-4 w-4 text-[#F59E0B]" />
              <span>Immutable Status Timeline &amp; Wallet Receipts</span>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 pt-1 text-teal-200 hover:text-white underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sahulat Public Website
            </Link>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <Link to="/">
              <BrandLogo />
            </Link>
            <Link to="/" className="text-xs font-semibold text-[#0F766E] hover:underline">
              Home
            </Link>
          </div>

          {mode !== 'forgot' ? (
            <div className="mb-6 flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-white text-[#0F766E] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-white text-[#0F766E] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Register
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </button>
          )}

          <div className="mb-5">
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              {mode === 'login'
                ? 'Welcome back to Sahulat'
                : mode === 'register'
                ? 'Create your Sahulat account'
                : 'Forgot your password?'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Sign in to manage bookings, jobs, or marketplace operations.'
                : mode === 'register'
                ? 'Choose your role to get started with everyday services.'
                : 'Enter your registered email to receive a single-use 15-minute reset link.'}
            </p>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {serverError}
            </div>
          ) : null}

          {mode === 'forgot' ? (
            <div className="space-y-4">
              {forgotSuccess ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
                  <span>{forgotSuccess}</span>
                </div>
              ) : null}

              {!authConfig.smtpEnabled ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  Gmail SMTP email credentials (<span className="font-mono">GMAIL_SMTP_USER</span> &amp;{' '}
                  <span className="font-mono">GMAIL_SMTP_APP_PASSWORD</span>) are not configured on
                  this server. Submitting will return a clear configuration notice rather than
                  simulating delivery.
                </div>
              ) : null}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Registered Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="you@example.pk"
                      required
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3.5 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                >
                  {submitting ? 'Sending Reset Email...' : 'Send Password Reset Link'}
                </button>
              </form>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {mode === 'register' ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Full Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Areeba Memon"
                          {...register('fullName', {
                            required: 'Full name is required',
                            minLength: { value: 2, message: 'At least 2 characters' },
                          })}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                        />
                        {errors.fullName ? (
                          <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
                        ) : null}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Phone Number
                        </label>
                        <input
                          type="text"
                          placeholder="0300-1234567"
                          {...register('phone')}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Role
                        </label>
                        <select
                          {...register('role')}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                        >
                          <option value="Customer">Customer (Book Services)</option>
                          <option value="Provider">Provider (Offer Services)</option>
                          <option value="Admin">Admin (Invite Code Required)</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Karachi Area
                        </label>
                        <select
                          {...register('area')}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                        >
                          {KARACHI_AREAS.map((area) => (
                            <option key={area} value={area}>
                              {area}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {selectedRole === 'Admin' ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                          <KeyRound className="h-3.5 w-3.5" />
                          Server Admin Invite Code
                        </label>
                        <input
                          type="password"
                          placeholder="Enter authorized admin invite code"
                          {...register('inviteCode', {
                            required: 'Admin invite code is required for Admin signup',
                          })}
                          className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                        />
                        {errors.inviteCode ? (
                          <p className="mt-1 text-xs text-rose-600">{errors.inviteCode.message}</p>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                ) : null}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="you@example.pk"
                    {...register('email', { required: 'Email address is required' })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                  {errors.email ? (
                    <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                  ) : null}
                </div>

                <div className={mode === 'register' ? 'grid gap-4 sm:grid-cols-2' : ''}>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">Password</label>
                      {mode === 'login' ? (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                          Forgot Password?
                        </button>
                      ) : null}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Minimum 8 chars with number"
                        {...register('password', {
                          required: 'Password is required',
                          minLength:
                            mode === 'register'
                              ? { value: 8, message: 'Minimum 8 characters required' }
                              : undefined,
                        })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password ? (
                      <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
                    ) : null}
                  </div>

                  {mode === 'register' ? (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          placeholder="Re-enter password"
                          {...register('confirmPassword', {
                            required: 'Please confirm your password',
                            validate: (val) => val === passwordValue || 'Passwords do not match',
                          })}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          aria-label={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {errors.confirmPassword ? (
                        <p className="mt-1 text-xs text-rose-600">
                          {errors.confirmPassword.message}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#134E4A] disabled:opacity-60"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In'
                    : 'Create Sahulat Account'}
                </button>
              </form>

              {/* Continue with Google (Customer only, strictly real token verification) */}
              <div className="mt-5">
                <div className="relative flex items-center py-2">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 shrink text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Or Continue With Google
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                {isGoogleReady ? (
                  <div className="mt-2 space-y-1.5">
                    <div ref={googleBtnRef} className="flex justify-center min-h-[42px]" />
                    <p className="text-center text-[11px] text-slate-500">
                      New Google sign-ins create Customer accounts only.
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-center text-xs text-slate-600">
                    Continue with Google requires <span className="font-mono">GOOGLE_CLIENT_ID</span>{' '}
                    &amp; <span className="font-mono">VITE_GOOGLE_CLIENT_ID</span> OAuth credentials.
                  </div>
                )}
              </div>

              {demoAccounts.length > 0 ? (
                <div className="mt-6 border-t border-slate-200 pt-5">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>Seeded Demo Accounts (One-Click Sign In)</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {demoAccounts.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDemoQuickFill(acc)}
                        className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-[#0F766E] hover:bg-teal-50/40"
                      >
                        <span className="text-xs font-semibold text-[#0F172A]">{acc.label}</span>
                        <span className="font-mono text-[11px] text-slate-500">{acc.email}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
