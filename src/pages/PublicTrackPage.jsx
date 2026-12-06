import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Circle, Search, ShieldCheck, XCircle } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { BOOKING_LIFECYCLE_STEPS, formatDateTime } from '../utils/formatters.js';

export function PublicTrackPage() {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();
  const [lookupInput, setLookupInput] = useState(trackingNumber || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLookupInput(trackingNumber || '');
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/bookings/public-track/${encodeURIComponent(trackingNumber)}`)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trackingNumber]);

  const handleLookup = (e) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  const timelineMap = new Map((data?.timeline || []).map((t) => [t.newStatus, t.timestamp]));

  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 space-y-5">
        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Track another booking (e.g. SH-2026-0001)"
              aria-label="Tracking number"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 font-mono text-xs focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A]"
          >
            Track
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          {loading ? (
            <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
          ) : error ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {error}
              </div>
              <Link to="/" className="inline-block text-xs font-semibold text-[#0F766E] hover:underline">
                ← Return to Sahulat Home
              </Link>
            </div>
          ) : data ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-mono text-xs font-bold text-[#0F766E]">
                    Public Tracking · #{data.trackingNumber}
                  </p>
                  <h1 className="mt-1 font-display text-xl font-extrabold text-[#0F172A]">
                    {data.serviceName}
                  </h1>
                  <p className="text-xs text-slate-500">
                    {data.category} · {data.area} · {data.timeSlot}
                  </p>
                  {data.providerName ? (
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                      <span>Provider: <strong className="text-[#0F172A]">{data.providerName}</strong></span>
                      {data.providerVerified ? <VerifiedBadge compact /> : null}
                    </div>
                  ) : null}
                </div>
                <StatusBadge status={data.status} />
              </div>

              <div className="space-y-3">
                {BOOKING_LIFECYCLE_STEPS.map((step) => {
                  const ts = timelineMap.get(step);
                  return (
                    <div key={step} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2.5">
                        {ts ? (
                          <CheckCircle2 className="h-5 w-5 text-[#0F766E]" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300" />
                        )}
                        <span className={ts ? 'font-semibold text-[#0F172A]' : 'text-slate-400'}>
                          {step}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-slate-500">
                        {ts ? formatDateTime(ts) : '—'}
                      </span>
                    </div>
                  );
                })}
                {data.status === 'Cancelled' ? (
                  <div className="flex items-center justify-between text-sm text-rose-700">
                    <div className="flex items-center gap-2.5">
                      <XCircle className="h-5 w-5" />
                      <span className="font-semibold">Cancelled</span>
                    </div>
                    <span className="font-mono text-xs">
                      {formatDateTime(timelineMap.get('Cancelled'))}
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>
                  Limited non-PII public view. Customer address and personal contact details are
                  hidden for privacy.
                </span>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </PublicLayout>
  );
}
