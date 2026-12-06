import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { CalendarClock, ChevronRight, MapPin, Receipt, Search } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useSocket } from '../context/SocketContext.jsx';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { formatPkr, formatShortDate, prefersReducedMotion } from '../utils/formatters.js';

const STATUS_TABS = ['All', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];

export function MyBookingsPage() {
  const navigate = useNavigate();
  const { lastBookingEvent, realtimeMode, realtimeTick } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const listRef = useRef(null);

  const fetchBookings = useCallback(
    async ({ showLoader = false } = {}) => {
      if (showLoader) setLoading(true);
      try {
        const res = await api.get('/bookings', {
          params: {
            status: statusFilter !== 'All' ? statusFilter : undefined,
            search: search || undefined,
          },
        });
        setBookings(res.data.bookings || []);
        setError('');
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, search]
  );

  useEffect(() => {
    fetchBookings({ showLoader: true });
  }, [fetchBookings]);

  useEffect(() => {
    if (lastBookingEvent?.receivedAt || (realtimeMode === 'polling' && realtimeTick > 0)) {
      fetchBookings({ showLoader: false });
    }
  }, [lastBookingEvent?.receivedAt, realtimeMode, realtimeTick, fetchBookings]);

  useEffect(() => {
    if (loading || bookings.length === 0 || prefersReducedMotion() || !listRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.booking-row-anim', {
        y: 10,
        opacity: 0,
        duration: 0.25,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, listRef);
    return () => ctx.revert();
  }, [loading, statusFilter]);

  return (
    <CustomerLayout>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">My Bookings</h1>
            <p className="text-sm text-slate-500">
              Track live arrival updates, immutable status logs, and wallet receipts.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SH-2026-0001 or service..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'border-[#0F766E] bg-[#0F766E] text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : loading ? (
          <SkeletonRows rows={4} />
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-display text-base font-bold text-[#0F172A]">No bookings found</p>
            <p className="mt-1 text-sm text-slate-500">
              Explore home &amp; health services to create your first booking.
            </p>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="mt-4 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A]"
            >
              Browse Services
            </button>
          </div>
        ) : (
          <div ref={listRef} className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b._id}
                className="booking-row-anim flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#0F766E]">
                      {b.trackingNumber}
                    </span>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">
                    {b.serviceName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span>Provider: {b.providerName}</span>
                      {b.providerIsVerified ? <VerifiedBadge compact /> : null}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {b.area}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5" />
                      {formatShortDate(b.scheduledAt)} · {b.timeSlot}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] text-slate-500">Quoted Price</p>
                    <p className="font-mono text-base font-bold text-[#0F172A] tabular-nums">
                      {formatPkr(b.quotedPricePkr)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {b.paymentStatus === 'Paid' ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/receipts/${b._id}`)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                      >
                        <Receipt className="h-3.5 w-3.5 text-[#0F766E]" />
                        Receipt
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => navigate(`/bookings/${b._id}`)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#134E4A]"
                    >
                      Track
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}
