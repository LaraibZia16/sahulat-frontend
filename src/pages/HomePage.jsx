import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  HelpCircle,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from 'lucide-react';
import api from '../services/api.js';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { VerifiedBadge } from '../components/VerifiedBadge.jsx';
import { StarRatingDisplay } from '../components/StarRating.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { formatPkr, prefersReducedMotion } from '../utils/formatters.js';
import { getCategoryMeta, getServiceIcon } from '../utils/categoryIcons.js';
import { useAuth } from '../context/AuthContext.jsx';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Search & Choose a Service',
    desc: 'Pick from 17 household, health, utility, or tutoring services with transparent PKR price ranges.',
    icon: Search,
  },
  {
    step: '02',
    title: 'Select a Verified Provider & Live Slot',
    desc: 'Inspect CNIC-verified providers, real customer ratings, and book an open Karachi time slot.',
    icon: CalendarCheck2,
  },
  {
    step: '03',
    title: 'Track Arrivals in Real Time',
    desc: 'Follow your booking from Requested to Accepted, On the way, In Progress, and Completed.',
    icon: Clock,
  },
  {
    step: '04',
    title: 'Pay Safely & Download QR Receipt',
    desc: 'Pay through the simulated Sahulat Wallet with atomic refunds and a non-PII public QR tracker.',
    icon: QrCode,
  },
];

const FAQ_PREVIEW = [
  {
    q: 'How does Sahulat verify service providers?',
    a: 'Every provider uploads CNIC and trade/medical qualifications for Admin inspection. Only Approved providers earn the green Verified Provider badge and accept bookings.',
  },
  {
    q: 'What is the cancellation and refund policy?',
    a: 'Cancelling 2+ hours before your scheduled slot is free. Late cancellations carry a PKR 200 fee for Home Services and PKR 0 for Health or Education, with automatic wallet refunds.',
  },
  {
    q: 'Can anyone track a booking without seeing private addresses?',
    a: 'Yes. Every booking gets a SH-2026-XXXX tracking code and QR receipt showing status timeline and area only — customer addresses and phone numbers stay strictly private.',
  },
];

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const heroRef = useRef(null);

  const [highlights, setHighlights] = useState(null);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('All');
  const [trackCode, setTrackCode] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/services/highlights')
      .then((res) => {
        if (!active) return;
        setHighlights(res.data);
        setAreas(res.data.areas || []);
      })
      .catch(() => {
        // Keep graceful fallback UI if initial fetch fails
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || !heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-anim', {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedArea !== 'All') params.set('area', selectedArea);
    const qs = params.toString();
    navigate(`/services${qs ? `?${qs}` : ''}`);
  };

  const handleTrackLookup = (e) => {
    e.preventDefault();
    const cleaned = trackCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  const handleBookService = (serviceId) => {
    if (user?.role === 'Customer') {
      navigate(`/services/${serviceId}`);
    } else if (user) {
      navigate('/services');
    } else {
      navigate(`/auth?redirect=${encodeURIComponent(`/services/${serviceId}`)}`);
    }
  };

  const stats = highlights?.stats;
  const categories = highlights?.categories || [];
  const popularServices = highlights?.popularServices || [];
  const featuredProviders = highlights?.featuredProviders || [];

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section ref={heroRef} className="border-b border-teal-200/70 bg-[#E6F4F1]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-7 space-y-6">
            <div className="hero-anim inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <Sparkles className="h-4 w-4 text-[#F59E0B]" />
              <span>Karachi&apos;s Verified Household &amp; Care Marketplace</span>
            </div>

            <h1 className="hero-anim font-display text-3xl font-extrabold tracking-tight text-[#134E4A] sm:text-5xl leading-[1.12]">
              Trusted Home, Health &amp; Utility Services — Right at Your Doorstep.
            </h1>

            <p className="hero-anim max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
              Book CNIC-verified electricians, plumbers, doctors, nurses, and tutors across 12
              Karachi neighborhoods with upfront PKR estimates, live slot scheduling, and
              step-by-step tracking.
            </p>

            {/* Instant Service Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="hero-anim flex flex-col gap-2.5 rounded-2xl border border-teal-200 bg-white p-2.5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search AC Repair, Plumber, Doctor Visit, Tutor..."
                  aria-label="Search Sahulat services"
                  className="w-full rounded-xl py-2.5 pl-9 pr-3 text-sm text-[#0F172A] focus:outline-none"
                />
              </div>

              <div className="relative sm:w-52 border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-2">
                <MapPin className="pointer-events-none absolute left-3 sm:left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0F766E]" />
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  aria-label="Select Karachi neighborhood"
                  className="w-full rounded-xl bg-transparent py-2.5 pl-9 pr-7 text-sm font-semibold text-[#0F172A] focus:outline-none"
                >
                  <option value="All">All Karachi Areas</option>
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0"
              >
                Find Services
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="hero-anim flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 rounded-xl bg-[#134E4A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0F172A] whitespace-nowrap"
              >
                Explore All Services
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-xl border border-[#0F766E]/30 bg-white px-5 py-3 text-sm font-semibold text-[#134E4A] hover:bg-teal-50 whitespace-nowrap"
              >
                Join as a Provider
              </Link>
            </div>
          </div>

          <div className="hero-anim lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-teal-200/80 bg-white p-2 shadow-sm">
              <img
                src="/images/sahulat-home-hero.jpg"
                alt="Sahulat verified home technician and healthcare professional"
                className="aspect-[4/3] w-full rounded-2xl object-cover object-center"
              />
              <div className="grid grid-cols-3 divide-x divide-slate-100 px-2 py-3 text-center">
                <div>
                  <p className="font-mono text-base font-extrabold text-[#0F766E] tabular-nums">
                    {stats ? stats.totalServicesCount : 17}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">Core Services</p>
                </div>
                <div>
                  <p className="font-mono text-base font-extrabold text-[#0F766E] tabular-nums">
                    {stats ? stats.verifiedProvidersCount : '—'}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">Verified Specialists</p>
                </div>
                <div>
                  <p className="font-mono text-base font-extrabold text-[#0F766E] tabular-nums">
                    12
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">Karachi Zones</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Marketplace Statistics */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Verified Providers
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-[#0F766E] tabular-nums">
                {stats ? stats.verifiedProvidersCount.toLocaleString('en-PK') : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">CNIC &amp; trade credential reviewed</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Marketplace Bookings
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-[#0F172A] tabular-nums">
                {stats ? stats.totalBookingsCount.toLocaleString('en-PK') : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats
                  ? `${stats.liveBookingsCount} live · ${stats.historicalBookingsCount.toLocaleString('en-PK')} historical pack`
                  : 'Loading real database totals'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Completed Jobs
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-emerald-700 tabular-nums">
                {stats ? stats.completedBookingsCount.toLocaleString('en-PK') : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Tracked end-to-end with receipts</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Official Services
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-[#0F172A] tabular-nums">
                {stats ? stats.totalServicesCount : 17}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats ? stats.categoriesCount : 4} categories · Home, Health, Bills &amp; Education
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Service Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Browse by Category
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              Everyday Karachi Services Organized Clearly
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
          >
            View full 17-service catalogue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(categories.length > 0
            ? categories
            : [
                { category: 'Home Services', serviceCount: 6, verifiedProviderCount: 0, minPricePkr: 1000, maxPricePkr: 8000 },
                { category: 'Health', serviceCount: 4, verifiedProviderCount: 0, minPricePkr: 1500, maxPricePkr: 7000 },
                { category: 'Bills & Top-ups', serviceCount: 4, verifiedProviderCount: 0, minPricePkr: 200, maxPricePkr: 2000 },
                { category: 'Education', serviceCount: 3, verifiedProviderCount: 0, minPricePkr: 1500, maxPricePkr: 6000 },
              ]
          ).map((cat) => {
            const meta = getCategoryMeta(cat.category);
            const Icon = meta.icon;
            return (
              <Link
                key={cat.category}
                to={`/services?category=${encodeURIComponent(cat.category)}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#0F766E] hover:shadow-xs"
              >
                <div>
                  <div className={`inline-flex rounded-xl border p-3 ${meta.badgeCls}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#0F172A] group-hover:text-[#0F766E]">
                    {cat.category}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{meta.subtitle}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="font-semibold text-slate-700 tabular-nums">
                    {cat.serviceCount} services · {cat.verifiedProviderCount} providers
                  </span>
                  <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
                    From {formatPkr(cat.minPricePkr)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Popular Services with Database Pricing */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                Transparent PKR Ranges
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                Popular Household &amp; Healthcare Services
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
            >
              Browse all 17 services
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8">
              <SkeletonRows rows={3} />
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {popularServices.map((svc) => {
                const Icon = getServiceIcon(svc.serviceId, svc.category);
                return (
                  <div
                    key={svc.serviceId}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 transition hover:border-[#0F766E]/70 hover:bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                          <Icon className="h-4 w-4" />
                          <span>{svc.category}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">{svc.serviceId}</span>
                      </div>
                      <h3 className="mt-2.5 font-display text-lg font-bold text-[#0F172A]">
                        {svc.serviceName}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {svc.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3.5">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Official Estimate</p>
                        <p className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                          {formatPkr(svc.minPricePkr)} – {formatPkr(svc.maxPricePkr)}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                          {svc.verifiedProviderCount} verified provider
                          {svc.verifiedProviderCount === 1 ? '' : 's'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBookService(svc.serviceId)}
                        className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Featured Verified Providers (Live API Data) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Trusted Specialists
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              Featured Verified Providers
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Admin-reviewed professionals actively serving Karachi neighborhoods with authentic
              customer review aggregation.
            </p>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
          >
            Select by service
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8">
            <SkeletonRows rows={3} />
          </div>
        ) : featuredProviders.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Verified providers will appear here once approved by Sahulat Admin.
          </div>
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featuredProviders.map((prov) => (
              <div
                key={prov.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-bold text-[#0F172A]">
                        {prov.providerName}
                      </h3>
                      <p className="text-xs font-semibold text-[#0F766E]">
                        {prov.serviceName} · {prov.category}
                      </p>
                    </div>
                    <VerifiedBadge compact />
                  </div>

                  <StarRatingDisplay ratingAvg={prov.ratingAvg} reviewCount={prov.reviewCount} />

                  <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {prov.bio || `Experienced ${prov.serviceName} specialist serving Karachi.`}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="truncate pr-2">
                    <strong className="text-[#0F172A]">{prov.yearsExperience} yrs</strong> ·{' '}
                    {(prov.areasServed || []).slice(0, 3).join(', ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleBookService(prov.serviceId)}
                    className="font-semibold text-[#0F766E] hover:underline shrink-0"
                  >
                    Book →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* How Sahulat Works */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Simple 4-Step Flow
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              How Sahulat Works
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-sm font-extrabold text-slate-400">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Customer & Provider Dual Benefits + Trust & Safety */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 space-y-10">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Customer Benefits */}
          <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <UserCheck className="h-4 w-4" />
              <span>For Karachi Households</span>
            </div>
            <h3 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Predictable Pricing, Verified Visits &amp; Zero Guesswork
            </h3>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>
                  Upfront PKR price ranges validated by the server before booking confirmation.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>
                  Live Karachi slot calendar prevents double bookings and shows real availability.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>
                  Automatic refunds back to your Sahulat Wallet on eligible cancellations.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>
                  Option to request a female provider for home visits where available.
                </span>
              </li>
            </ul>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A]"
            >
              Browse Available Services
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Provider Benefits & Onboarding CTA */}
          <div className="rounded-3xl border border-teal-200 bg-[#134E4A] p-7 sm:p-8 text-white space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
              <ShieldCheck className="h-4 w-4" />
              <span>For Skilled Professionals</span>
            </div>
            <h3 className="font-display text-2xl font-extrabold">
              Grow Your Local Clientele with a Verified Sahulat Badge
            </h3>
            <ul className="space-y-3 text-sm text-teal-100/90">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <span>
                  Upload CNIC &amp; trade/medical certificates securely to earn the green Verified
                  Provider credential.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <span>
                  Set your own weekly schedule, Karachi service zones, and blocked dates.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <span>
                  Receive instant Socket.IO job notifications and transparent settled earnings logs.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <span>
                  Build lasting trust with authentic post-completion customer reviews.
                </span>
              </li>
            </ul>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-5 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-amber-400"
            >
              Register as a Provider
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Trust & Safety + Booking Tracking CTA + Simulated Wallet Intro */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              Trust, Safety &amp; Audit Trail
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Protected verification documents stay accessible strictly to the provider and Admin
              reviewers. Every booking maintains an append-only status history and 100% refund
              guarantee for provider no-shows (&gt;60 min).
            </p>
            <Link
              to="/about"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
            >
              Read about our verification standards →
            </Link>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E] border border-teal-200">
              <Wallet className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              Simulated Sahulat Wallet
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Explore idempotent wallet top-ups, single-click booking settlements, QR payment
              receipts, and atomic refunds powered by unique transaction keys.
            </p>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <CreditCard className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>Supports Raast, JazzCash, Easypaisa &amp; Card policy specs</span>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-teal-200 bg-[#E6F4F1] p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0F766E] border border-teal-200">
              <QrCode className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#134E4A]">
              Track Any Booking Publicly
            </h3>
            <p className="text-xs leading-relaxed text-slate-700">
              Have a tracking ID or QR receipt? Check non-PII booking progress instantly without
              logging in.
            </p>
            <form onSubmit={handleTrackLookup} className="flex gap-2 pt-1">
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="e.g. SH-2026-0001"
                aria-label="Enter booking tracking ID"
                className="flex-1 rounded-xl border border-teal-200 bg-white px-3 py-2 font-mono text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] shrink-0"
              >
                Track
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                Help Centre Preview
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
                Frequently Asked Questions
              </h2>
            </div>
            <Link
              to="/faq"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
            >
              <HelpCircle className="h-4 w-4" />
              Read all policies &amp; FAQ
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {FAQ_PREVIEW.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-2"
              >
                <h3 className="font-display text-sm font-bold text-[#0F172A]">{item.q}</h3>
                <p className="text-xs leading-relaxed text-slate-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Conversion CTA */}
      <section className="bg-[#0F766E] text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
              Ready to book a verified specialist in Karachi?
            </h2>
            <p className="text-sm text-teal-100">
              Create your free Customer account or sign in to schedule your next home repair,
              medical visit, utility request, or tutoring session.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/services"
              className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#134E4A] hover:bg-teal-50"
            >
              Browse Services
            </Link>
            <Link
              to={user ? '/profile' : '/auth'}
              className="rounded-xl bg-[#F59E0B] px-5 py-3 text-sm font-bold text-[#0F172A] hover:bg-amber-400"
            >
              {user ? 'Manage My Account' : 'Create Free Account'}
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
