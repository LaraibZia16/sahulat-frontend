import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, RefreshCw, Search, ShieldCheck, Wrench } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { formatPkr } from '../utils/formatters.js';
import { getServiceIcon } from '../utils/categoryIcons.js';

export function ServicesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedArea, setSelectedArea] = useState(searchParams.get('area') || 'All');

  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/services', {
        params: {
          search: search.trim() || undefined,
          category: selectedCategory !== 'All' ? selectedCategory : undefined,
          area: selectedArea !== 'All' ? selectedArea : undefined,
        },
      });
      setServices(data.services || []);
      setCategories(data.categories || []);
      setAreas(data.areas || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, selectedArea]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    if (selectedArea !== 'All') params.set('area', selectedArea);
    setSearchParams(params, { replace: true });
  }, [search, selectedCategory, selectedArea, setSearchParams]);

  const handleBookClick = (serviceId) => {
    const areaQuery = selectedArea !== 'All' ? `?area=${encodeURIComponent(selectedArea)}` : '';
    const targetPath = `/services/${serviceId}${areaQuery}`;
    if (user?.role === 'Customer') {
      navigate(targetPath);
    } else if (!user) {
      navigate(`/auth?redirect=${encodeURIComponent(targetPath)}`);
    } else {
      navigate(`/auth?redirect=${encodeURIComponent(targetPath)}`);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setSelectedArea('All');
  };

  return (
    <PublicLayout>
      {/* Page Header */}
      <section className="border-b border-teal-200/70 bg-[#E6F4F1]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                Full Sahulat Service Catalogue
              </p>
              <h1 className="font-display text-3xl font-extrabold text-[#134E4A] sm:text-4xl">
                Explore All 17 Verified Services Across Karachi
              </h1>
              <p className="text-sm text-slate-700">
                Compare official PKR price bands and verified provider coverage across Home
                Services, Health, Bills &amp; Top-ups, and Education.
              </p>
            </div>

            {/* Search & Area Filter */}
            <div className="flex flex-wrap gap-2.5">
              <div className="relative min-w-[230px] flex-1 sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search service or keyword..."
                  aria-label="Search services"
                  className="w-full rounded-xl border border-teal-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0F766E]" />
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  aria-label="Filter services by Karachi area"
                  className="rounded-xl border border-teal-200 bg-white py-2.5 pl-9 pr-8 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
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
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {['All', ...categories].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-teal-200 bg-white text-[#134E4A] hover:bg-teal-50'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Catalogue Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Showing <strong className="font-mono text-[#0F172A]">{services.length}</strong> service
            {services.length === 1 ? '' : 's'}
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            {selectedArea !== 'All' ? ` serving ${selectedArea}` : ''}
          </span>
          {(search || selectedCategory !== 'All' || selectedArea !== 'All') ? (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#0F766E] hover:underline"
            >
              Reset all filters
            </button>
          ) : null}
        </div>

        {error ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <button
              type="button"
              onClick={loadServices}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Loading Services
            </button>
          </div>
        ) : loading ? (
          <SkeletonRows rows={6} />
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
            <Wrench className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              No matching services found
            </h2>
            <p className="text-sm text-slate-500">
              Try clearing your search term, area filter, or category tab to view all 17 Sahulat
              services.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A]"
            >
              Show All 17 Services
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((svc) => {
              const Icon = getServiceIcon(svc.serviceId, svc.category);
              return (
                <div
                  key={svc.serviceId}
                  className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#0F766E]/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                        <Icon className="h-4 w-4 shrink-0" />
                        {svc.category}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{svc.serviceId}</span>
                    </div>

                    <h2 className="mt-2.5 font-display text-lg font-bold text-[#0F172A]">
                      {svc.serviceName}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {svc.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Official PKR Range</p>
                      <p className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                        {formatPkr(svc.minPricePkr)} – {formatPkr(svc.maxPricePkr)}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {svc.verifiedProviderCount} verified provider
                        {svc.verifiedProviderCount === 1 ? '' : 's'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookClick(svc.serviceId)}
                      className="rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0"
                    >
                      {user?.role === 'Customer' ? 'Book Service' : 'Select Provider'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {user && user.role !== 'Customer' ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            You are currently signed in as <strong>{user.role}</strong>. Bookings are created using
            a Customer account. <Link to="/auth" className="font-bold underline">Switch account</Link> if
            you want to place a customer booking.
          </div>
        ) : null}
      </section>
    </PublicLayout>
  );
}
