import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  User,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { ProfileDropdown } from '../components/ProfileDropdown.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { getHomePathForRole } from '../routes/ProtectedRoute.jsx';
import { formatShortDate } from '../utils/formatters.js';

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

function ProfileWorkspaceShell({ user, children }) {
  if (user?.role === 'Customer') {
    return <CustomerLayout>{children}</CustomerLayout>;
  }
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link to={getHomePathForRole(user?.role)}>
              <BrandLogo />
            </Link>
            <Link
              to={getHomePathForRole(user?.role)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to {user?.role} Dashboard
            </Link>
          </div>
          <ProfileDropdown />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}

export function ProfilePage() {
  const { user, providerProfile, updateAuthSession } = useAuth();
  const { showToast } = useToast();

  const [cloudinaryEnabled, setCloudinaryEnabled] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      area: user?.area || 'DHA',
      address: user?.address || '',
      preferredLanguage: user?.preferredLanguage || 'English',
    },
  });

  const {
    register: registerPw,
    handleSubmit: handlePwSubmit,
    watch: watchPw,
    reset: resetPw,
    formState: { errors: pwErrors },
  } = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPwValue = watchPw('newPassword');

  useEffect(() => {
    if (user) {
      resetProfile({
        fullName: user.fullName || '',
        phone: user.phone || '',
        area: user.area || 'DHA',
        address: user.address || '',
        preferredLanguage: user.preferredLanguage || 'English',
      });
    }
  }, [user, resetProfile]);

  useEffect(() => {
    api
      .get('/auth/config')
      .then((res) => setCloudinaryEnabled(Boolean(res.data?.cloudinaryEnabled)))
      .catch(() => {});
  }, []);

  const onSaveProfile = async (values) => {
    setProfileError('');
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', values);
      updateAuthSession({ user: data.user });
      showToast({
        title: 'Profile Updated',
        message: 'Your personal account settings have been saved.',
        variant: 'success',
      });
    } catch (err) {
      setProfileError(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const { data } = await api.post('/auth/profile/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateAuthSession({ user: data.user });
      showToast({
        title: 'Profile Picture Updated',
        message: 'Uploaded securely to Cloudinary.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Avatar Upload Failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const onChangePassword = async (values) => {
    setPasswordError('');
    setChangingPassword(true);
    try {
      const { data } = await api.post('/auth/change-password', values);
      updateAuthSession({ token: data.token, user: data.user });
      resetPw();
      showToast({
        title: 'Password Changed',
        message: data.message || 'Your password was updated and older sessions were revoked.',
        variant: 'success',
      });
    } catch (err) {
      setPasswordError(extractErrorMessage(err));
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <ProfileWorkspaceShell user={user}>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header Summary Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="h-20 w-20 rounded-2xl object-cover border border-slate-200"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#0F766E] text-2xl font-extrabold text-white">
                  {user?.fullName?.charAt(0)?.toUpperCase() || <User className="h-8 w-8" />}
                </div>
              )}

              <label
                className={`absolute -bottom-2 -right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F766E] shadow-xs hover:bg-teal-50 ${
                  uploadingAvatar ? 'opacity-50 pointer-events-none' : ''
                }`}
                title="Upload profile picture"
              >
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-extrabold text-[#0F172A]">
                  {user?.fullName}
                </h1>
                <span className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-semibold text-[#0F766E]">
                  {user?.role}
                </span>
                {user?.role === 'Provider' && providerProfile?.verificationStatus === 'Verified' ? (
                  <VerifiedBadge />
                ) : null}
              </div>
              <p className="font-mono text-xs text-slate-500">{user?.email}</p>
              <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>Account created: {formatShortDate(user?.createdAt)}</span>
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right space-y-1">
            <p className="text-xs font-semibold text-slate-700">Profile Picture Storage</p>
            {cloudinaryEnabled ? (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Cloudinary upload active (JPG/PNG/WEBP, max 2MB)
              </p>
            ) : (
              <p className="text-xs text-amber-700 max-w-xs">
                Cloudinary credentials (<span className="font-mono">CLOUDINARY_*</span>) are not
                configured on this server; avatar upload requires real Cloudinary credentials.
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Personal Information Form */}
          <form
            onSubmit={handleProfileSubmit(onSaveProfile)}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0F766E]" />
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Account Information
              </h2>
            </div>

            {profileError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {profileError}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  {...registerProfile('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'At least 2 characters' },
                  })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                />
                {profileErrors.fullName ? (
                  <p className="mt-1 text-xs text-rose-600">{profileErrors.fullName.message}</p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Phone Number
                </label>
                <input
                  type="text"
                  placeholder="0300-1234567"
                  {...registerProfile('phone')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Karachi Area
                </label>
                <select
                  {...registerProfile('area')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                >
                  {KARACHI_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Preferred Language
                </label>
                <select
                  {...registerProfile('preferredLanguage')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="English">English</option>
                  <option value="Roman Urdu">Roman Urdu</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Street Address
              </label>
              <input
                type="text"
                placeholder="House/Flat No, Street, Block/Phase, Karachi"
                {...registerProfile('address')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-500">
              Account role (<strong>{user?.role}</strong>) and verification status are protected by
              server ownership rules and cannot be edited here.
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
            >
              {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </form>

          {/* Change Password Card */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#0F766E]" />
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Security &amp; Password</h2>
            </div>

            {user?.hasPassword === false ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                Your account signs in via <strong>Google Authentication</strong> and does not use a
                local Sahulat password. Manage password security directly in your Google Account.
              </div>
            ) : (
              <form onSubmit={handlePwSubmit(onChangePassword)} className="space-y-3.5">
                {passwordError ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
                    {passwordError}
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      {...registerPw('currentPassword', {
                        required: 'Current password is required',
                      })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 pr-10 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                    >
                      {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {pwErrors.currentPassword ? (
                    <p className="mt-1 text-xs text-rose-600">{pwErrors.currentPassword.message}</p>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      placeholder="Min 8 chars with letter & number"
                      {...registerPw('newPassword', {
                        required: 'New password is required',
                        minLength: { value: 8, message: 'Minimum 8 characters' },
                      })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 pr-10 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                    >
                      {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {pwErrors.newPassword ? (
                    <p className="mt-1 text-xs text-rose-600">{pwErrors.newPassword.message}</p>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      {...registerPw('confirmPassword', {
                        required: 'Please confirm password',
                        validate: (val) => val === newPwValue || 'Passwords do not match',
                      })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 pr-10 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {pwErrors.confirmPassword ? (
                    <p className="mt-1 text-xs text-rose-600">{pwErrors.confirmPassword.message}</p>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="w-full rounded-xl border border-[#0F766E] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-50 disabled:opacity-60"
                >
                  {changingPassword ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </ProfileWorkspaceShell>
  );
}
