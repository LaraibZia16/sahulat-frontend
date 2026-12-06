import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarCheck2,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  LayoutDashboard,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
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
  prefersReducedMotion,
  STATUS_COLORS,
} from '../utils/formatters.js';

const CHART_PALETTE = ['#0F766E', '#F59E0B', '#0284C7', '#16A34A', '#6366F1', '#DC2626', '#64748B'];

export function AdminDashboardPage() {
  const { lastBookingEvent, realtimeMode, realtimeTick, syncNow } = useSocket();
  const { showToast } = useToast();
  const kpiGridRef = useRef(null);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [includeHistorical, setIncludeHistorical] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // Providers tab state
  const [providersData, setProvidersData] = useState({ items: [], total: 0, page: 1 });
  const [provStatusFilter, setProvStatusFilter] = useState('All');
  const [provSearch, setProvSearch] = useState('');
  const [provPage, setProvPage] = useState(1);

  // Bookings tab state
  const [bookingsData, setBookingsData] = useState({ items: [], total: 0, page: 1 });
  const [bookStatusFilter, setBookStatusFilter] = useState('All');
  const [bookSearch, setBookSearch] = useState('');
  const [bookPage, setBookPage] = useState(1);

  // Payments & Users tabs
  const [paymentsData, setPaymentsData] = useState({ items: [], total: 0, page: 1 });
  const [usersData, setUsersData] = useState({ items: [], total: 0, page: 1 });
  const [userSearch, setUserSearch] = useState('');

  // Reports tab state
  const [reportType, setReportType] = useState('bookings');
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportCategory, setReportCategory] = useState('All');
  const [reportArea, setReportArea] = useState('All');
  const [reportStatus, setReportStatus] = useState('All');
  const [reportIncludeHist, setReportIncludeHist] = useState(true);
  const [exportingFormat, setExportingFormat] = useState('');
  const [metaOptions, setMetaOptions] = useState({ categories: [], areas: [] });

  // Modals
  const [rejectModalProv, setRejectModalProv] = useState(null);
  const [adminCancelBooking, setAdminCancelBooking] = useState(null);
  const [historyBooking, setHistoryBooking] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadAnalytics = useCallback(
    async ({ showLoader = false } = {}) => {
      if (showLoader) setLoadingAnalytics(true);
      try {
        const { data } = await api.get('/admin/analytics', {
          params: { includeHistorical: includeHistorical ? 'true' : 'false' },
        });
        setAnalytics(data);
      } catch (err) {
        showToast({
          title: 'Failed to load analytics',
          message: extractErrorMessage(err),
          variant: 'error',
        });
      } finally {
        setLoadingAnalytics(false);
      }
    },
    [includeHistorical, showToast]
  );

  const loadProviders = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/providers', {
        params: {
          status: provStatusFilter !== 'All' ? provStatusFilter : undefined,
          search: provSearch || undefined,
          page: provPage,
          limit: 12,
        },
      });
      setProvidersData(data);
    } catch (err) {
      showToast({
        title: 'Failed to load providers',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    }
  }, [provStatusFilter, provSearch, provPage, showToast]);

  const loadBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/bookings', {
        params: {
          status: bookStatusFilter !== 'All' ? bookStatusFilter : undefined,
          search: bookSearch || undefined,
          page: bookPage,
          limit: 12,
        },
      });
      setBookingsData(data);
    } catch (err) {
      showToast({
        title: 'Failed to load bookings',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    }
  }, [bookStatusFilter, bookSearch, bookPage, showToast]);

  const loadPayments = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/payments', { params: { page: 1, limit: 20 } });
      setPaymentsData(data);
    } catch (err) {
      showToast({
        title: 'Failed to load payments',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    }
  }, [showToast]);

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users', {
        params: { search: userSearch || undefined, page: 1, limit: 25 },
      });
      setUsersData(data);
    } catch (err) {
      showToast({
        title: 'Failed to load users',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    }
  }, [userSearch, showToast]);

  useEffect(() => {
    loadAnalytics({ showLoader: !analytics });
  }, [loadAnalytics]);

  useEffect(() => {
    api
      .get('/services/meta')
      .then((res) =>
        setMetaOptions({
          categories: res.data?.categories || [],
          areas: res.data?.areas || [],
        })
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (lastBookingEvent?.receivedAt || (realtimeMode === 'polling' && realtimeTick > 0)) {
      loadAnalytics({ showLoader: false });
      if (activeTab === 'providers') loadProviders();
      else if (activeTab === 'bookings') loadBookings();
      else if (activeTab === 'payments') loadPayments();
      else if (activeTab === 'users') loadUsers();
    }
  }, [
    lastBookingEvent?.receivedAt,
    realtimeMode,
    realtimeTick,
    activeTab,
    loadAnalytics,
    loadProviders,
    loadBookings,
    loadPayments,
    loadUsers,
  ]);

  useEffect(() => {
    if (activeTab === 'providers') loadProviders();
    else if (activeTab === 'bookings') loadBookings();
    else if (activeTab === 'payments') loadPayments();
    else if (activeTab === 'users') loadUsers();
  }, [activeTab, loadProviders, loadBookings, loadPayments, loadUsers]);

  useEffect(() => {
    if (
      loadingAnalytics ||
      activeTab !== 'dashboard' ||
      prefersReducedMotion() ||
      !kpiGridRef.current
    ) {
      return;
    }
    const ctx = gsap.context(() => {
      gsap.from('.admin-kpi-card', {
        y: 12,
        opacity: 0,
        duration: 0.3,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, kpiGridRef);
    return () => ctx.revert();
  }, [loadingAnalytics, activeTab]);

  const handleVerifyProvider = async (profileId) => {
    setActionBusy(true);
    try {
      await api.patch(`/providers/${profileId}/review`, { decision: 'Verified' });
      showToast({
        title: 'Provider Verified',
        message: 'Provider notified and can now accept bookings.',
        variant: 'success',
      });
      await Promise.all([loadProviders(), loadAnalytics({ showLoader: false }), syncNow()]);
    } catch (err) {
      showToast({
        title: 'Verification failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectProviderConfirm = async (reason) => {
    if (!rejectModalProv) return;
    setActionBusy(true);
    try {
      await api.patch(`/providers/${rejectModalProv._id}/review`, {
        decision: 'Rejected',
        rejectionReason: reason,
      });
      setRejectModalProv(null);
      showToast({
        title: 'Provider Application Rejected',
        message: 'Provider notified with rejection reason.',
        variant: 'info',
      });
      await Promise.all([loadProviders(), loadAnalytics({ showLoader: false }), syncNow()]);
    } catch (err) {
      showToast({ title: 'Rejection failed', message: extractErrorMessage(err), variant: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdminCancelConfirm = async (reason) => {
    if (!adminCancelBooking) return;
    setActionBusy(true);
    try {
      await api.patch(`/bookings/${adminCancelBooking._id}/status`, {
        status: 'Cancelled',
        reason,
      });
      setAdminCancelBooking(null);
      showToast({
        title: 'Booking Cancelled by Admin',
        message: 'Audit entry appended to immutable statusHistory.',
        variant: 'info',
      });
      await Promise.all([loadBookings(), loadAnalytics({ showLoader: false }), syncNow()]);
    } catch (err) {
      showToast({ title: 'Override failed', message: extractErrorMessage(err), variant: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleViewProviderDoc = async (profileId, doc) => {
    try {
      const response = await api.get(`/providers/${profileId}/documents/${doc.docId}`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(response.data);
      setPreviewDoc({ ...doc, blobUrl });
    } catch (err) {
      showToast({
        title: 'Document access failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const handleDownloadReport = async (format) => {
    setExportingFormat(format);
    try {
      const response = await api.get('/admin/reports/export', {
        params: {
          type: reportType,
          format,
          startDate: reportStartDate || undefined,
          endDate: reportEndDate || undefined,
          category: reportCategory !== 'All' ? reportCategory : undefined,
          area: reportArea !== 'All' ? reportArea : undefined,
          status: reportStatus !== 'All' ? reportStatus : undefined,
          includeHistorical: reportIncludeHist ? 'true' : 'false',
        },
        responseType: 'blob',
      });

      const disposition = response.headers?.['content-disposition'] || '';
      const match = /filename="([^"]+)"/i.exec(disposition);
      const filename =
        match?.[1] || `sahulat-${reportType}-report-${new Date().toISOString().slice(0, 10)}.${format}`;

      const blobUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);

      showToast({
        title: `${format.toUpperCase()} Report Ready`,
        message: `Downloaded ${filename}`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Export Failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setExportingFormat('');
    }
  };

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      key: 'providers',
      label: 'Providers',
      icon: ShieldCheck,
      badge: analytics?.summary?.pendingProvidersCount || 0,
    },
    { key: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
    { key: 'payments', label: 'Payments', icon: CreditCard },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'reports', label: 'CSV & PDF Reports', icon: FileSpreadsheet },
  ];

  const completedCount =
    analytics?.bookingsByStatus?.find((s) => s.name === 'Completed')?.count || 0;
  const activeCount = (analytics?.bookingsByStatus || [])
    .filter((s) => ['Requested', 'Accepted', 'On the way', 'In Progress', 'Pending'].includes(s.name))
    .reduce((sum, s) => sum + s.count, 0);

  return (
    <SidebarLayout
      title="Admin Marketplace Dashboard"
      breadcrumb="Sahulat Admin · Real Database Aggregations"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div className="space-y-6">
        {activeTab === 'dashboard' ? (
          loadingAnalytics || !analytics ? (
            <SkeletonRows rows={5} />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Live bookings:{' '}
                  <strong className="font-mono">{analytics.summary.liveBookingsCount}</strong> ·
                  Historical CSV pack:{' '}
                  <strong className="font-mono">{analytics.summary.historicalBookingsCount}</strong>
                </p>
                <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setIncludeHistorical(true)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      includeHistorical ? 'bg-[#0F766E] text-white' : 'text-slate-600'
                    }`}
                  >
                    Live + Data Pack
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeHistorical(false)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      !includeHistorical ? 'bg-[#0F766E] text-white' : 'text-slate-600'
                    }`}
                  >
                    Live Only
                  </button>
                </div>
              </div>

              {/* KPI Grid */}
              <div ref={kpiGridRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="admin-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">Total Bookings</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F172A] tabular-nums">
                    {analytics.summary.totalBookings.toLocaleString('en-PK')}
                  </p>
                </div>
                <div className="admin-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">Completed</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
                    {completedCount.toLocaleString('en-PK')}
                  </p>
                </div>
                <div className="admin-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">Active / In-Flight</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F766E] tabular-nums">
                    {activeCount.toLocaleString('en-PK')}
                  </p>
                </div>
                <div className="admin-kpi-card rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">Simulated Revenue</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F172A] tabular-nums">
                    {formatPkr(analytics.summary.simulatedRevenuePkr)}
                  </p>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Bookings by Status
                  </h2>
                  <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.bookingsByStatus}
                            dataKey="count"
                            nameKey="name"
                            innerRadius={52}
                            outerRadius={82}
                            paddingAngle={2}
                            isAnimationActive={false}
                          >
                            {analytics.bookingsByStatus.map((entry, idx) => (
                              <Cell
                                key={entry.name}
                                fill={
                                  STATUS_COLORS[entry.name]?.chart ||
                                  CHART_PALETTE[idx % CHART_PALETTE.length]
                                }
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2 text-xs">
                      {analytics.bookingsByStatus.map((item, idx) => (
                        <div key={item.name} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-slate-700">
                            <span
                              className="h-2.5 w-2.5 rounded-sm"
                              style={{
                                backgroundColor:
                                  STATUS_COLORS[item.name]?.chart ||
                                  CHART_PALETTE[idx % CHART_PALETTE.length],
                              }}
                            />
                            {item.name}
                          </span>
                          <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                            {item.count.toLocaleString('en-PK')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Bookings by Category
                  </h2>
                  <div className="mt-4 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.bookingsByCategory}
                        layout="vertical"
                        margin={{ left: 20 }}
                      >
                        <XAxis type="number" hide />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={110}
                          tick={{ fontSize: 12, fill: '#334155' }}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          fill="#0F766E"
                          radius={[0, 6, 6, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Area Breakdown */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Bookings Across Karachi Areas
                </h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.bookingsByArea}>
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        fill="#F59E0B"
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )
        ) : null}

        {activeTab === 'providers' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Provider Verification &amp; Directory ({providersData.total})
                </h2>
                <p className="text-xs text-slate-500">
                  Review uploaded documents and verify or reject provider applications.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={provSearch}
                    onChange={(e) => {
                      setProvSearch(e.target.value);
                      setProvPage(1);
                    }}
                    placeholder="Search provider or service..."
                    className="rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <select
                  value={provStatusFilter}
                  onChange={(e) => {
                    setProvStatusFilter(e.target.value);
                    setProvPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Verified">Verified</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Provider</th>
                    <th className="py-2.5 pr-4">Service</th>
                    <th className="py-2.5 pr-4">Areas</th>
                    <th className="py-2.5 pr-4">Documents</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {providersData.items.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-[#0F172A]">{p.providerName}</p>
                          {p.verificationStatus === 'Verified' ? <VerifiedBadge compact /> : null}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{p.yearsExperience} yrs exp</span>
                          <StarRatingDisplay ratingAvg={p.ratingAvg} reviewCount={p.reviewCount} />
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <p className="font-semibold text-[#0F172A]">{p.serviceName}</p>
                        <p className="text-slate-500">{p.category}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 max-w-[180px] truncate">
                        {(p.areasServed || []).join(', ')}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {(p.documents || []).length === 0 ? (
                          <span className="text-slate-400">None</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {p.documents.map((doc) => (
                              <button
                                key={doc.docId}
                                type="button"
                                onClick={() => handleViewProviderDoc(p._id, doc)}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] hover:bg-teal-50"
                              >
                                <FileText className="h-3 w-3" />
                                {doc.docType}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={p.verificationStatus} />
                      </td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        {p.verificationStatus !== 'Verified' ? (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleVerifyProvider(p._id)}
                            className="rounded-lg bg-[#0F766E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#134E4A]"
                          >
                            Verify
                          </button>
                        ) : null}
                        {p.verificationStatus !== 'Rejected' ? (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => setRejectModalProv(p)}
                            className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Reject
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
              <span>Page {providersData.page}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={provPage <= 1}
                  onClick={() => setProvPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={provPage * 12 >= providersData.total}
                  onClick={() => setProvPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'bookings' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Live Marketplace Bookings ({bookingsData.total})
                </h2>
                <p className="text-xs text-slate-500">
                  Inspect immutable status history or perform audit-logged cancellations.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={bookSearch}
                  onChange={(e) => {
                    setBookSearch(e.target.value);
                    setBookPage(1);
                  }}
                  placeholder="Search SH-2026-... or customer"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
                <select
                  value={bookStatusFilter}
                  onChange={(e) => {
                    setBookStatusFilter(e.target.value);
                    setBookPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="All">All Statuses</option>
                  <option value="Requested">Requested</option>
                  <option value="Accepted">Accepted</option>
                  <option value="On the way">On the way</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Tracking</th>
                    <th className="py-2.5 pr-4">Service &amp; Area</th>
                    <th className="py-2.5 pr-4">Customer / Provider</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4 text-right">Amount</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookingsData.items.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-4 font-mono text-xs font-bold text-[#0F766E]">
                        {b.trackingNumber}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <p className="font-semibold text-[#0F172A]">{b.serviceName}</p>
                        <p className="text-slate-500">{b.area}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <p className="font-semibold text-[#0F172A]">{b.customerName}</p>
                        <p className="text-slate-500">Provider: {b.providerName}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={b.status} />
                          <StatusBadge status={b.paymentStatus} />
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs font-bold tabular-nums">
                        {formatPkr(b.quotedPricePkr)}
                      </td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setHistoryBooking(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <History className="h-3 w-3" />
                          History
                        </button>
                        {!['Completed', 'Cancelled'].includes(b.status) ? (
                          <button
                            type="button"
                            onClick={() => setAdminCancelBooking(b)}
                            className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Cancel
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {activeTab === 'payments' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Simulated Wallet Payment Ledger ({paymentsData.total})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Receipt</th>
                    <th className="py-2.5 pr-4">Booking</th>
                    <th className="py-2.5 pr-4">Method</th>
                    <th className="py-2.5 pr-4">Idempotency Key</th>
                    <th className="py-2.5 pr-4">Paid At</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentsData.items.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0F172A]">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#0F766E]">
                        {p.trackingNumber}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">{p.method}</td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-slate-400 max-w-[160px] truncate">
                        {p.idempotencyKey}
                      </td>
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
            </div>
          </div>
        ) : null}

        {activeTab === 'users' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Registered Accounts ({usersData.total})
              </h2>
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user name or email..."
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Area</th>
                    <th className="py-2.5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersData.items.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 pr-4 font-semibold text-[#0F172A]">{u.fullName}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">{u.email}</td>
                      <td className="py-3 pr-4 text-xs font-semibold text-[#0F766E]">{u.role}</td>
                      <td className="py-3 pr-4 text-xs text-slate-600">{u.area || 'Karachi'}</td>
                      <td className="py-3 font-mono text-xs text-slate-500">
                        {formatDateTime(u.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {activeTab === 'reports' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Export Operational CSV &amp; PDF Reports
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Every export strictly separates Live Platform transactions from the Historical CSV
                dataset so figures remain clear and auditable.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Report Dataset
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="bookings">Bookings Report</option>
                  <option value="payments">Payments &amp; Revenue Report</option>
                  <option value="providers">Providers &amp; Ratings Directory</option>
                  <option value="summary">Status Summary Report</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Start Date (Optional)
                </label>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  End Date (Optional)
                </label>
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="All">All Categories</option>
                  {metaOptions.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Karachi Area
                </label>
                <select
                  value={reportArea}
                  onChange={(e) => setReportArea(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="All">All Areas</option>
                  {metaOptions.areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={reportStatus}
                  onChange={(e) => setReportStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="All">All Statuses</option>
                  <option value="Requested">Requested</option>
                  <option value="Accepted">Accepted</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Verified">Verified (Providers)</option>
                  <option value="Pending">Pending (Providers)</option>
                  <option value="Paid">Paid (Payments)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reportIncludeHist}
                  onChange={(e) => setReportIncludeHist(e.target.checked)}
                  className="h-4 w-4 accent-[#0F766E]"
                />
                <span>Include Historical CSV Dataset (clearly tagged separately from Live data)</span>
              </label>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={Boolean(exportingFormat)}
                  onClick={() => handleDownloadReport('csv')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#0F766E] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-50 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {exportingFormat === 'csv' ? 'Generating CSV...' : 'Download CSV Report'}
                </button>

                <button
                  type="button"
                  disabled={Boolean(exportingFormat)}
                  onClick={() => handleDownloadReport('pdf')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                >
                  <FileText className="h-4 w-4" />
                  {exportingFormat === 'pdf' ? 'Generating PDF...' : 'Download Branded PDF'}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <ConfirmModal
          open={Boolean(rejectModalProv)}
          title="Reject Provider Application"
          description={`Enter a clear rejection reason for ${rejectModalProv?.providerName || ''}.`}
          confirmLabel="Reject Provider"
          confirmVariant="danger"
          requireReason
          reasonLabel="Rejection Reason"
          reasonPlaceholder="e.g. CNIC copy blurred, please re-upload clear scan"
          loading={actionBusy}
          onCancel={() => setRejectModalProv(null)}
          onConfirm={handleRejectProviderConfirm}
        />

        <ConfirmModal
          open={Boolean(adminCancelBooking)}
          title="Admin Booking Cancellation"
          description={`Audit reason is mandatory to cancel ${adminCancelBooking?.trackingNumber || ''}.`}
          confirmLabel="Confirm Override"
          confirmVariant="danger"
          requireReason
          reasonLabel="Admin Audit Reason"
          reasonPlaceholder="e.g. Customer support escalation"
          loading={actionBusy}
          onCancel={() => setAdminCancelBooking(null)}
          onConfirm={handleAdminCancelConfirm}
        />

        {historyBooking ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Immutable History · {historyBooking.trackingNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryBooking(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto space-y-2.5">
                {(historyBooking.statusHistory || []).map((entry, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex justify-between font-bold text-[#0F172A]">
                      <span>
                        {entry.previousStatus ? `${entry.previousStatus} → ` : ''}
                        {entry.newStatus}
                      </span>
                      <span>{entry.actorRole}</span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      {formatDateTime(entry.timestamp)}
                    </p>
                    {entry.reason ? (
                      <p className="mt-1 text-slate-600">Reason: {entry.reason}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {previewDoc ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-[#0F172A]">
                  Protected Document · {previewDoc.originalName}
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
