import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertTriangle,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  FolderCheck,
  LayoutDashboard,
  Plus,
  Star,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { SidebarLayout } from '../layouts/SidebarLayout.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { StarRatingDisplay } from '../components/StarRating.jsx';
import {
  formatDateTime,
  formatPkr,
  formatShortDate,
  prefersReducedMotion,
} from '../utils/formatters.js';

const NEXT_STEP_LABEL = {
  Accepted: { nextStatus: 'On the way', label: 'Mark On the way' },
  'On the way': { nextStatus: 'In Progress', label: 'Start Work (In Progress)' },
  'In Progress': { nextStatus: 'Completed', label: 'Mark Completed' },
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const STANDARD_SLOTS = [
  '10:00 AM - 12:00 PM',
  '12:00 PM - 02:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
];

export function ProviderDashboardPage() {
  const { user, providerProfile, refreshMe } = useAuth();
  const { lastBookingEvent, realtimeMode, realtimeTick, syncNow } = useSocket();
  const { showToast } = useToast();
  const kpiRef = useRef(null);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState({ totalEarningsPkr: 0, paidJobsCount: 0, payments: [] });
  const [services, setServices] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyBookingId, setBusyBookingId] = useState('');

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejecting, setRejecting] = useState(false);

  // Onboarding / Document application form state
  const [appServiceId, setAppServiceId] = useState('');
  const [appAreas, setAppAreas] = useState([]);
  const [appExp, setAppExp] = useState('2');
  const [appPhone, setAppPhone] = useState('');
  const [appBio, setAppBio] = useState('');
  const [docType, setDocType] = useState('CNIC');
  const [docFile, setDocFile] = useState(null);
  const [submittingApp, setSubmittingApp] = useState(false);

  // Protected document inline preview
  const [previewDoc, setPreviewDoc] = useState(null);

  // Availability tab state
  const [weeklySchedule, setWeeklySchedule] = useState(() =>
    [0, 1, 2, 3, 4, 5, 6].map((dow) => ({
      dayOfWeek: dow,
      enabled: true,
      slots: [...STANDARD_SLOTS],
    }))
  );
  const [blockedDates, setBlockedDates] = useState([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [availabilityCalendar, setAvailabilityCalendar] = useState([]);
  const [savingAvailability, setSavingAvailability] = useState(false);

  // Reviews tab state
  const [reviewsData, setReviewsData] = useState({
    reviews: [],
    summary: { ratingAvg: 0, reviewCount: 0 },
  });

  const loadProviderData = useCallback(async () => {
    try {
      const [bRes, eRes, sRes, availRes, revRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/providers/me/earnings'),
        api.get('/services'),
        api.get('/providers/me/availability'),
        api.get('/reviews/me'),
      ]);
      setBookings(bRes.data.bookings || []);
      setEarnings(eRes.data || { totalEarningsPkr: 0, paidJobsCount: 0, payments: [] });
      setServices(sRes.data.services || []);
      setAreas(sRes.data.areas || []);

      if (availRes.data?.availability) {
        setWeeklySchedule(availRes.data.availability.weeklySchedule || []);
        setBlockedDates(availRes.data.availability.blockedDates || []);
      }
      setAvailabilityCalendar(availRes.data?.calendar || []);
      setReviewsData({
        reviews: revRes.data?.reviews || [],
        summary: revRes.data?.summary || { ratingAvg: 0, reviewCount: 0 },
      });
    } catch (err) {
      showToast({
        title: 'Failed to load provider workspace',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProviderData();
    refreshMe();
  }, [loadProviderData, refreshMe, lastBookingEvent?.receivedAt]);

  useEffect(() => {
    if (realtimeMode === 'polling' && realtimeTick > 0) {
      loadProviderData();
      refreshMe();
    }
  }, [realtimeMode, realtimeTick, loadProviderData, refreshMe]);

  useEffect(() => {
    if (loading || activeTab !== 'dashboard' || prefersReducedMotion() || !kpiRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.provider-kpi-card', {
        y: 12,
        opacity: 0,
        duration: 0.3,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, kpiRef);
    return () => ctx.revert();
  }, [loading, activeTab]);

  useEffect(() => {
    if (providerProfile) {
      setAppServiceId(providerProfile.serviceId || 'S001');
      setAppAreas(providerProfile.areasServed || []);
      setAppExp(String(providerProfile.yearsExperience ?? 2));
      setAppPhone(providerProfile.contactPhone || user?.phone || '');
      setAppBio(providerProfile.bio || '');
    } else if (services.length > 0 && !appServiceId) {
      setAppServiceId(services[0].serviceId);
      setAppAreas(user?.area ? [user.area] : ['DHA']);
      setAppPhone(user?.phone || '');
    }
  }, [providerProfile, services, user, appServiceId]);

  const handleTransition = async (bookingId, nextStatus, reason = '') => {
    setBusyBookingId(bookingId);
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/status`, {
        status: nextStatus,
        reason,
      });
      await Promise.all([loadProviderData(), syncNow()]);
      showToast({
        title: `Booking ${data.booking.trackingNumber} → ${data.booking.status}`,
        message: 'Customer notified.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Status Update Failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setBusyBookingId('');
    }
  };

  const handleRejectConfirm = async (reason) => {
    if (!rejectTarget) return;
    setRejecting(true);
    await handleTransition(rejectTarget._id, 'Cancelled', reason);
    setRejecting(false);
    setRejectTarget(null);
  };

  const toggleArea = (area) => {
    setAppAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();
    if (!appServiceId || appAreas.length === 0) {
      showToast({
        title: 'Incomplete Application',
        message: 'Select a service and at least one Karachi area.',
        variant: 'error',
      });
      return;
    }

    setSubmittingApp(true);
    try {
      const formData = new FormData();
      formData.append('serviceId', appServiceId);
      formData.append('areasServed', appAreas.join(','));
      formData.append('yearsExperience', appExp);
      formData.append('contactPhone', appPhone);
      formData.append('bio', appBio);
      formData.append('docType', docType);
      if (docFile) {
        formData.append('document', docFile);
      }

      await api.post('/providers/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDocFile(null);
      await Promise.all([refreshMe(), loadProviderData(), syncNow()]);
      showToast({
        title: 'Provider Profile Saved',
        message: 'Your application and verification documents were submitted securely.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Submission Failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleOpenProtectedDoc = async (doc) => {
    if (!providerProfile?._id) return;
    try {
      const response = await api.get(
        `/providers/${providerProfile._id}/documents/${doc.docId}`,
        { responseType: 'blob' }
      );
      const blobUrl = URL.createObjectURL(response.data);
      setPreviewDoc({ ...doc, blobUrl });
    } catch (err) {
      showToast({
        title: 'Unable to load document',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const toggleDayEnabled = (dow) => {
    setWeeklySchedule((prev) =>
      prev.map((d) => (d.dayOfWeek === dow ? { ...d, enabled: !d.enabled } : d))
    );
  };

  const toggleDaySlot = (dow, slot) => {
    setWeeklySchedule((prev) =>
      prev.map((d) => {
        if (d.dayOfWeek !== dow) return d;
        const has = d.slots.includes(slot);
        return {
          ...d,
          slots: has ? d.slots.filter((s) => s !== slot) : [...d.slots, slot],
        };
      })
    );
  };

  const handleAddBlockedDate = () => {
    if (!newBlockedDate) return;
    setBlockedDates((prev) => Array.from(new Set([...prev, newBlockedDate])).sort());
    setNewBlockedDate('');
  };

  const handleRemoveBlockedDate = (dateKey) => {
    setBlockedDates((prev) => prev.filter((d) => d !== dateKey));
  };

  const handleSaveAvailability = async () => {
    setSavingAvailability(true);
    try {
      const { data } = await api.put('/providers/me/availability', {
        timezone: 'Asia/Karachi',
        weeklySchedule,
        blockedDates,
      });
      setAvailabilityCalendar(data.calendar || []);
      await refreshMe();
      showToast({
        title: 'Availability Saved',
        message: 'Your Karachi weekly schedule and blocked dates are active.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Failed to Update Availability',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSavingAvailability(false);
    }
  };

  const newRequests = bookings.filter((b) => b.status === 'Requested');
  const activeJobs = bookings.filter((b) =>
    ['Accepted', 'On the way', 'In Progress'].includes(b.status)
  );
  const completedJobs = bookings.filter((b) => b.status === 'Completed');

  const isVerified = providerProfile?.verificationStatus === 'Verified';
  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: newRequests.length },
    { key: 'jobs', label: 'My Jobs', icon: Briefcase, badge: activeJobs.length },
    { key: 'availability', label: 'Availability', icon: CalendarDays },
    { key: 'reviews', label: 'Reviews', icon: Star, badge: reviewsData.summary.reviewCount || 0 },
    { key: 'earnings', label: 'Earnings', icon: DollarSign },
    { key: 'documents', label: 'Documents & Profile', icon: FolderCheck },
  ];

  return (
    <SidebarLayout
      title={`Welcome, ${user?.fullName?.split(' ')[0] || 'Provider'}!`}
      breadcrumb="Sahulat Provider · Operations Workspace"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div className="space-y-6">
        {/* Verification Status Banner */}
        {!providerProfile ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-display text-sm font-bold text-amber-900">
                  Complete Your Provider Application
                </p>
                <p className="text-xs text-amber-800">
                  Submit your service category, Karachi areas served, and CNIC/qualification
                  document so Admins can verify your profile.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0"
            >
              Submit Application
            </button>
          </div>
        ) : isVerified ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <VerifiedBadge />
              <div>
                <p className="text-sm font-bold text-emerald-900">
                  {providerProfile.serviceName} · Live for Customer Bookings
                </p>
                <p className="text-xs text-emerald-800">
                  Serving: {providerProfile.areasServed?.join(', ')}
                </p>
              </div>
            </div>
            <StarRatingDisplay
              ratingAvg={providerProfile.ratingAvg}
              reviewCount={providerProfile.reviewCount}
            />
          </div>
        ) : (
          <div
            className={`flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
              providerProfile.verificationStatus === 'Rejected'
                ? 'border-rose-200 bg-rose-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-sm font-bold text-[#0F172A]">
                    Application Status:{' '}
                    {providerProfile.verificationStatus === 'Pending'
                      ? 'Pending Verification'
                      : providerProfile.verificationStatus}
                  </p>
                  <StatusBadge status={providerProfile.verificationStatus} />
                </div>
                <p className="mt-0.5 text-xs text-slate-700">
                  {providerProfile.verificationStatus === 'Rejected'
                    ? `Admin Rejection Reason: ${providerProfile.rejectionReason}. Update your details & resubmit documents below.`
                    : 'Only Verified providers can accept new bookings. An Admin is reviewing your documents.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {providerProfile.verificationStatus === 'Rejected'
                ? 'Resubmit Documents'
                : 'Manage Documents'}
            </button>
          </div>
        )}

        {loading ? (
          <SkeletonRows rows={4} />
        ) : (
          <>
            {activeTab === 'dashboard' ? (
              <div className="space-y-6">
                {/* KPI Cards */}
                <div ref={kpiRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="provider-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold text-slate-500">New Requests</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F172A] tabular-nums">
                      {newRequests.length}
                    </p>
                  </div>
                  <div className="provider-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold text-slate-500">Active Jobs</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F766E] tabular-nums">
                      {activeJobs.length}
                    </p>
                  </div>
                  <div className="provider-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold text-slate-500">Completed</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
                      {completedJobs.length}
                    </p>
                  </div>
                  <div className="provider-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold text-slate-500">Simulated Earnings</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F172A] tabular-nums">
                      {formatPkr(earnings.totalEarningsPkr)}
                    </p>
                  </div>
                </div>

                {/* New Job Requests */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    New Job Requests ({newRequests.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Accept incoming requests or reject with a reason.
                  </p>

                  <div className="mt-4 space-y-3">
                    {newRequests.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        No pending job requests right now.
                      </p>
                    ) : (
                      newRequests.map((job) => (
                        <div
                          key={job._id}
                          className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#0F766E]">
                                {job.trackingNumber}
                              </span>
                              <StatusBadge status={job.status} />
                            </div>
                            <p className="mt-1 text-sm font-bold text-[#0F172A]">
                              {job.serviceName} — {job.customerName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {job.area} · {job.address} ·{' '}
                              {job.slotDateKey || formatShortDate(job.scheduledAt)} ({job.timeSlot})
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums mr-2">
                              {formatPkr(job.quotedPricePkr)}
                            </span>
                            <button
                              type="button"
                              disabled={!isVerified || busyBookingId === job._id}
                              onClick={() => handleTransition(job._id, 'Accepted')}
                              className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] disabled:opacity-50"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={!isVerified || busyBookingId === job._id}
                              onClick={() => setRejectTarget(job)}
                              className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Active Jobs Progression */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Active Jobs In Progress ({activeJobs.length})
                  </h2>
                  <div className="mt-4 space-y-3">
                    {activeJobs.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        No active jobs in progress.
                      </p>
                    ) : (
                      activeJobs.map((job) => {
                        const action = NEXT_STEP_LABEL[job.status];
                        return (
                          <div
                            key={job._id}
                            className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-[#0F766E]">
                                  {job.trackingNumber}
                                </span>
                                <StatusBadge status={job.status} />
                                <StatusBadge status={job.paymentStatus} />
                              </div>
                              <p className="mt-1 text-sm font-bold text-[#0F172A]">
                                {job.serviceName} — {job.customerName}
                              </p>
                              <p className="text-xs text-slate-500">
                                {job.area} · {job.address}
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-mono text-sm font-bold tabular-nums">
                                {formatPkr(job.quotedPricePkr)}
                              </span>
                              {action ? (
                                <button
                                  type="button"
                                  disabled={!isVerified || busyBookingId === job._id}
                                  onClick={() => handleTransition(job._id, action.nextStatus)}
                                  className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] disabled:opacity-50"
                                >
                                  {busyBookingId === job._id ? 'Updating...' : action.label}
                                </button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === 'jobs' ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  All Assigned Jobs ({bookings.length})
                </h2>
                <div className="mt-4 space-y-3">
                  {bookings.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">No jobs assigned yet.</p>
                  ) : (
                    bookings.map((job) => {
                      const action = NEXT_STEP_LABEL[job.status];
                      return (
                        <div
                          key={job._id}
                          className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#0F766E]">
                                {job.trackingNumber}
                              </span>
                              <StatusBadge status={job.status} />
                              <StatusBadge status={job.paymentStatus} />
                            </div>
                            <p className="mt-1 text-sm font-bold text-[#0F172A]">
                              {job.serviceName} · {job.customerName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {job.area} · {formatDateTime(job.scheduledAt)} ({job.timeSlot})
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold tabular-nums mr-2">
                              {formatPkr(job.quotedPricePkr)}
                            </span>
                            {job.status === 'Requested' ? (
                              <>
                                <button
                                  type="button"
                                  disabled={!isVerified || busyBookingId === job._id}
                                  onClick={() => handleTransition(job._id, 'Accepted')}
                                  className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#134E4A]"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  disabled={!isVerified || busyBookingId === job._id}
                                  onClick={() => setRejectTarget(job)}
                                  className="rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                >
                                  Reject
                                </button>
                              </>
                            ) : action ? (
                              <button
                                type="button"
                                disabled={!isVerified || busyBookingId === job._id}
                                onClick={() => handleTransition(job._id, action.nextStatus)}
                                className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#134E4A]"
                              >
                                {action.label}
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : null}

            {activeTab === 'availability' ? (
              <div className="space-y-6">
                {!providerProfile ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                    Complete your provider profile under Documents &amp; Profile before configuring
                    availability.
                  </div>
                ) : (
                  <>
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#0F172A]">
                            Weekly Karachi Schedule (Asia/Karachi)
                          </h2>
                          <p className="text-xs text-slate-500">
                            Toggle working days and open slots. Customers cannot book disabled slots
                            or already-booked slots.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={savingAvailability}
                          onClick={handleSaveAvailability}
                          className="rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                        >
                          {savingAvailability ? 'Saving Schedule...' : 'Save Availability Schedule'}
                        </button>
                      </div>

                      <div className="space-y-3">
                        {weeklySchedule.map((day) => (
                          <div
                            key={day.dayOfWeek}
                            className="rounded-xl border border-slate-200 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
                          >
                            <div className="flex items-center gap-3 min-w-[140px]">
                              <input
                                type="checkbox"
                                checked={day.enabled}
                                onChange={() => toggleDayEnabled(day.dayOfWeek)}
                                id={`day-${day.dayOfWeek}`}
                                className="h-4 w-4 accent-[#0F766E]"
                              />
                              <label
                                htmlFor={`day-${day.dayOfWeek}`}
                                className="font-display text-sm font-bold text-[#0F172A] cursor-pointer"
                              >
                                {DAY_NAMES[day.dayOfWeek]}
                              </label>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {STANDARD_SLOTS.map((slot) => {
                                const selected = day.slots.includes(slot);
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    disabled={!day.enabled}
                                    onClick={() => toggleDaySlot(day.dayOfWeek, slot)}
                                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                      !day.enabled
                                        ? 'border-slate-100 bg-slate-50 text-slate-400'
                                        : selected
                                        ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    {slot}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Blocked Dates */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        Blocked Dates (Holidays / Leave)
                      </h3>
                      <div className="flex flex-wrap gap-2.5">
                        <input
                          type="date"
                          value={newBlockedDate}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={(e) => setNewBlockedDate(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddBlockedDate}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F766E] bg-white px-4 py-2 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Block Date
                        </button>
                      </div>

                      {blockedDates.length === 0 ? (
                        <p className="text-xs text-slate-500">No blocked dates set.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {blockedDates.map((d) => (
                            <span
                              key={d}
                              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-mono text-xs font-semibold text-rose-800"
                            >
                              {d}
                              <button
                                type="button"
                                onClick={() => handleRemoveBlockedDate(d)}
                                aria-label={`Remove blocked date ${d}`}
                                className="text-rose-600 hover:text-rose-900"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Live 14-Day Calendar Preview */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        Next 14 Days Live Preview
                      </h3>
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {availabilityCalendar.map((day) => (
                          <div
                            key={day.date}
                            className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between font-bold text-[#0F172A]">
                              <span className="font-mono">{day.date}</span>
                              <span className="text-[#0F766E]">{day.availableCount} open</span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Booked:{' '}
                              {day.slots.filter((s) => s.status === 'booked').length} · Off:{' '}
                              {day.slots.filter((s) => s.status === 'unavailable').length}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {activeTab === 'reviews' ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Verified Customer Rating Summary
                    </p>
                    <div className="mt-2">
                      <StarRatingDisplay
                        ratingAvg={reviewsData.summary.ratingAvg}
                        reviewCount={reviewsData.summary.reviewCount}
                        size="md"
                      />
                    </div>
                  </div>
                  {isVerified ? <VerifiedBadge /> : null}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Customer Reviews ({reviewsData.reviews.length})
                  </h2>
                  {reviewsData.reviews.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No customer reviews yet. Reviews appear here after customers rate completed
                      bookings.
                    </p>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {reviewsData.reviews.map((rev) => (
                        <div
                          key={rev._id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#0F172A]">
                              {rev.customerName}
                            </span>
                            <StarRatingDisplay ratingAvg={rev.rating} reviewCount={1} />
                          </div>
                          {rev.comment ? (
                            <p className="text-xs leading-relaxed text-slate-700">{rev.comment}</p>
                          ) : (
                            <p className="text-xs text-slate-400">No written feedback.</p>
                          )}
                          <p className="font-mono text-[11px] text-slate-500">
                            {rev.serviceName} · #{rev.trackingNumber} · {formatShortDate(rev.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {activeTab === 'earnings' ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Simulated Provider Earnings (Settled Wallet Payments)
                    </p>
                    <p className="mt-1 font-mono text-3xl font-extrabold text-[#0F766E] tabular-nums">
                      {formatPkr(earnings.totalEarningsPkr)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Calculated from {earnings.paidJobsCount} paid booking record
                      {earnings.paidJobsCount === 1 ? '' : 's'}.
                    </p>
                  </div>
                  <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    Paid Job Receipts
                  </h3>
                  <div className="mt-4 overflow-x-auto">
                    {earnings.payments.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        No settled job payments recorded yet.
                      </p>
                    ) : (
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                          <tr>
                            <th className="py-2 pr-4">Receipt</th>
                            <th className="py-2 pr-4">Tracking</th>
                            <th className="py-2 pr-4">Method</th>
                            <th className="py-2 pr-4">Paid At</th>
                            <th className="py-2 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {earnings.payments.map((p) => (
                            <tr key={p._id}>
                              <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0F172A]">
                                {p.receiptNumber}
                              </td>
                              <td className="py-3 pr-4 font-mono text-xs text-[#0F766E]">
                                {p.trackingNumber}
                              </td>
                              <td className="py-3 pr-4 text-xs text-slate-600">{p.method}</td>
                              <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                                {formatDateTime(p.paidAt)}
                              </td>
                              <td className="py-3 text-right font-mono text-xs font-bold text-emerald-700 tabular-nums">
                                {formatPkr(p.amountPkr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === 'documents' ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleApplicationSubmit}
                  className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-5 w-5 text-[#0F766E]" />
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">
                        Provider Onboarding &amp; Document Upload
                      </h2>
                    </div>
                    {isVerified ? <VerifiedBadge compact /> : null}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Service Offered
                      </label>
                      <select
                        value={appServiceId}
                        onChange={(e) => setAppServiceId(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                      >
                        {services.map((s) => (
                          <option key={s.serviceId} value={s.serviceId}>
                            {s.serviceName} ({s.category})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="60"
                        value={appExp}
                        onChange={(e) => setAppExp(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Contact Phone
                      </label>
                      <input
                        type="text"
                        value={appPhone}
                        onChange={(e) => setAppPhone(e.target.value)}
                        placeholder="0300-1234567"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Document Type
                      </label>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="CNIC">CNIC Identity</option>
                        <option value="Qualification">Qualification / PMDC / Diploma</option>
                        <option value="Certificate">Trade Certificate</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Karachi Areas Served
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {areas.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => toggleArea(a)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                            appAreas.includes(a)
                              ? 'border-[#0F766E] bg-[#0F766E] text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Short Professional Bio
                    </label>
                    <textarea
                      rows={2}
                      value={appBio}
                      onChange={(e) => setAppBio(e.target.value)}
                      placeholder="Describe your tools, specialties, and certifications..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Upload Identity / Qualification Document (PDF, PNG, JPG, WEBP · Max 5MB)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      className="block w-full rounded-xl border border-slate-300 bg-slate-50 p-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0F766E] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingApp}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" />
                    {submittingApp
                      ? 'Submitting...'
                      : providerProfile?.verificationStatus === 'Rejected'
                      ? 'Resubmit Application & Document'
                      : 'Save Application & Upload Document'}
                  </button>
                </form>

                {/* Protected Documents List */}
                <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    Uploaded Protected Documents ({providerProfile?.documents?.length || 0})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Accessible strictly to you and authorized Sahulat Admins.
                  </p>

                  <div className="space-y-2.5">
                    {(providerProfile?.documents || []).length === 0 ? (
                      <p className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-500">
                        No documents uploaded yet.
                      </p>
                    ) : (
                      providerProfile.documents.map((doc) => (
                        <div
                          key={doc.docId}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="h-4 w-4 shrink-0 text-[#0F766E]" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#0F172A]">
                                {doc.originalName}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {doc.docType} · {(doc.sizeBytes / 1024).toFixed(1)} KB
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenProtectedDoc(doc)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0F766E] hover:bg-teal-50 shrink-0"
                          >
                            View
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}

        <ConfirmModal
          open={Boolean(rejectTarget)}
          title="Reject Job Request"
          description={`Provide a reason for rejecting booking ${rejectTarget?.trackingNumber || ''}.`}
          confirmLabel="Reject Job"
          confirmVariant="danger"
          requireReason
          reasonLabel="Rejection Reason"
          reasonPlaceholder="e.g. Unavailable in that time slot"
          loading={rejecting}
          onCancel={() => setRejectTarget(null)}
          onConfirm={handleRejectConfirm}
        />

        {previewDoc ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-[#0F172A]">
                  {previewDoc.originalName} ({previewDoc.docType})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewDoc.blobUrl);
                    setPreviewDoc(null);
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              {previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  title={previewDoc.originalName}
                  src={previewDoc.blobUrl}
                  className="h-96 w-full rounded-xl border border-slate-200"
                />
              ) : (
                <img
                  src={previewDoc.blobUrl}
                  alt={previewDoc.originalName}
                  className="max-h-96 mx-auto rounded-xl border border-slate-200 object-contain"
                />
              )}
            </div>
          </div>
        ) : null}
      </div>
    </SidebarLayout>
  );
}
