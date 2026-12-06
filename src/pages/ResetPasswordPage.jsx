import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const token = (searchParams.get('token') || '').trim();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [completed, setCompleted] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordValue = watch('newPassword');

  const onSubmit = async (values) => {
    if (!token) return;
    setServerError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      setCompleted(true);
      showToast({
        title: 'Password Updated',
        message: data.message || 'You can now sign in with your new password.',
        variant: 'success',
      });
      setTimeout(() => {
        navigate('/auth', { replace: true });
      }, 1500);
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 sm:p-9 space-y-6 shadow-xs">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <Link
            to="/auth"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Sign In
          </Link>
        </div>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Password Recovery</span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">
            Set a New Sahulat Password
          </h1>
          <p className="text-xs text-slate-500">
            Reset links are single-use and expire after 15 minutes. Completing this step revokes
            any older active sessions.
          </p>
        </div>

        {!token ? (
          <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-semibold">Reset token missing or incomplete.</p>
            <p>
              Please open the full reset link sent to your email address or request a fresh password
              reset link.
            </p>
            <Link
              to="/forgot-password"
              className="inline-block rounded-xl bg-[#0F766E] px-4 py-2 font-semibold text-white hover:bg-[#134E4A]"
            >
              Request Reset Link
            </Link>
          </div>
        ) : completed ? (
          <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
            <p className="font-display text-base font-bold text-emerald-900">
              Password Reset Successful
            </p>
            <p className="text-xs text-emerald-800">Redirecting you to Sahulat Sign In...</p>
            <Link
              to="/auth"
              className="inline-block rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white"
            >
              Continue to Sign In
            </Link>
          </div>
        ) : (
          <>
            {serverError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {serverError}
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 8 chars with letters & number"
                    {...register('newPassword', {
                      required: 'New password is required',
                      minLength: { value: 8, message: 'Minimum 8 characters required' },
                    })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-10 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                {errors.newPassword ? (
                  <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="Re-enter new password"
                    {...register('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: (val) => val === newPasswordValue || 'Passwords do not match',
                    })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-10 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword ? (
                  <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
              >
                {submitting ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
