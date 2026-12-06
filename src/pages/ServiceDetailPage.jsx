import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, MapPin, MessageSquareQuote } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { StarRatingDisplay } from '../components/StarRating.jsx';
import { formatPkr, formatShortDate } from '../utils/formatters.js';

export function ServiceDetailPage() {
  const { serviceId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [area, setArea] = useState(searchParams.get('area') || 'All');
  const [areas, setAreas] = useState([]);
  const [service, setService] = useState(null);
  const [providers, setProviders] = useState([]);
  const [recentReviews, setRecentReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get(`/services/${serviceId}`, {
        params: { area: area !== 'All' ? area : undefined },
      }),
      api.get('/services/meta'),
    ])
      .then(([detailRes, metaRes]) => {
        if (!active) return;
        setService(detailRes.data.service);
        setProviders(detailRes.data.verifiedProviders || []);
        setRecentReviews(detailRes.data.recentReviews || []);
        setReviewSummary(detailRes.data.reviewSummary || null);
        setAreas(metaRes.data.areas || []);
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
  }, [serviceId, area]);

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F766E]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to services
        </button>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : loading ? (
          <SkeletonRows rows={4} />
        ) : service ? (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                    {service.category} · {service.serviceId}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
                    {service.serviceName}
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">{service.description}</p>
                </div>

                <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-left sm:text-right shrink-0">
                  <p className="text-xs font-medium text-[#134E4A]">Standard PKR Price Range</p>
                  <p className="font-mono text-lg font-bold text-[#0F766E] tabular-nums">
                    {formatPkr(service.minPricePkr)} – {formatPkr(service.maxPricePkr)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Verified Providers ({providers.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Only CNIC-verified providers eligible for new bookings are listed.
                </p>
              </div>

              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium focus:border-[#0F766E] focus:outline-none"
              >
                <option value="All">All Karachi Areas</option>
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            {providers.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="font-display text-base font-bold text-[#0F172A]">
                  No verified providers available in {area}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Switch to All Karachi Areas to choose from available verified specialists.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {providers.map((prov) => (
                  <div
                    key={prov.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-lg font-bold text-[#0F172A]">
                              {prov.providerName}
                            </h3>
                            {prov.isVerified ? <VerifiedBadge compact /> : null}
                          </div>
                          <StarRatingDisplay
                            ratingAvg={prov.ratingAvg}
                            reviewCount={prov.reviewCount}
                          />
                          <p className="pt-1 text-xs text-slate-500">{prov.bio}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-[#0F766E]" />
                          {prov.yearsExperience} years experience
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                          Serves: {prov.areasServed.join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3.5 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        Est. quote:{' '}
                        <strong className="font-mono text-[#0F172A] tabular-nums">
                          {formatPkr(
                            Math.round((service.minPricePkr + service.maxPricePkr) / 2 / 50) * 50
                          )}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/book/${service.serviceId}/${prov.id}`, {
                            state: {
                              preferredArea: area !== 'All' ? area : prov.areasServed[0],
                            },
                          })
                        }
                        className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A]"
                      >
                        Check Availability &amp; Book
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Recent Verified Customer Reviews for this Service */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquareQuote className="h-5 w-5 text-[#0F766E]" />
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Customer Reviews for {service.serviceName}
                  </h2>
                </div>
                {reviewSummary ? (
                  <StarRatingDisplay
                    ratingAvg={reviewSummary.ratingAvg}
                    reviewCount={reviewSummary.reviewCount}
                  />
                ) : null}
              </div>

              {recentReviews.length === 0 ? (
                <p className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-500">
                  No customer reviews submitted yet for this service. Reviews appear here after
                  completed bookings are rated.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {recentReviews.map((rev) => (
                    <div
                      key={rev._id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F172A]">
                          {rev.customerName}
                        </span>
                        <StarRatingDisplay ratingAvg={rev.rating} reviewCount={1} />
                      </div>
                      {rev.comment ? (
                        <p className="text-xs leading-relaxed text-slate-600">{rev.comment}</p>
                      ) : null}
                      <p className="font-mono text-[11px] text-slate-400">
                        Booking #{rev.trackingNumber} · {formatShortDate(rev.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </CustomerLayout>
  );
}
