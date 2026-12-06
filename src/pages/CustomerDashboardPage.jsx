import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  BookOpen,
  HeartPulse,
  Home,
  MapPin,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { formatPkr, prefersReducedMotion } from '../utils/formatters.js';

const CATEGORY_CARDS = [
  {
    name: 'Home Services',
    subtitle: 'AC, Electrician, Plumber, Cleaning',
    icon: Home,
    accent: 'bg-teal-50 text-[#0F766E] border-teal-200',
  },
  {
    name: 'Health',
    subtitle: 'GP Visit, Lab Tests, Physio, Dental',
    icon: HeartPulse,
    accent: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    name: 'Bills & Top-ups',
    subtitle: 'K-Electric, Gas, Internet, Mobile',
    icon: Receipt,
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    name: 'Education',
    subtitle: 'Math, Quran & Coding Tutors',
    icon: BookOpen,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
];

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [areas, setAreas] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedArea, setSelectedArea] = useState(user?.area || 'All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cardsContainerRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get('/services', {
        params: {
          search: search || undefined,
          category: selectedCategory !== 'All' ? selectedCategory : undefined,
          area: selectedArea !== 'All' ? selectedArea : undefined,
        },
      }),
      api.get('/bookings'),
    ])
      .then(([svcRes, bookRes]) => {
        if (!active) return;
        setServices(svcRes.data.services || []);
        setAreas(svcRes.data.areas || []);
        setRecentBookings((bookRes.data.bookings || []).slice(0, 3));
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
  }, [search, selectedCategory, selectedArea]);

  useEffect(() => {
    if (loading || prefersReducedMotion() || !cardsContainerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.service-card-anim', {
        y: 14,
        opacity: 0,
        duration: 0.35,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, cardsContainerRef);
    return () => ctx.revert();
  }, [loading, selectedCategory, selectedArea]);

  return (
    <CustomerLayout>
      <div className="space-y-6">
        {/* Top Greeting & Search */}
        <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium text-[#0F766E]">
              Assalam-o-Alaikum, {user?.fullName?.split(' ')[0]}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              Book trusted home &amp; health services near you
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[230px] sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search AC Repair, Doctor..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              />
            </div>

            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0F766E]" />
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                aria-label="Filter by Karachi area"
                className="rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="All">All Karachi Areas</option>
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Hero Banner Card matching Sahulat visual direction */}
        <section className="relative overflow-hidden rounded-2xl border border-teal-200/80 bg-[#E6F4F1]">
          <div className="grid items-center md:grid-cols-12">
            <div className="relative z-10 p-6 sm:p-8 md:col-span-7 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                Priority Household Categories
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#134E4A] leading-snug">
                Ghar aur Sehat ke Zaroori Services — Ab Ek Hi App Mein
              </h2>
              <p className="text-sm text-slate-700 max-w-xl">
                Transparent PKR pricing, CNIC-verified providers across 12 Karachi neighborhoods,
                live arrival tracking, and instant Sahulat Wallet receipts.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Home Services')}
                  className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A]"
                >
                  Browse Home Services
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Health')}
                  className="rounded-xl border border-[#0F766E]/30 bg-white px-4 py-2 text-xs font-semibold text-[#134E4A] hover:bg-teal-50"
                >
                  Explore Health Visits
                </button>
              </div>
            </div>

            <div className="relative hidden md:block md:col-span-5 h-60 overflow-hidden">
              <img
                src="/images/sahulat-home-hero.jpg"
                alt="Sahulat Home Technician and Doctor"
                className="h-full w-full object-cover object-[50%_18%]"
              />
            </div>
          </div>
        </section>

        {/* Category Filter Buttons */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_CARDS.map((cat) => {
            const Icon = cat.icon;
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(active ? 'All' : cat.name)}
                className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#0F766E] bg-white ring-2 ring-[#0F766E]/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`rounded-xl border p-2.5 ${cat.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#0F172A]">{cat.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{cat.subtitle}</p>
                </div>
              </button>
            );
          })}
        </section>

        {/* Active Bookings Snapshot (if any) */}
        {recentBookings.length > 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Your Recent Bookings
              </h2>
              <button
                type="button"
                onClick={() => navigate('/bookings')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
              >
                View all bookings
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {recentBookings.map((b) => (
                <button
                  key={b._id}
                  type="button"
                  onClick={() => navigate(`/bookings/${b._id}`)}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-[#0F766E] hover:bg-slate-50/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0F766E]">
                      {b.trackingNumber}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="mt-2">
                    <p className="text-sm font-bold text-[#0F172A]">{b.serviceName}</p>
                    <p className="text-xs text-slate-500">
                      {b.providerName} · {b.area}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {formatPkr(b.quotedPricePkr)}
                    </span>
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Service Catalogue Grid */}
        <section ref={cardsContainerRef} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                {selectedCategory === 'All' ? 'Available Services' : selectedCategory}
              </h2>
              <p className="text-xs text-slate-500">
                Showing {services.length} service{services.length === 1 ? '' : 's'}
                {selectedArea !== 'All' ? ` serving ${selectedArea}` : ' across Karachi'}
              </p>
            </div>
            {selectedCategory !== 'All' || selectedArea !== 'All' || search ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedArea('All');
                  setSearch('');
                }}
                className="text-xs font-semibold text-[#0F766E] hover:underline"
              >
                Reset filters
              </button>
            ) : null}
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          ) : loading ? (
            <SkeletonRows rows={4} />
          ) : services.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <Wrench className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 font-display text-base font-bold text-[#0F172A]">
                No matching services found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your area or search filter to explore all 17 Sahulat services.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((svc) => (
                <div
                  key={svc.serviceId}
                  className="service-card-anim flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#0F766E]/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#0F766E]">{svc.category}</span>
                      <span className="font-mono text-[11px]">{svc.serviceId}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-[#0F172A]">
                      {svc.serviceName}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {svc.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Price Range</p>
                      <p className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                        {formatPkr(svc.minPricePkr)} – {formatPkr(svc.maxPricePkr)}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {svc.verifiedProviderCount} verified provider
                        {svc.verifiedProviderCount === 1 ? '' : 's'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/services/${svc.serviceId}${
                            selectedArea !== 'All' ? `?area=${encodeURIComponent(selectedArea)}` : ''
                          }`
                        )
                      }
                      className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0"
                    >
                      Select Provider
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </CustomerLayout>
  );
}
