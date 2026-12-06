import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  History,
  MapPin,
  MessageSquarePlus,
  Receipt,
  XCircle,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { InteractiveStarRating, StarRatingDisplay } from '../components/StarRating.jsx';
import {
  BOOKING_LIFECYCLE_STEPS,
  createIdempotencyKey,
  formatDateTime,
  formatPkr,
  formatShortDate,
  prefersReducedMotion,
} from '../utils/formatters.js';

export function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, walletBalancePkr, refreshMe } = useAuth();
  const {
    joinBookingRoom,
    leaveBookingRoom,
    lastBookingEvent,
    realtimeMode,
    realtimeTick,
    syncNow,
  } = useSocket();
  const { showToast } = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);
  // Idempotency key pinned per booking payment attempt so network retries cannot double charge
  const [paymentIdemKey, setPaymentIdemKey] = useState(() => createIdempotencyKey(`bk-${id}`));

  // Review state
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const timelineRef = useRef(null);

  const loadBooking = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadBooking();
  }, [loadBooking]);

  useEffect(() => {
    joinBookingRoom(id);
    return () => leaveBookingRoom(id);
  }, [id, joinBookingRoom, leaveBookingRoom]);

  useEffect(() => {
    if (lastBookingEvent && String(lastBookingEvent.bookingId) === String(id)) {
      loadBooking();
    }
  }, [lastBookingEvent, id, loadBooking]);

  useEffect(() => {
    if (realtimeMode === 'polling' && realtimeTick > 0) {
      loadBooking();
    }
  }, [realtimeMode, realtimeTick, loadBooking]);

  useEffect(() => {
    if (!booking || prefersReducedMotion() || !timelineRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.timeline-step-item', {
        x: -10,
        opacity: 0,
        duration: 0.3,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, timelineRef);
    return () => ctx.revert();
  }, [booking?.status]);

  const handlePayNow = async () => {
    if (paying) return;
    setPaying(true);
    try {
      const { data } = await api.post(
        `/wallet/pay/${id}`,
        {},
        { headers: { 'Idempotency-Key': paymentIdemKey } }
      );
      setBooking((prev) => ({ ...(prev || {}), ...data.booking }));
      await Promise.all([refreshMe(), loadBooking(), syncNow()]);
      showToast({
        title: data.idempotentReplay ? 'Payment Already Confirmed' : 'Payment Successful',
        message: `Receipt ${data.payment.receiptNumber} issued for ${data.booking.trackingNumber}.`,
        variant: 'success',
      });
      setPaymentIdemKey(createIdempotencyKey(`bk-${id}`));
    } catch (err) {
      showToast({
        title: 'Payment Failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setPaying(false);
    }
  };

  const handleConfirmCancel = async (reason) => {
    setCancelling(true);
    try {
      const { data } = await api.patch(`/bookings/${id}/status`, {
        status: 'Cancelled',
        reason,
      });
      setCancelModalOpen(false);
      await Promise.all([refreshMe(), loadBooking(), syncNow()]);
      const refundMsg =
        data.transition?.refundAmountPkr > 0
          ? ` ${formatPkr(data.transition.refundAmountPkr)} refunded to Sahulat Wallet.`
          : '';
      showToast({
        title: `Booking ${data.booking.trackingNumber} Cancelled`,
        message:
          (data.transition?.cancellationFeePkr > 0
            ? `Late cancellation fee noted: ${formatPkr(data.transition.cancellationFeePkr)}.`
            : 'Cancelled free of charge per Sahulat policy.') + refundMsg,
        variant: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Cancellation Failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!booking || submittingReview) return;
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        bookingId: booking._id,
        rating: ratingInput,
        comment: commentInput.trim(),
      });
      showToast({
        title: 'Review Submitted',
        message: 'Thank you for rating your Sahulat service experience.',
        variant: 'success',
      });
      setCommentInput('');
      await loadBooking();
    } catch (err) {
      showToast({
        title: 'Could Not Submit Review',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const historyMap = new Map();
  if (booking?.statusHistory) {
    for (const h of booking.statusHistory) {
      historyMap.set(h.newStatus, h);
    }
  }

  const currentIdx = booking ? BOOKING_LIFECYCLE_STEPS.indexOf(booking.status) : -1;
  const canCustomerCancel = booking && ['Requested', 'Accepted'].includes(booking.status);
  const canPayWithWallet =
    booking && booking.status !== 'Cancelled' && booking.paymentStatus === 'Unpaid';
  const canCustomerReview =
    booking &&
    booking.status === 'Completed' &&
    !booking.review &&
    user?.role === 'Customer';

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <button
          type="button"
          onClick={() => navigate('/bookings')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F766E]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Bookings
        </button>

        {loading ? (
          <SkeletonRows rows={5} />
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : booking ? (
          <>
            {/* Summary Header Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-[#0F766E]">
                      Booking #{booking.trackingNumber}
                    </span>
                    <StatusBadge status={booking.status} />
                    <StatusBadge status={booking.paymentStatus} />
                  </div>
                  <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">
                    {booking.serviceName}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                    <span>
                      Provider: <strong className="text-[#0F172A]">{booking.providerName}</strong>
                    </span>
                    {booking.providerIsVerified || booking.providerVerified ? (
                      <VerifiedBadge compact />
                    ) : null}
                    <span>· {booking.category}</span>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">Confirmed Price</p>
                  <p className="font-mono text-2xl font-extrabold text-[#0F172A] tabular-nums">
                    {formatPkr(booking.quotedPricePkr)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Wallet balance:{' '}
                    <span className="font-mono font-semibold">{formatPkr(walletBalancePkr)}</span>
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 text-xs text-slate-600">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                  <span>
                    <strong className="block text-[#0F172A]">{booking.area}</strong>
                    {booking.address}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                  <span>
                    <strong className="block text-[#0F172A]">Scheduled Slot</strong>
                    {booking.slotDateKey || formatDateTime(booking.scheduledAt).split(',')[0]} ·{' '}
                    {booking.timeSlot}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                  <span>
                    <strong className="block text-[#0F172A]">Notes</strong>
                    {booking.notes || 'No extra notes provided.'}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                {canPayWithWallet ? (
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handlePayNow}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                  >
                    <CreditCard className="h-4 w-4" />
                    {paying
                      ? 'Processing Wallet Payment...'
                      : `Pay ${formatPkr(booking.quotedPricePkr)} with Sahulat Wallet`}
                  </button>
                ) : null}

                {booking.paymentStatus === 'Paid' ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/receipts/${booking._id}`)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A]"
                  >
                    <Receipt className="h-4 w-4" />
                    View Payment Receipt &amp; QR
                  </button>
                ) : null}

                {canPayWithWallet && walletBalancePkr < booking.quotedPricePkr ? (
                  <button
                    type="button"
                    onClick={() => navigate('/wallet')}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    Top Up Sahulat Wallet
                  </button>
                ) : null}

                {canCustomerCancel ? (
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(true)}
                    className="ml-auto rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Cancel Booking
                  </button>
                ) : null}
              </div>
            </div>

            {/* Customer Review & Rating Card (Post-Completion) */}
            {booking.status === 'Completed' ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquarePlus className="h-5 w-5 text-[#0F766E]" />
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Service Review &amp; Provider Rating
                  </h2>
                </div>

                {booking.review ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StarRatingDisplay ratingAvg={booking.review.rating} reviewCount={1} size="md" />
                      <span className="font-mono text-xs text-slate-500">
                        Submitted {formatShortDate(booking.review.createdAt)}
                      </span>
                    </div>
                    {booking.review.comment ? (
                      <p className="text-sm text-slate-700">{booking.review.comment}</p>
                    ) : (
                      <p className="text-xs text-slate-500">Rating submitted without written feedback.</p>
                    )}
                  </div>
                ) : canCustomerReview ? (
                  <form onSubmit={handleSubmitReview} className="space-y-4">
                    <p className="text-xs text-slate-600">
                      How was your visit from <strong>{booking.providerName}</strong>? Your rating
                      updates their real marketplace score immediately.
                    </p>
                    <div className="flex items-center gap-3">
                      <InteractiveStarRating
                        value={ratingInput}
                        onChange={setRatingInput}
                        disabled={submittingReview}
                      />
                      <span className="font-mono text-sm font-bold text-[#0F172A]">
                        {ratingInput} / 5
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={800}
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Optional feedback on punctuality, quality of work, and behavior..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                    >
                      {submittingReview ? 'Submitting Review...' : 'Submit Verified Review'}
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-slate-500">
                    Booking completed. No customer review has been submitted yet.
                  </p>
                )}
              </div>
            ) : null}

            {/* Live Booking Tracking Timeline & Immutable History */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div
                ref={timelineRef}
                className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6"
              >
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Booking Tracking Timeline
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Real-time progression enforced on backend state machine.
                </p>

                <div className="mt-5 space-y-0">
                  {BOOKING_LIFECYCLE_STEPS.map((step, index) => {
                    const entry = historyMap.get(step);
                    const reached =
                      Boolean(entry) || (currentIdx >= index && booking.status !== 'Cancelled');
                    const isCurrent = booking.status === step;
                    const isLast =
                      index === BOOKING_LIFECYCLE_STEPS.length - 1 &&
                      booking.status !== 'Cancelled';

                    return (
                      <div key={step} className="timeline-step-item relative flex gap-3.5 pb-5">
                        {!isLast ? (
                          <span
                            className={`absolute left-[11px] top-6 h-full w-0.5 ${
                              reached ? 'bg-[#0F766E]' : 'bg-slate-200'
                            }`}
                          />
                        ) : null}

                        <div className="relative z-10 mt-0.5 bg-white">
                          {reached ? (
                            <CheckCircle2
                              className={`h-6 w-6 ${
                                isCurrent ? 'text-[#0F766E]' : 'text-emerald-600'
                              }`}
                            />
                          ) : (
                            <Circle className="h-6 w-6 text-slate-300" />
                          )}
                        </div>

                        <div
                          className={`flex-1 rounded-xl px-3 py-1.5 ${
                            isCurrent ? 'bg-teal-50/80 border border-teal-200' : ''
                          }`}
                        >
                          <p
                            className={`text-sm font-bold ${
                              reached ? 'text-[#0F172A]' : 'text-slate-400'
                            }`}
                          >
                            {step}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {entry ? formatDateTime(entry.timestamp) : 'Pending'}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {booking.status === 'Cancelled' ? (
                    <div className="timeline-step-item relative flex gap-3.5 pt-1">
                      <div className="relative z-10 mt-0.5 bg-white">
                        <XCircle className="h-6 w-6 text-rose-600" />
                      </div>
                      <div className="flex-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                        <p className="text-sm font-bold text-rose-800">Cancelled</p>
                        <p className="font-mono text-[11px] text-rose-600">
                          {formatDateTime(historyMap.get('Cancelled')?.timestamp)}
                        </p>
                        {historyMap.get('Cancelled')?.reason ? (
                          <p className="mt-1 text-xs text-rose-700">
                            Reason: {historyMap.get('Cancelled').reason}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Append-Only Audit Status History */}
              <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#0F766E]" />
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Immutable Status History Log
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Append-only audit trail recorded by the server.
                </p>

                <div className="mt-4 space-y-2.5">
                  {(booking.statusHistory || []).map((item, idx) => (
                    <div
                      key={`${item.newStatus}-${idx}`}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A]">
                          {item.previousStatus ? `${item.previousStatus} → ` : ''}
                          {item.newStatus}
                        </span>
                        <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {item.actorRole}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {formatDateTime(item.timestamp)}
                      </p>
                      {item.reason ? (
                        <p className="mt-1 text-slate-600">Note: {item.reason}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : null}

        <ConfirmModal
          open={cancelModalOpen}
          title="Cancel Booking"
          description="Free cancellation up to 2 hours before your slot. Late Home Services cancellations incur PKR 200 fee."
          confirmLabel="Confirm Cancellation"
          confirmVariant="danger"
          requireReason
          reasonLabel="Cancellation Reason"
          reasonPlaceholder="e.g. Schedule changed"
          loading={cancelling}
          onCancel={() => setCancelModalOpen(false)}
          onConfirm={handleConfirmCancel}
        />
      </div>
    </CustomerLayout>
  );
}
