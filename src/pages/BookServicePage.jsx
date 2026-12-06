import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, Shield } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { StarRatingDisplay } from '../components/StarRating.jsx';
import { formatPkr } from '../utils/formatters.js';

function formatDayPillLabel(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return {
    weekday: dt.toLocaleDateString('en-PK', { weekday: 'short', timeZone: 'UTC' }),
    dayMonth: dt.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', timeZone: 'UTC' }),
  };
}

export function BookServicePage() {
  const { serviceId, providerId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { syncNow } = useSocket();
  const { showToast } = useToast();

  const [service, setService] = useState(null);
  const [provider, setProvider] = useState(null);
  const [calendar, setCalendar] = useState([]);
  const [timezone, setTimezone] = useState('Asia/Karachi');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      area: location.state?.preferredArea || user?.area || '',
      date: '',
      timeSlot: '',
      address: user?.address || '',
      notes: '',
    },
  });

  const selectedDate = watch('date');
  const selectedTimeSlot = watch('timeSlot');

  const loadServiceAndCalendar = useCallback(
    async ({ preserveSelection = false } = {}) => {
      try {
        const [svcRes, calRes] = await Promise.all([
          api.get(`/services/${serviceId}`),
          api.get(`/providers/${providerId}/availability`, { params: { days: 14 } }),
        ]);

        setService(svcRes.data.service);
        const match = (svcRes.data.verifiedProviders || []).find((p) => p.id === providerId);
        if (!match) {
          setError('Selected provider is unavailable or not verified for this service.');
          setProvider(null);
          return;
        }
        setProvider(match);

        const defaultArea =
          location.state?.preferredArea && match.areasServed.includes(location.state.preferredArea)
            ? location.state.preferredArea
            : match.areasServed.includes(user?.area)
            ? user.area
            : match.areasServed[0] || '';
        setValue('area', defaultArea);

        const daysList = calRes.data?.calendar || [];
        setCalendar(daysList);
        setTimezone(calRes.data?.timezone || 'Asia/Karachi');

        if (!preserveSelection && daysList.length > 0) {
          const firstOpenDay = daysList.find((d) => d.availableCount > 0) || daysList[0];
          const firstOpenSlot = firstOpenDay.slots.find((s) => s.available)?.timeSlot || '';
          setValue('date', firstOpenDay.date);
          setValue('timeSlot', firstOpenSlot);
        }
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [serviceId, providerId, location.state, setValue, user?.area]
  );

  useEffect(() => {
    setLoading(true);
    loadServiceAndCalendar({ preserveSelection: false });
  }, [loadServiceAndCalendar]);

  const currentDayObj = calendar.find((d) => d.date === selectedDate) || calendar[0] || null;

  const handleSelectDate = (dayObj) => {
    setValue('date', dayObj.date);
    const currentSlotOpen = dayObj.slots.some(
      (s) => s.timeSlot === selectedTimeSlot && s.available
    );
    if (!currentSlotOpen) {
      const nextOpen = dayObj.slots.find((s) => s.available)?.timeSlot || '';
      setValue('timeSlot', nextOpen);
    }
  };

  const onSubmit = async (values) => {
    setError('');
    if (!values.date || !values.timeSlot) {
      setError('Please pick an available Karachi date and time slot.');
      return;
    }

    setSubmitting(true);
    try {
      // Pin scheduledAt inside Asia/Karachi PKT (+05:00) so date key matches provider calendar
      const scheduledIso = new Date(`${values.date}T10:00:00+05:00`).toISOString();
      const { data } = await api.post('/bookings', {
        serviceId,
        providerProfileId: providerId,
        area: values.area,
        address: values.address,
        scheduledAt: scheduledIso,
        timeSlot: values.timeSlot,
        notes: values.notes,
      });

      await syncNow();
      showToast({
        title: `Booking ${data.booking.trackingNumber} Created`,
        message: 'Your request has been sent to the verified provider.',
        variant: 'success',
      });
      navigate(`/bookings/${data.booking._id}`);
    } catch (err) {
      const status = err?.response?.status;
      setError(extractErrorMessage(err));
      if (status === 409) {
        await loadServiceAndCalendar({ preserveSelection: false });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const estimatedQuote = service
    ? Math.round((service.minPricePkr + service.maxPricePkr) / 2 / 50) * 50
    : 0;

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-3xl space-y-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F766E]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to provider selection
        </button>

        {loading ? (
          <SkeletonRows rows={4} />
        ) : error && !provider ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : service && provider ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                  Book Service · {service.category}
                </p>
                <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">
                  {service.serviceName}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <span>
                    Provider: <strong className="text-[#0F172A]">{provider.providerName}</strong>
                  </span>
                  {provider.isVerified ? <VerifiedBadge compact /> : null}
                  <StarRatingDisplay
                    ratingAvg={provider.ratingAvg}
                    reviewCount={provider.reviewCount}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left sm:text-right shrink-0">
                <p className="text-xs text-slate-500">Server-Validated Quote</p>
                <p className="font-mono text-xl font-extrabold text-[#0F766E] tabular-nums">
                  {formatPkr(estimatedQuote)}
                </p>
              </div>
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                  Service Area (Karachi)
                </label>
                <select
                  {...register('area', { required: 'Service area is required' })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                >
                  {provider.areasServed.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              {/* Interactive 14-day Karachi Availability Date Picker */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
                    Live Provider Availability ({timezone})
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Pick a date to inspect open slots
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                  {calendar.map((dayObj) => {
                    const label = formatDayPillLabel(dayObj.date);
                    const isSelected = selectedDate === dayObj.date;
                    const noSlots = dayObj.availableCount === 0;
                    return (
                      <button
                        key={dayObj.date}
                        type="button"
                        disabled={noSlots}
                        onClick={() => handleSelectDate(dayObj)}
                        className={`rounded-xl border px-2 py-2 text-center transition ${
                          noSlots
                            ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                            : isSelected
                            ? 'border-[#0F766E] bg-[#0F766E] text-white'
                            : 'border-slate-200 bg-white text-[#0F172A] hover:border-[#0F766E]'
                        }`}
                      >
                        <span className="block text-[10px] font-semibold uppercase">
                          {label.weekday}
                        </span>
                        <span className="block text-xs font-bold">{label.dayMonth}</span>
                        <span
                          className={`mt-0.5 block text-[10px] ${
                            isSelected ? 'text-teal-100' : noSlots ? 'text-slate-400' : 'text-emerald-700'
                          }`}
                        >
                          {noSlots ? 'Full/Off' : `${dayObj.availableCount} open`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time Slots for Selected Date */}
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-[#0F766E]" />
                  Select Available Time Slot {selectedDate ? `(${selectedDate})` : ''}
                </label>

                {currentDayObj ? (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {currentDayObj.slots.map((slotObj) => {
                      const active = selectedTimeSlot === slotObj.timeSlot;
                      return (
                        <button
                          key={slotObj.timeSlot}
                          type="button"
                          disabled={!slotObj.available}
                          onClick={() => setValue('timeSlot', slotObj.timeSlot)}
                          className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                            !slotObj.available
                              ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                              : active
                              ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E] ring-1 ring-[#0F766E]'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="block">{slotObj.timeSlot}</span>
                          <span
                            className={`mt-0.5 block text-[10px] font-medium ${
                              slotObj.status === 'booked'
                                ? 'text-amber-700'
                                : slotObj.status === 'unavailable'
                                ? 'text-slate-400'
                                : 'text-emerald-700'
                            }`}
                          >
                            {slotObj.status === 'booked'
                              ? 'Booked'
                              : slotObj.status === 'unavailable'
                              ? 'Off schedule'
                              : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No schedule days available.</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Complete Street Address
                </label>
                <input
                  type="text"
                  placeholder="House/Flat No, Street, Block/Phase, Landmark"
                  {...register('address', {
                    required: 'Street address is required',
                    minLength: { value: 6, message: 'Please enter a complete address' },
                  })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                />
                {errors.address ? (
                  <p className="mt-1 text-xs text-rose-600">{errors.address.message}</p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the issue or special instructions (e.g. request female provider if available)..."
                  {...register('notes')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>
                  Free cancellation up to 2 hours before your slot. Late cancellations (&lt; 2h)
                  carry a PKR 200 fee for Home Services and PKR 0 for Health/Education.
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <p className="text-xs text-slate-500">Confirmed Estimate</p>
                  <p className="font-mono text-lg font-extrabold text-[#0F172A] tabular-nums">
                    {formatPkr(estimatedQuote)}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !selectedDate || !selectedTimeSlot}
                  className="rounded-xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                >
                  {submitting ? 'Creating Booking...' : 'Confirm & Book Service'}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </CustomerLayout>
  );
}
